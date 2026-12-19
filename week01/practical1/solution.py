"""Implement all story continuation systems for CPU offline inference."""
import json
import random
import re
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F
from transformers import AutoModelForCausalLM, AutoTokenizer

from assets import asset_path
from tokenizer import decode as gru_decode, encode as gru_encode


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


def load_gru(artifacts_dir):
    art = Path(artifacts_dir).resolve()
    cfg_path = art / "gru_config.json"
    if not cfg_path.is_file():
        cfg_path = art.parent / "gru_config.json"
    cfg = json.loads(cfg_path.read_text())
    arch = cfg["architecture"]
    model = StoryGRU(
        vocab_size=arch["vocab_size"],
        embed_dim=arch["embed_dim"],
        hidden_size=arch["hidden_size"],
        num_layers=arch["num_layers"],
        dropout=arch.get("dropout", 0.0),
    )
    state = torch.load(art / "model.pt", map_location="cpu", weights_only=True)
    model.load_state_dict(state)
    model.eval()
    return model


def _cap_words(text, max_words, hit_eos):
    text = text.strip()
    words = text.split()
    if len(words) > max_words:
        clipped = " ".join(words[:max_words])
        # Prefer ending at a complete sentence if one exists in the second half
        m = list(re.finditer(r'[.!?]["\']?(?=\s|$)', clipped))
        if m and m[-1].end() >= len(clipped) // 2:
            clipped = clipped[: m[-1].end()].strip()
        return clipped, "word_limit"
    return text, ("eos" if hit_eos else "token_limit")


def _extract_entities(text):
    tokens = re.findall(r"\b[A-Z][a-z]{1,20}\b", text)
    stop = {"The", "In", "On", "At", "When", "As", "Before", "After", "They", "He", "She", "It", "One", "A", "An", "Outside", "Their", "While"}
    return [t for t in dict.fromkeys(tokens) if t not in stop]


def _score_candidate(opening, continuation):
    words = re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]+", continuation.lower())
    if len(words) < 5:
        return -10.0
    open_words = re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]+", opening.lower())
    open_tri = set(zip(open_words, open_words[1:], open_words[2:]))
    cont_tri = list(zip(words, words[1:], words[2:]))
    copy_rate = (sum(t in open_tri for t in cont_tri) / len(cont_tri)) if cont_tri else 0.0

    bigrams = list(zip(words, words[1:]))
    div = (len(set(bigrams)) / len(bigrams)) if bigrams else 0.0

    entities = _extract_entities(opening)
    ent_hits = sum(1 for e in entities if re.search(rf"\b{re.escape(e)}\b", continuation))
    ent_score = (ent_hits / len(entities)) if entities else 0.5

    ends_clean = 1.0 if re.search(r'[.!?]["\']?$', continuation.strip()) else 0.0
    len_bonus = min(len(words), 60) / 60.0
    return 1.5 * ent_score + 1.2 * div - 2.0 * copy_rate + 0.4 * ends_clean + 0.3 * len_bonus


class GRUSystem:
    def __init__(self, artifacts_dir):
        art = Path(artifacts_dir).resolve()
        self.model = load_gru(art)
        vocab_path = art / "vocab.json"
        if not vocab_path.is_file():
            vocab_path = art.parent / "data" / "vocab.json"
        self.vocab = json.loads(vocab_path.read_text())
        self.bos_id = self.vocab["special_ids"]["bos"]
        self.eos_id = self.vocab["special_ids"]["eos"]
        self.pad_id = self.vocab["special_ids"]["pad"]
        self.unk_id = self.vocab["special_ids"]["unk"]

    @torch.inference_mode()
    def generate(self, prefix, seed, limits):
        max_words = int(limits.get("max_words", 80))
        max_new_tokens = min(int(limits.get("max_new_tokens", 256)), 96)
        torch.manual_seed(int(seed))
        rng = torch.Generator(device="cpu").manual_seed(int(seed))

        ids = [self.bos_id] + gru_encode(prefix, self.vocab, add_boundaries=False)
        x = torch.tensor([ids], dtype=torch.long)
        logits, hidden = self.model(x)
        next_logits = logits[0, -1, :]

        generated = []
        hit_eos = False
        temperature = 0.8
        top_k = 40
        rep_penalty = 1.15

        for _ in range(max_new_tokens):
            scores = next_logits.clone()
            scores[self.pad_id] = -1e9
            scores[self.bos_id] = -1e9
            scores[self.unk_id] = -1e9
            for prev in set(generated[-32:]):
                if scores[prev] > 0:
                    scores[prev] /= rep_penalty
                else:
                    scores[prev] *= rep_penalty
            scores = scores / temperature
            if top_k > 0:
                v, _ = torch.topk(scores, min(top_k, scores.size(-1)))
                scores[scores < v[-1]] = -1e9
            probs = F.softmax(scores, dim=-1)
            nxt = int(torch.multinomial(probs, num_samples=1, generator=rng).item())
            if nxt == self.eos_id:
                hit_eos = True
                break
            generated.append(nxt)
            step_in = torch.tensor([[nxt]], dtype=torch.long)
            step_logits, hidden = self.model(step_in, hidden)
            next_logits = step_logits[0, -1, :]

        raw_output = gru_decode(generated, self.vocab)
        continuation, stop_reason = _cap_words(raw_output, max_words, hit_eos)
        return {
            "status": "ok",
            "continuation": continuation,
            "raw_output": raw_output,
            "stop_reason": stop_reason,
            "generated_native_tokens": len(generated),
            "attempts": [{"candidate": 0, "tokens": len(generated), "continuation": continuation}],
        }


