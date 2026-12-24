# Practical 1 — Oral Defense & Code Guide

**Author:** Angsar Shaumen  
**Purpose:** Quick-reference map of every formula, file location, and design decision for defending Practical 1.

---

## 1. Where Every File Lives

Codabench's evaluation runner requires the starter scripts and student entrypoints at the submission root, so all Codabench-required files live cleanly inside `submission/`, while your defense and report materials stay cleanly at the top level.

### Top-Level Files (What You Open for Defense)
- `Practical1_Walkthrough.ipynb`: Single-notebook summary of formulas, saved metrics, real outputs, and plots.
- `report.pdf`: Compiled 6-page LMS report (source in `report_src/report.tex` and `report_src/figures/`).
- `media/Как_запустить_генератор_историй_на_процессоре.m4a`: 24m 20s Russian audio walkthrough.

### Inside `submission/` — Files YOU Implemented / Edited
| File | Purpose | Key Functions / Symbols |
| :--- | :--- | :--- |
| `submission/train.py` | Trains 2-layer unidirectional GRU on GPU/CPU | `StoryGRU` (L18), `evaluate_split` (L64), `main` (L78) |
| `submission/gru_config.json` | GRU hyperparameters (`embed=256`, `hidden=512`, `layers=2`, `epochs=12`) | `architecture`, `training` |
| `submission/solution.py` | Offline CPU inference for all 5 systems + reranking | `StoryGRU` (L16), `load_gru` (L41), `_score_candidate` (L81), `GRUSystem` (L102), `HFSystem` (L166), `load_system` (L291) |
| `submission/evaluator_solution.py` | Deterministic linguistic & continuity evaluator | `StoryRuleEvaluator.evaluate` (L43), `load_evaluator` (L199) |
| `submission/model_registry.json` | Pinned HF revisions (`TinyStories-33M`, `Qwen3-0.6B`, `SmolLM2-360M`) | `tinystories`, `qwen`, `chosen` |
| `submission/experiment_plan.json` | Declares `improvement.system_id = "tinystories"` and decoding settings | `improvement`, `systems` |
| `submission/evaluation_checks.jsonl` | 3 controlled perturbation checks | `ctrl_name_substitution`, `ctrl_constraint_contradiction`, `ctrl_repetition_loop` |

### Inside `submission/` — Course-Provided Scripts & Saved Data
- **Course scripts (unmodified):** `evaluate_gru.py`, `run_experiment.py`, `evaluate.py`, `copy_metrics.py`, `prepare_review.py`, `run_evaluator.py`, `quality.py`, `check_submission.py`, `tokenizer.py`, `word_metrics.py`, `assets.py`.
- **Folders:** `submission/data/` (4k train / 500 val / 500 test + 28 prompts), `submission/artifacts/` (`model.pt` 22.54 MiB, `vocab.json`), `submission/results/` (420 requests, CSVs, reviews), `submission/evaluation/` (`rubric.md`, `selection.json`, `evaluator_profile.json`).

---

## 2. Core Formulas & Where They Live in Code

### (1) Token-Weighted NLL (Negative Log-Likelihood)
$$\mathrm{NLL} = -\frac{1}{N_{\mathrm{tok}}} \sum_{t=1}^{N_{\mathrm{tok}}} \log P_\theta(y_t \mid y_{<t})$$
- **Intuition:** Measures how surprised the GRU is by the true next token $y_t$ given previous tokens $y_{<t}$. Higher predicted probability $P_\theta(y_t \mid y_{<t})$ $\implies$ smaller $-\log P_\theta$ $\implies$ **lower NLL is better**. Perplexity is $\exp(\mathrm{NLL})$ ($\approx e^{2.91} \approx 18.4$ effective choices out of 4,096 tokens).
- **In Code:**
  - `submission/evaluate_gru.py` (`measure`, lines 10–27): Splits stories into 96-token windows, runs `logits, _ = model(x)`, sums `F.cross_entropy(..., ignore_index=pad, reduction='sum')`, and divides by `(y != pad).sum()`.
  - `submission/train.py` (`evaluate_split`, lines 64–75): Same calculation during training checkpoints.
