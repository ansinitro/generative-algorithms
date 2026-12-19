"""Shared text metrics for systems with different native tokenizers."""

import re
from collections import defaultdict


WORD_PATTERN = re.compile(r"[a-z]+(?:'[a-z]+)?|[0-9]+")


def metric_words(text):
    """Lowercase ASCII words/numbers; omit punctuation for lexical metrics."""
    return WORD_PATTERN.findall(text.lower())


def output_word_count(text):
    """The client's display limit counts whitespace-delimited words."""
    return len(text.split())


def summarize_texts(records):
    """Summarize successful continuation records; pass failures separately."""
    texts = [record["continuation"] for record in records]
    if not texts:
        return dict.fromkeys(["mean_output_words", "distinct_2", "mean_repeated_bigrams", "mean_seed_uniqueness"])
    pooled = []
    repeated = []
    by_prompt = defaultdict(list)
    for record, text in zip(records, texts):
        words = metric_words(text)
        bigrams = list(zip(words, words[1:]))
        pooled.extend(bigrams)
        repeated.append(1 - len(set(bigrams)) / len(bigrams) if bigrams else 0.0)
        by_prompt[record["prompt_id"]].append(text)
    uniqueness = [len(set(values)) / len(values) for values in by_prompt.values()]
    return {
        "mean_output_words": sum(map(output_word_count, texts)) / len(texts) if texts else 0.0,
        "distinct_2": len(set(pooled)) / len(pooled) if pooled else 0.0,
        "mean_repeated_bigrams": sum(repeated) / len(repeated) if repeated else 0.0,
        "mean_seed_uniqueness": sum(uniqueness) / len(uniqueness) if uniqueness else 0.0,
    }
