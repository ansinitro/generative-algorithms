# Practical 1: Choosing and Evaluating a Story Continuation System

**Author:** Angsar Shaumen

## 1. System Design and Training Decisions

We evaluated five story-continuation systems under the 4-thread offline CPU deployment contract (≤ 8 GiB RSS, ≤ 60 s load, ≤ 30 s/request, ≤ 80 words, ≤ 256 native tokens):

1. **`gru` (baseline):** A 2-layer unidirectional GRU (`embed_dim=256`, `hidden_size=512`, `vocab_size=4096`, `dropout=0.15`, `22.54 MiB` `state_dict`) trained for 12 epochs (`seq_len=128`, `batch_size=64`, AdamW `lr=2e-3` with cosine decay) on the supplied 4,000-story training split. Best validation NLL reached **2.9052** (`84,975` target tokens), and test NLL reached **2.9125** (`87,427` target tokens). Decoding uses `temperature=0.8`, `top_k=40`, `repetition_penalty=1.15`, `max_new_tokens=96`.
2. **`tinystories` (baseline):** Released `roneneldan/TinyStories-33M` (`68.5M` parameters) with `temperature=0.8`, `top_p=0.95`, `repetition_penalty=1.05`, `max_new_tokens=96`.
3. **`qwen` (baseline):** Released `Qwen/Qwen3-0.6B` (`596.0M` parameters). Because `float32` CPU decoding runs at ~1.7 tokens/s, `max_new_tokens=96` timed out (> 30 s) in development trials; we set `max_new_tokens=36` (`temperature=0.7`, `top_p=0.9`, `repetition_penalty=1.08`) so requests complete within the 30 s cap.
4. **`chosen` (baseline):** Released `HuggingFaceTB/SmolLM2-360M` (`361.8M` parameters, `safetensors`), chosen to bridge the capacity gap between 33M and 0.6B while staying comfortably within CPU latency and memory limits (`temperature=0.7`, `top_p=0.9`, `repetition_penalty=1.08`, `max_new_tokens=96`).
5. **`tinystories/improved` (substantive modification):** Multi-candidate continuity and anti-repetition reranking on `TinyStories-33M`. Within the 256-token budget, it samples 3 candidates (`84` tokens each, total `≤ 252` tokens; `temperature=0.8`, `top_p=0.92`, `repetition_penalty=1.18`) and selects the candidate maximizing opening named-entity retention, bigram diversity, clean sentence termination, and minimal opening trigram copying.

## 2. Quantitative Comparison (420 Requests)

All five systems completed 84/84 final requests (28 openings × 3 seeds: `17, 29, 43`) with zero timeouts, context overflows, or memory failures, and 100% same-worker deterministic repeatability (`results/reproduction.jsonl`).