- **Our Results (`submission/results/gru_evaluation.json`):** Validation NLL = `2.9052` (`84,975` tokens), Test NLL = `2.9125` (`87,427` tokens).

### (2) Reranking Score $S(x, y)$ in `tinystories/improved`
$$S(x, y) = 1.5\,\mathrm{Ent}(x,y) + 1.2\,\mathrm{Div}_2(y) - 2.0\,\mathrm{Copy}_3(x,y) + 0.4\,\mathbb{I}_{\mathrm{EOS}}(y) + 0.3\,\min\!\left(\frac{|y|}{60}, 1\right)$$
- **How it works:** Generates $K=3$ candidate continuations ($84$ tokens each, $3 \times 84 = 252 \le 256$ token budget) with `temperature=0.8`, `top_p=0.92`, `repetition_penalty=1.18`, then picks the candidate with the highest $S(x, y)$:
  1. $1.5\,\mathrm{Ent}(x,y)$: Fraction of capitalized named entities from opening $x$ retained in continuation $y$.
  2. $1.2\,\mathrm{Div}_2(y)$: Unique word bigrams divided by total word bigrams in $y$.
  3. $-2.0\,\mathrm{Copy}_3(x,y)$: Fraction of 3-word trigrams in $y$ copied from opening $x$.
  4. $0.4\,\mathbb{I}_{\mathrm{EOS}}(y)$: `1` if $y$ ends on `.`, `!`, or `?`, else `0`.
  5. $0.3\,\min(|y|/60, 1)$: Prevents very short continuations from gaming diversity.
- **In Code:** `submission/solution.py` — `_extract_entities` (L75–78), `_score_candidate` (L81–99), and `HFSystem.generate` (L240–274).
- **Note:** Weights `(1.5, 1.2, -2.0, 0.4, 0.3)` are hand-tuned heuristic weights, not learned.

