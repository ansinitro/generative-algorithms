"""Shared tokenizer; use the supplied training-only vocabulary unchanged."""
import json
import re
from pathlib import Path

TOKEN_PATTERN = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?|\d+|[^\w\s]", re.UNICODE)


def tokenize(text):
    return TOKEN_PATTERN.findall(text)


def load_vocab(path):
    value = json.loads(Path(path).read_text())
    return value, {token: i for i, token in enumerate(value["tokens"])}


def encode(text, vocab, add_boundaries=False):
    mapping = {token: i for i, token in enumerate(vocab["tokens"])}
    ids = [mapping.get(token, vocab["special_ids"]["unk"]) for token in tokenize(text)]
    if add_boundaries:
        ids = [vocab["special_ids"]["bos"]] + ids + [vocab["special_ids"]["eos"]]
    return ids


def decode(ids, vocab):
    tokens = [vocab["tokens"][int(i)] for i in ids]
    text = " ".join(tokens)
    text = re.sub(r"\s+([,.!?;:])", r"\1", text)
    text = re.sub(r"([\(\[])\s+", r"\1", text)
    text = re.sub(r"\s+([\)\]])", r"\1", text)
    return text


def read_jsonl(path):
    return [json.loads(line) for line in Path(path).read_text().splitlines() if line.strip()]
