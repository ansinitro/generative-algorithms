"""Recalculate the common text and timing metrics from saved requests."""

import argparse
import csv
import json
import math
from collections import defaultdict
from pathlib import Path
from word_metrics import summarize_texts


FIELDS = "system_id,variant,group,requests,ok,timeouts,context_overflows,memory_limits,errors,mean_output_words,median_latency_seconds,p90_latency_seconds,peak_rss_mib,distinct_2,mean_repeated_bigrams,mean_seed_uniqueness".split(",")


def token_nll(logits, targets, pad_id):
    import torch.nn.functional as F
    if logits.ndim != 3 or targets.shape != logits.shape[:2]:
        raise ValueError("Incompatible logits and targets")
    if not bool((targets != pad_id).any()):
        raise ValueError("No non-padding targets")
    return F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1), ignore_index=pad_id, reduction="mean")


def summarize(rows):
    times = sorted(row["latency_seconds"] for row in rows if row["latency_seconds"] is not None)
    memory = [row["peak_rss_mib"] for row in rows if row["peak_rss_mib"] is not None]
    return {
        "requests": len(rows), "ok": sum(r["status"] == "ok" for r in rows),
        "timeouts": sum(r["status"] == "timeout" for r in rows),
        "context_overflows": sum(r["status"] == "context_overflow" for r in rows),
        "memory_limits": sum(r["status"] == "memory_limit" for r in rows),
        "errors": sum(r["status"] == "error" for r in rows),
        "median_latency_seconds": times[math.ceil(0.5 * len(times)) - 1] if times else None,
        "p90_latency_seconds": times[math.ceil(0.9 * len(times)) - 1] if times else None,
        "peak_rss_mib": max(memory) if memory else None,
        **summarize_texts([row for row in rows if row["status"] == "ok"]),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--requests", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    groups = defaultdict(list)
    for line in Path(args.requests).read_text().splitlines():
        row = json.loads(line)
        for group in [row["group"], "all"]:
            groups[(row["system_id"], row["variant"], group)].append(row)
    with Path(args.output).open("w", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=FIELDS)
        writer.writeheader()
        for (system, variant, group), rows in sorted(groups.items()):
            writer.writerow({"system_id": system, "variant": variant, "group": group, **summarize(rows)})
    print(json.dumps({"metric_rows": len(groups)}))


if __name__ == "__main__":
    main()