### (3) Quality Evaluation & Validation
1. **Automatic Scoring (`submission/evaluator_solution.py`, `StoryRuleEvaluator.evaluate` L43–195):**
   - `factual_consistency` (L71–127): Checks explicit constraint regexes (injured Jon climbing, closed bridge, Iris's missing key, blue bag vs. medicine), meta/quiz leakage (`is_meta`), and character-name drift (`_names(opening)` vs. `_names(continuation)`).
   - `progression` (L129–144): Checks `copy_rate` (opening trigram overlap) and `rep_bi` ($1 - |\text{unique bigrams}|/|\text{bigrams}|$).
   - `language_quality` (L146–158): Checks `<UNK>` token rate and `rep_bi`.
   - `coherence` (L160–172): Combines meta/UNK checks, factual gaps, and repetition.
2. **Validation Against Human Reading (`submission/quality.py`, `summarize` L48–68):**
   - Pairs the **15** overlapping items (`submission/results/human_review.jsonl` vs. `submission/results/automatic_review.jsonl`) $\times$ **4 criteria** = **60 paired ratings** `(auto=a, human=b)`:
     - **Exact agreement:** $\frac{\sum \mathbb{I}(a = b)}{|\text{pairs}|}$ (`quality.py` L63) $\rightarrow$ **$26/60 = 43.3\%$** overall.
     - **Mean absolute difference (MAD):** $\frac{\sum |a - b|}{|\text{pairs}|}$ (`quality.py` L64).

---

## 3. Why `HuggingFaceTB/SmolLM2-360M`?
1. **Fits CPU & Budget Caps:** `361.8M` parameters ($\le 2\text{B}$ limit), `724 MB` `safetensors` ($\le 5\text{ GiB}$ disk limit), `2585.9 MiB` peak RSS ($\le 8\text{ GiB}$ RAM limit), `21.38 s` median / `23.21 s` p90 latency ($\le 30\text{ s}$ request cap).
2. **Bridges Capacity & Speed:** Much stronger general English fluency than `TinyStories-33M` (`68.5M`), while being **~2× lighter in RAM** and faster per token than `Qwen3-0.6B` (`596M`, which needed `max_new_tokens=36` to avoid 30s timeouts and slipped into MCQ quiz format).
3. **Clean Provenance:** Standard Llama-style architecture (`trust_remote_code=False`), native `safetensors`, pinned immutable 40-char commit hash (`f8027fd0eaeea54caa13c31d31b9fdc459c38b49`).
4. **Best for Editors:** Preserves unfamiliar names (`Zavri`), writes natural dialogue (`ordinary_00`), and avoids key-unlocking contradictions (`context_00_long`).

---

## 4. Follow-Up Defense Questions (P90, Model Selection, Errors)

### Q: What is `p90` latency?
- **Meaning:** The **90th-percentile request latency** — 90% of requests finished in this time or less, and only the slowest 10% took longer. It captures tail latency (long prompts / worst-case CPU slowdowns) that median (`p50`) hides, proving whether the system stays safely under the `30 s` timeout even on harder inputs (`SmolLM2-360M` has `p90 = 23.21 s < 30 s`).
- **Formula & Code (`submission/evaluate.py` L34):** Nearest-rank percentile on sorted request times:
  $$L_{0.90} = \text{sorted\_times}[\lceil 0.90 \cdot n \rceil - 1]$$
  For $n = 84$ requests, $\lceil 0.90 \times 84 \rceil - 1 = 76 - 1 = 75$ (the 76th fastest request out of 84).

### Q: How did you choose the models (both `chosen` and final recommendations)?
1. **Choosing the 4th model (`chosen = HuggingFaceTB/SmolLM2-360M`):** Screened against the CPU deployment constraints (`<= 2B` params, `<= 5 GiB` disk, `<= 8 GiB` RAM, `<= 30 s` request, `safetensors`, `trust_remote_code=False`). Larger `0.6B–1.5B` `float32` models approach or exceed the 30 s CPU cap (`Qwen3-0.6B` timed out at 96 tokens), while `TinyStories-33M` lacks general English breadth. `SmolLM2-360M` (`361.8M` params, `724 MB`, `2.53 GiB` RAM, `23.21 s` p90) hits the exact sweet spot.
2. **Choosing final audience recommendations (evidence-driven):**
   - **Editors** need factual consistency and minimal rewriting $\to$ **`SmolLM2-360M`** (best entity/constraint retention on `names_00_changed` and `context_00_long`, `71.0` words, `0` failures).
   - **Writers** need diverse alternative ideas quickly $\to$ **`tinystories/improved`** (highest `Distinct-2 = 0.787`, **6.3× lower** bigram repetition `0.0051`, **8.1× lower** prompt copying `0.00045`, `7.19 s` median latency).

### Q: What errors occurred, and what do they mean?
- **In our final 420-request experiment (`results/metrics.csv`):** **`0` errors** (`420/420 ok`: `timeouts=0`, `context_overflows=0`, `memory_limits=0`, `errors=0`).
- **During development (`qwen/baseline` at `max_new_tokens=96`):** Hit `TimeoutError: Request exceeded its time budget` (>30 s) because `Qwen3-0.6B` runs at `~1.7 tok/s` in `float32` on 4-thread CPU. Resolved by capping `max_new_tokens=36`.
- **In Codabench submission #1 (88%):** `FileNotFoundError: '/app/ingested_program/data/vocab.json'` in `GRUSystem` because Codabench does not mount `data/` in the submission root. Resolved by loading `artifacts/vocab.json` first (`submission/solution.py` L105-107).
- **In Codabench submission #2 (24/25 = 96%):** `BASELINE_ERROR` on `teacher_baseline` (`Prometheus-7B-v2.0` Q4_K_M timed out at `1200.44 s > 1200 s` batch limit with `7664.5 MiB` RSS, `19/26` scored). This is an organizer/course-baseline CPU timeout, not a student error (`24/24` student checks passed).
- **General schema meanings (`evaluate.py` / `specification.md`):** `timeout` = exceeded 30 s; `context_overflow` = prompt $\ge$ model `max_position_embeddings`; `memory_limit` = process-tree RSS $> 8192\text{ MiB}$; `error` = runtime exception; `evaluator_error` = evaluator crashed/returned invalid JSON.