| System / Variant | Mean Words | Median / P90 Latency (s) | Load (s) | Peak RSS (MiB) | Distinct-2 | Mean Rep. Bigrams | Trigram Copy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gru` (baseline) | 67.6 | 0.33 / 0.41 | 0.06 | 454.6 | 0.544 | 0.0172 | 0.00057 |
| `tinystories` (baseline) | 57.1 | 4.23 / 4.93 | 0.98 | 892.1 | 0.697 | 0.0319 | 0.00364 |
| `tinystories` (improved) | 47.7 | 7.19 / 10.31 | 0.75 | 891.6 | **0.787** | **0.0051** | **0.00045** |
| `chosen` (`SmolLM2-360M`) | 71.0 | 21.38 / 23.21 | 1.42 | 2585.9 | 0.705 | 0.0257 | 0.00175 |
| `qwen` (`Qwen3-0.6B`) | 29.9 | 12.90 / 15.39 | 2.25 | 4855.3 | 0.681 | 0.0368 | 0.00378 |

**Interpretation:**
- **Speed vs. quality:** `gru` is fastest (`0.33 s`, `454.6 MiB`) but has the lowest bigram diversity (`0.544`) and frequently drifts into unrelated TinyStories tropes (e.g., `(ordinary_00, gru, baseline, 17)` introduces an owl, mouse, and "Dad in the bowl" after a missing key).
- **Pretrained TinyStories vs. Improved:** Baseline `tinystories` is fast (`4.23 s`, `892 MiB`) and fluent, but exhibits the second-highest repetition (`0.0319`) and highest opening copying among story models (`0.00364`). Reranking (`tinystories/improved`) cuts repeated bigrams **6.3×** (`0.0319 → 0.0051`), cuts opening trigram copying **8.1×** (`0.00364 → 0.00045`), and raises `distinct_2` to **0.787** (`0.910` on `context`, `0.870` on `names`) while staying at `10.31 s` p90 latency.
- **Qwen3-0.6B:** Consumes the most memory (`4855.3 MiB`) and, due to its base/reasoning pretraining, often breaks narrative framing into multiple-choice quiz questions (e.g., `(names_00_changed, qwen, baseline, 17)` outputs `"What is the correct answer? A) A B) B..."`; `(ordinary_00, qwen, baseline, 17)` outputs `"Options: A)..."`).
- **SmolLM2-360M (`chosen`):** Produces the richest, most grounded continuations (`71.0` words, `2585.9 MiB` RSS), preserving unusual names like `Zavri` (`(names_00_changed, chosen, baseline, 17)`) and sibling dialogue around the missing key (`(ordinary_00, chosen, baseline, 17)`), while avoiding `context_00_long` key-unlocking contradictions (`(context_00_long, chosen, baseline, 17)` has Iris knock rather than unlock the door).

## 3. Quality Evaluation and Validation

We designed a deterministic linguistic-and-continuity evaluator (`story_continuity_rules_v1`) scoring all four rubric criteria (`factual_consistency`, `coherence`, `progression`, `language_quality`) with exact substring quotations. It extracts opening character names and physical/possession constraints (e.g., `"did not keep a copy"`, `"ankle was injured"`, `"bridge was closed"`), detects name-substitution drift, flags quiz/meta-commentary leakage, and measures trigram copying and bigram repetition.

On the three controlled perturbations (`evaluation_checks.jsonl`), the evaluator behaved as intended:
- `ctrl_name_substitution`: `factual_consistency` dropped `2 → 0` when `Zavri`/`Kelm` were replaced with `Lily`/`Tim`.
- `ctrl_constraint_contradiction`: `factual_consistency` dropped `2 → 0` when injured `Jon` climbed the ladder.
- `ctrl_repetition_loop`: `language_quality` dropped `2 → 0` and `progression` dropped `2 → 1` under severe repetition.

Comparing the 15 human-rated outputs (`results/human_review.jsonl`) against the 30 automatic outputs (`results/quality_summary.csv`):
- **Where it succeeds:** Exact agreement is `1.00` on `chosen` (`progression`, `language_quality`) and `tinystories/improved` (`language_quality`), and `0.67` on `tinystories/baseline` (`coherence`, `progression`, `language_quality`) and `gru` (`factual_consistency`). It runs in `< 1 ms` per text with zero memory overhead.
- **Where it fails:** It is **too lenient** on semantic off-topic drift when grammar is fluent and names are not explicitly swapped—for instance, `(ordinary_00, tinystories, improved, 17)` switches from a missing key to saving bananas (`human factual_consistency=0`, `automatic=2`), and `(names_00_changed, qwen, baseline, 17)` receives `automatic progression=2` despite quiz formatting because the specific quiz phrasing bypassed the meta-regex. Thus, automatic scores overestimate `qwen` and `gru` relative to human reading (`automatic_pass_human_fail` = 1–2 on `qwen`).
- **Course Prometheus-7B-v2.0 baseline:** On our 4-thread CPU environment, Prometheus-7B Q4_K_M loaded in `4.13 s` (`7714.5 MiB` RSS) but timed out at `94.5 s` on its first criterion request (`gru:baseline:factual_consistency`, 90 s limit), yielding `BASELINE_ERROR` (`scored=0`). This highlights a practical operational finding: a 7B GGUF judge is near the 8–9 GiB ceiling and too slow for 4-thread CPU evaluation without GPU or smaller judges, whereas our rule evaluator executes reliably in milliseconds—though it cannot replace human semantic reading for subtle plot drift.

## 4. Recommendations

- **For Editors (continuity and minimal corrective work):** Recommend **`chosen` (`HuggingFaceTB/SmolLM2-360M`)**. In our human reading and 420-request metrics, it best preserves character identities (`Zavri`, `Ben`, `Leah`), scene constraints (`context_00_long` knocking instead of contradicting the missing key), and natural dialogue, requiring the least factual/structural rewriting while fitting within CPU limits (`21.4 s` median latency, `2.53 GiB` RSS).
- **For Writers (useful alternative ideas and fast iteration):** Recommend **`tinystories/improved`** (3-candidate reranked `TinyStories-33M`). It achieves the highest lexical diversity (`distinct_2 = 0.787`), lowest repetition (`0.0051`), and lowest opening copying (`0.00045`) at `7.19 s` median latency and `891.6 MiB` RSS, offering varied, readable scene branches quickly—though writers must still verify long-range constraint continuity (`context_00_long`).
- **Does our evaluation method support these recommendations?** Partially. Quantitative diversity/copy metrics and controlled checks confirm `tinystories/improved`'s diversity gains and catch explicit name/constraint/quiz failures, but human reading remains essential to detect off-topic narrative drift (such as `ordinary_00` bananas or `gru` surrealism).
