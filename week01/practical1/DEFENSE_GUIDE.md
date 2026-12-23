# Practical 1 — Oral Defense & Code Guide

**Author:** Angsar Shaumen  
**Purpose:** Quick-reference map of every formula, file location, and design decision for defending Practical 1.

---

## 1. Where Every File Lives (4-Bucket Map)

All `.py` scripts at `week01/practical1/` root **must remain at root** because Codabench's checker and the course scripts import them directly from the submission root.

### Bucket A — Files YOU Implemented / Edited
| File | Purpose | Key Functions / Symbols |
| :--- | :--- | :--- |
| `train.py` | Trains 2-layer unidirectional GRU on GPU/CPU | `StoryGRU` (L18), `evaluate_split` (L64), `main` (L78) |
| `gru_config.json` | GRU hyperparameters (`embed=256`, `hidden=512`, `layers=2`, `epochs=12`) | `architecture`, `training` |
| `solution.py` | Offline CPU inference for all 5 systems + reranking | `StoryGRU` (L16), `load_gru` (L41), `_score_candidate` (L81), `GRUSystem` (L102), `HFSystem` (L166), `load_system` (L291) |
| `evaluator_solution.py` | Deterministic linguistic & continuity evaluator | `StoryRuleEvaluator.evaluate` (L43), `load_evaluator` (L199) |
| `report.md` / `report.tex` / `report.pdf` | Final report (with figures in `figures/`) | 4 pages, fitted tables, 3 high-DPI plots |

### Bucket B — Configurations & Evidence You Populated
- `model_registry.json`: Pinned HF revisions for `tinystories`, `qwen`, and `chosen` (`HuggingFaceTB/SmolLM2-360M`).
- `experiment_plan.json`: Declares `improvement.system_id = "tinystories"` and decoding settings for all 5 systems.
- `evaluation/evaluator_profile.json`: Declares `story_continuity_rules_v1` (`kind: "rule"`).
- `evaluation_checks.jsonl`: 3 controlled perturbation checks (`ctrl_name_substitution`, `ctrl_constraint_contradiction`, `ctrl_repetition_loop`).

### Bucket C — Course-Provided Scripts (Unmodified)
- `evaluate_gru.py` (computes validation/test/probe NLL), `run_experiment.py` (runs all 5 systems on 28 openings $\times$ 3 seeds = 420 records), `evaluate.py` (computes latency, RSS, `distinct_2`, `mean_repeated_bigrams`, `mean_seed_uniqueness`), `copy_metrics.py` (`mean_opening_trigram_copy`), `prepare_review.py`, `run_evaluator.py`, `quality.py` (computes agreement between human & automatic reviews), `check_submission.py`, `tokenizer.py`, `word_metrics.py`, `assets.py`.

### Bucket D — Data, Weights & Results Folders
- `data/`: 4,000 train / 500 validation / 500 test stories + `vocab.json` (4,096 tokens) + 8 dev & 28 final openings.
- `artifacts/`: Trained GRU weights `model.pt` (`22.54 MiB`), `vocab.json`, `gru_config.json`.
- `results/`: `training.csv`, `gru_evaluation.json`, `requests.jsonl` (420 rows), `metrics.csv`, `copy_metrics.csv`, `loading.csv`, `reproduction.jsonl`, `human_review.jsonl` (15 rows), `automatic_review.jsonl` (30 rows), `quality_summary.csv` (20 rows).
- `figures/` & `media/`: 3 report PNG charts and your Russian audio walkthrough (`.m4a`).

---

## 2. Core Formulas & Where They Live in Code

### (1) Token-Weighted NLL (Negative Log-Likelihood)
$$\mathrm{NLL} = -\frac{1}{N_{\mathrm{tok}}} \sum_{t=1}^{N_{\mathrm{tok}}} \log P_\theta(y_t \mid y_{<t})$$
- **Intuition:** Measures how surprised the GRU is by the true next token $y_t$ given previous tokens $y_{<t}$. Higher predicted probability $P_\theta(y_t \mid y_{<t})$ $\implies$ smaller $-\log P_\theta$ $\implies$ **lower NLL is better**. Perplexity is $\exp(\mathrm{NLL})$ ($\approx e^{2.91} \approx 18.4$ effective choices out of 4,096 tokens).
- **In Code:**
  - `evaluate_gru.py` (`measure`, lines 10–27): Splits stories into 96-token windows, runs `logits, _ = model(x)`, sums `F.cross_entropy(..., ignore_index=pad, reduction='sum')`, and divides by non-padding token count `(y != pad).sum()`.
  - `train.py` (`evaluate_split`, lines 64–75): Same calculation during training checkpoints.
- **Our Results (`results/gru_evaluation.json`):** Validation NLL = `2.9052` (`84,975` tokens), Test NLL = `2.9125` (`87,427` tokens).

