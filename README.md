# Generative Algorithms — Coursework

**Author:** Angsar Shaumen  
**Repository:** `ansinitro/generative-algorithms`

## Repository Layout

```text
.
├── GA_Lab1_Meet_the_Generator.ipynb            # Lab 1 starter notebook
├── GA_Lab1_Meet_the_Generator_COMPLETED.ipynb  # Lab 1 completed & executed notebook
├── LAB1_COMPLETION_NOTES.md                    # Lab 1 execution & verification notes
├── input.txt                                   # Tiny Shakespeare corpus (Lab 1)
└── practical1/                                 # Practical 1: Story Continuation System
    ├── README.md                               # Practical 1 overview & AI disclosure
    ├── report.md                               # Final report (<= 1,500 words)
    ├── assignment.md                           # Task specification
    ├── specification.md                        # Interface & measurement contract (r4)
    ├── train.py                                # Unidirectional GRU training script
    ├── solution.py                             # Offline CPU inference for all 5 systems
    ├── evaluator_solution.py                   # Rule-based continuity & quality evaluator
    ├── gru_config.json                         # GRU architecture & training config
    ├── experiment_plan.json                    # Experiment & improvement plan
    ├── model_registry.json                     # Pinned HF model revisions & provenance
    ├── artifacts/                              # Trained GRU weights (model.pt) & vocab
    ├── evaluation/                             # Rubric, selection, and evaluator profile
    ├── evaluation_checks.jsonl                 # Controlled evaluator perturbation checks
    └── results/                                # 420-request metrics, reviews, and summaries
```

## Summary of Results

### Lab 1 — Meet the Generator
- Executed end-to-end on the supplied Tiny Shakespeare corpus (`1,115,394` chars, `40,000` lines).
- Systematic 81-combination grid search (`ORDER` 0–8 × `TEMP` 0.2–3.0): best score **`0.920`** at `ORDER = 5`, `TEMP = 3.0`.

### Practical 1 — Choosing and Evaluating a Story Continuation System
- **5 Systems Evaluated (420 requests = 28 openings × 3 seeds × 5 systems, 0 failures, 100% deterministic repeatability):**
  - `gru/baseline`: 2-layer unidirectional GRU (`22.54 MiB`, val NLL `2.9052`, test NLL `2.9125`, `0.33 s` median latency).
  - `tinystories/baseline`: `TinyStories-33M` (`4.23 s` median, `distinct_2 = 0.697`).
  - `tinystories/improved`: 3-candidate continuity & anti-repetition reranking (`7.19 s` median, `distinct_2 = 0.787`, **6.3× lower** bigram repetition, **8.1× lower** opening trigram copying).
  - `chosen/baseline`: `HuggingFaceTB/SmolLM2-360M` (`21.38 s` median, `2585.9 MiB` RSS, strongest continuity & name retention).
  - `qwen/baseline`: `Qwen/Qwen3-0.6B` (`12.90 s` median, `4855.3 MiB` RSS).
- **Recommendations:** `SmolLM2-360M` for **editors** (continuity, minimal fixing) and `tinystories/improved` for **writers** (diverse alternative ideas, fast CPU iteration).
- **Verification:** `24 / 24` student technical checks **PASS** on Codabench.