class HFSystem:
    def __init__(self, model_dir, variant="baseline", temperature=0.8, top_p=0.92, repetition_penalty=1.08, max_gen=96):
        self.model_dir = Path(model_dir).resolve()
        self.variant = variant
        self.temperature = temperature
        self.top_p = top_p
        self.repetition_penalty = repetition_penalty
        self.max_gen = max_gen

        self.tokenizer = AutoTokenizer.from_pretrained(
            str(self.model_dir), local_files_only=True, trust_remote_code=False
        )
        if self.tokenizer.pad_token_id is None:
            self.tokenizer.pad_token_id = self.tokenizer.eos_token_id
        self.model = AutoModelForCausalLM.from_pretrained(
            str(self.model_dir),
            local_files_only=True,
            trust_remote_code=False,
            dtype=torch.float32,
            use_safetensors=True,
        )
        self.model.eval()
        self.max_pos = getattr(self.model.config, "max_position_embeddings", 2048)

    def _run_one(self, input_ids, seed, max_new_tokens, temperature, top_p, rep_penalty):
        torch.manual_seed(int(seed))
        random.seed(int(seed))
        out = self.model.generate(
            input_ids=input_ids,
            attention_mask=torch.ones_like(input_ids),
            max_new_tokens=max_new_tokens,
            do_sample=True,
            temperature=temperature,
            top_p=top_p,
            repetition_penalty=rep_penalty,
            pad_token_id=self.tokenizer.pad_token_id,
            eos_token_id=self.tokenizer.eos_token_id,
        )
        gen_ids = out[0][input_ids.shape[1] :].tolist()
        hit_eos = self.tokenizer.eos_token_id in gen_ids
        clean_ids = []
        for tid in gen_ids:
            if tid == self.tokenizer.eos_token_id:
                break
            clean_ids.append(tid)
        raw_output = self.tokenizer.decode(clean_ids, skip_special_tokens=True)
        return raw_output, len(gen_ids), hit_eos

    @torch.inference_mode()
    def generate(self, prefix, seed, limits):
        max_words = int(limits.get("max_words", 80))
        budget = int(limits.get("max_new_tokens", 256))
        enc = self.tokenizer(prefix, return_tensors="pt", truncation=False)
        input_ids = enc["input_ids"]
        if input_ids.shape[1] >= self.max_pos:
            return {
                "status": "context_overflow",
                "continuation": "",
                "raw_output": "",
                "stop_reason": "context_overflow",
                "generated_native_tokens": 0,
                "attempts": [],
                "error": f"Prompt length {input_ids.shape[1]} exceeds max_position_embeddings {self.max_pos}",
            }

        if self.variant == "improved":
            n_cands = 3
            per_cand = min(84, budget // n_cands)
            total_tokens = 0
            attempts = []
            best = None
            for idx, s_off in enumerate([0, 1009, 2017]):
                raw_out, n_tok, hit_eos = self._run_one(
                    input_ids,
                    int(seed) + s_off,
                    per_cand,
                    temperature=0.8,
                    top_p=0.92,
                    rep_penalty=1.18,
                )
                total_tokens += n_tok
                cont, stop_r = _cap_words(raw_out, max_words, hit_eos)
                sc = _score_candidate(prefix, cont)
                rec = {
                    "candidate": idx,
                    "seed": int(seed) + s_off,
                    "tokens": n_tok,
                    "score": round(sc, 4),
                    "stop_reason": stop_r,
                    "continuation": cont,
                }
                attempts.append(rec)
                if best is None or sc > best[0]:
                    best = (sc, cont, raw_out, stop_r)
            return {
                "status": "ok",
                "continuation": best[1],
                "raw_output": best[2],
                "stop_reason": best[3],
                "generated_native_tokens": total_tokens,
                "attempts": attempts,
            }

        per_req = min(self.max_gen, budget)
        raw_out, n_tok, hit_eos = self._run_one(
            input_ids,
            seed,
            per_req,
            temperature=self.temperature,
            top_p=self.top_p,
            rep_penalty=self.repetition_penalty,
        )
        cont, stop_r = _cap_words(raw_out, max_words, hit_eos)
        return {
            "status": "ok",
            "continuation": cont,
            "raw_output": raw_out,
            "stop_reason": stop_r,
            "generated_native_tokens": n_tok,
            "attempts": [{"candidate": 0, "tokens": n_tok, "continuation": cont}],
        }


def load_system(system_id, variant, artifacts_dir, models_dir):
    if system_id == "gru" and variant == "baseline":
        return GRUSystem(artifacts_dir)
    if system_id == "tinystories" and variant == "baseline":
        return HFSystem(asset_path(models_dir, "tinystories"), variant="baseline", temperature=0.8, top_p=0.95, repetition_penalty=1.05, max_gen=96)
    if system_id == "tinystories" and variant == "improved":
        return HFSystem(asset_path(models_dir, "tinystories"), variant="improved")
    if system_id == "qwen" and variant == "baseline":
        return HFSystem(asset_path(models_dir, "qwen"), variant="baseline", temperature=0.7, top_p=0.9, repetition_penalty=1.08, max_gen=36)
    if system_id == "chosen" and variant == "baseline":
        return HFSystem(asset_path(models_dir, "chosen"), variant="baseline", temperature=0.7, top_p=0.9, repetition_penalty=1.08, max_gen=96)
    raise ValueError(f"Unsupported system/variant: {system_id}/{variant}")