### (2) Reranking Score $S(x, y)$ in `tinystories/improved`
$$S(x, y) = 1.5\,\mathrm{Ent}(x,y) + 1.2\,\mathrm{Div}_2(y) - 2.0\,\mathrm{Copy}_3(x,y) + 0.4\,\mathbb{I}_{\mathrm{EOS}}(y) + 0.3\,\min\!\left(\frac{|y|}{60}, 1\right)$$
- **How it works:** Generates $K=3$ candidate continuations ($84$ tokens each, $3 \times 84 = 252 \le 256$ token budget) with `temperature=0.8`, `top_p=0.92`, `repetition_penalty=1.18`, then picks the candidate with the highest $S(x, y)$:
  1. $1.5\,\mathrm{Ent}(x,y)$: Fraction of capitalized named entities from opening $x$ retained in continuation $y$ (keeps characters like `Zavri`, `Ben`, `Leah`).
  2. $1.2\,\mathrm{Div}_2(y)$: Unique word bigrams divided by total word bigrams in $y$ (rewards non-repetitive phrasing).
  3. $-2.0\,\mathrm{Copy}_3(x,y)$: Fraction of 3-word trigrams in $y$ copied from opening $x$ (penalizes parroting the prompt).
  4. $0.4\,\mathbb{I}_{\mathrm{EOS}}(y)$: `1` if $y$ ends on `.`, `!`, or `?`, else `0` (prefers complete sentences).
  5. $0.3\,\min(|y|/60, 1)$: Prevents very short continuations from gaming diversity.
- **In Code:** `solution.py` — `_extract_entities` (L75–78), `_score_candidate` (L81–99), and `HFSystem.generate` (L240–274).
- **Note:** Weights `(1.5, 1.2, -2.0, 0.4, 0.3)` are hand-tuned heuristic weights, not learned.

### (3) Quality Evaluation & Validation
Two distinct stages:
1. **Automatic Scoring (`evaluator_solution.py`, `StoryRuleEvaluator.evaluate` L43–195):**
   - `factual_consistency` (L71–127): Checks explicit constraint regexes (injured Jon climbing, closed bridge, Iris's missing key, blue bag vs. medicine), meta/quiz leakage (`is_meta`), and character-name drift (`_names(opening)` vs. `_names(continuation)`).
   - `progression` (L129–144): Checks `copy_rate` (opening trigram overlap) and `rep_bi` ($1 - |\text{unique bigrams}|/|\text{bigrams}|$); penalizes short/copied/meta text.
   - `language_quality` (L146–158): Checks `<UNK>` token rate and `rep_bi`.
   - `coherence` (L160–172): Combines meta/UNK checks, factual gaps, and repetition.
2. **Validation Against Human Reading (`quality.py`, `summarize` L48–68):**
   - You read and rated **15** outputs (`results/human_review.jsonl`); the evaluator ran on **30** outputs (`results/automatic_review.jsonl`).
   - On the **15 overlapping items** $\times$ **4 criteria** = **60 paired ratings** `(auto=a, human=b)`:
     - **Exact agreement:** $\frac{\sum \mathbb{I}(a = b)}{|\text{pairs}|}$ (`quality.py` L63) $\rightarrow$ **$26/60 = 43.3\%$** overall.
     - **Mean absolute difference (MAD):** $\frac{\sum |a - b|}{|\text{pairs}|}$ (`quality.py` L64).
     - **Strong disagreements:** `auto=2 & human=0` (`L65`) and `auto=0 & human=2` (`L66`).

---

## 3. Why `HuggingFaceTB/SmolLM2-360M`?
1. **Fits CPU & Budget Caps:** `361.8M` parameters ($\le 2\text{B}$ limit), $\approx 724\text{ MB}$ `safetensors` ($\le 5\text{ GiB}$ disk limit), `2585.9 MiB` peak RSS ($\le 8\text{ GiB}$ RAM limit), `21.38 s` median / `23.21 s` p90 latency ($\le 30\text{ s}$ request cap).
2. **Bridges Capacity & Speed:** Much stronger general English fluency and instruction/narrative grounding than `TinyStories-33M` (`68.5M`), while being **~2× lighter in RAM** and faster per token than `Qwen3-0.6B` (`596M`, which needed `max_new_tokens=36` to avoid 30s timeouts and slipped into MCQ quiz format).
3. **Clean Provenance:** Standard Llama-style architecture (`trust_remote_code=False`), native `safetensors`, pinned immutable 40-char commit hash (`f8027fd0eaeea54caa13c31d31b9fdc459c38b49`).
4. **Best for Editors:** Preserves unfamiliar names (`Zavri`), writes natural dialogue (`ordinary_00`), and avoids key-unlocking contradictions (`context_00_long`).
