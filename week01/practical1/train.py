"""Train a unidirectional GRU language model on the supplied TinyStories subset."""
import argparse
import csv
import json
import math
import random
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from tokenizer import encode, read_jsonl


class StoryGRU(nn.Module):
    def __init__(self, vocab_size=4096, embed_dim=256, hidden_size=512, num_layers=2, dropout=0.15):
        super().__init__()
        self.vocab_size = vocab_size
        self.embed_dim = embed_dim
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.embed = nn.Embedding(vocab_size, embed_dim)
        self.drop = nn.Dropout(dropout)
        self.gru = nn.GRU(
            embed_dim,
            hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        self.proj = nn.Linear(hidden_size, vocab_size)

    def forward(self, input_ids, hidden=None):
        x = self.drop(self.embed(input_ids))
        out, hidden = self.gru(x, hidden)
        logits = self.proj(self.drop(out))
        return logits, hidden


def build_batches(rows, vocab, seq_len, batch_size, pad_id):
    windows = []
    for row in rows:
        ids = encode(row["text"], vocab, add_boundaries=True)
        for s in range(0, len(ids) - 1, seq_len):
            x = ids[s : s + seq_len]
            y = ids[s + 1 : s + seq_len + 1]
            if x and y:
                windows.append((x, y))
    return windows


def make_tensor_batch(batch, pad_id, device):
    max_len = max(len(x) for x, _ in batch)
    x_t = torch.full((len(batch), max_len), pad_id, dtype=torch.long)
    y_t = torch.full((len(batch), max_len), pad_id, dtype=torch.long)
    for i, (a, b) in enumerate(batch):
        x_t[i, : len(a)] = torch.tensor(a, dtype=torch.long)
        y_t[i, : len(b)] = torch.tensor(b, dtype=torch.long)
    return x_t.to(device), y_t.to(device)


@torch.inference_mode()
def evaluate_split(model, windows, batch_size, pad_id, device):
    model.eval()
    total_loss = 0.0
    total_tokens = 0
    for i in range(0, len(windows), batch_size):
        x, y = make_tensor_batch(windows[i : i + batch_size], pad_id, device)
        logits, _ = model(x)
        loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), y.reshape(-1), ignore_index=pad_id, reduction="sum")
        total_loss += float(loss.item())
        total_tokens += int((y != pad_id).sum().item())
    model.train()
    return total_loss / max(1, total_tokens)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--config", required=True)
    p.add_argument("--data-dir", required=True)
    p.add_argument("--output-dir", required=True)
    args = p.parse_args()

    cfg = json.loads(Path(args.config).read_text())
    arch = cfg["architecture"]
    tr = cfg["training"]

    seed = tr.get("seed", 42)
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training StoryGRU on device={device}")

    data_dir = Path(args.data_dir)
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    results_dir = Path(__file__).resolve().parent / "results"
    results_dir.mkdir(parents=True, exist_ok=True)

    vocab = json.loads((data_dir / "vocab.json").read_text())
    pad_id = vocab["special_ids"]["pad"]
    train_rows = read_jsonl(data_dir / "train.jsonl")
    val_rows = read_jsonl(data_dir / "validation.jsonl")

    seq_len = tr.get("seq_len", 128)
    batch_size = tr.get("batch_size", 64)
    train_windows = build_batches(train_rows, vocab, seq_len, batch_size, pad_id)
    val_windows = build_batches(val_rows, vocab, 96, 32, pad_id)

    model = StoryGRU(
        vocab_size=arch["vocab_size"],
        embed_dim=arch["embed_dim"],
        hidden_size=arch["hidden_size"],
        num_layers=arch["num_layers"],
        dropout=arch["dropout"],
    ).to(device)

    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=tr.get("learning_rate", 2e-3),
        weight_decay=tr.get("weight_decay", 0.01),
    )

    epochs = tr.get("epochs", 12)
    steps_per_epoch = math.ceil(len(train_windows) / batch_size)
    total_steps = epochs * steps_per_epoch
    min_lr = tr.get("min_lr", 2e-4)
    max_lr = tr.get("learning_rate", 2e-3)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=total_steps, eta_min=min_lr)

    best_val_nll = float("inf")
    best_state = None
    step = 0
    seen_tokens = 0
    t0 = time.perf_counter()
    log_rows = []
    val_every = tr.get("val_every_steps", 50)
    grad_clip = tr.get("grad_clip", 1.0)

    for epoch in range(1, epochs + 1):
        random.shuffle(train_windows)
        model.train()
        for i in range(0, len(train_windows), batch_size):
            batch = train_windows[i : i + batch_size]
            x, y = make_tensor_batch(batch, pad_id, device)
            optimizer.zero_grad(set_to_none=True)
            logits, _ = model(x)
            loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), y.reshape(-1), ignore_index=pad_id)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), grad_clip)
            optimizer.step()
            scheduler.step()

            step += 1
            seen_tokens += int((y != pad_id).sum().item())
            train_nll = float(loss.item())

            val_nll_str = ""
            if step % val_every == 0 or step == total_steps:
                val_nll = evaluate_split(model, val_windows, 32, pad_id, device)
                val_nll_str = f"{val_nll:.6f}"
                if val_nll < best_val_nll:
                    best_val_nll = val_nll
                    best_state = {k: v.detach().cpu() for k, v in model.state_dict().items()}
                print(f"epoch={epoch}/{epochs} step={step}/{total_steps} train_nll={train_nll:.4f} val_nll={val_nll:.4f} best={best_val_nll:.4f}")

            log_rows.append({
                "step": step,
                "target_tokens": seen_tokens,
                "train_nll": f"{train_nll:.6f}",
                "validation_nll": val_nll_str,
                "elapsed_seconds": f"{time.perf_counter() - t0:.3f}",
            })

    if best_state is None:
        best_state = {k: v.detach().cpu() for k, v in model.state_dict().items()}

    torch.save(best_state, out_dir / "model.pt")
    (out_dir / "gru_config.json").write_text(json.dumps(cfg, indent=2) + "\n")

    with (results_dir / "training.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["step", "target_tokens", "train_nll", "validation_nll", "elapsed_seconds"])
        writer.writeheader()
        writer.writerows(log_rows)

    size_mib = (out_dir / "model.pt").stat().st_size / (1024 * 1024)
    print(f"Saved model.pt ({size_mib:.2f} MiB), best_val_nll={best_val_nll:.4f}")


if __name__ == "__main__":
    main()
