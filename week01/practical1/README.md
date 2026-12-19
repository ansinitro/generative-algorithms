# Practical 1 — Choosing and Evaluating a Story Continuation System

**Author:** Angsar Shaumen

## Overview
This submission compares four baseline story-continuation systems (`gru`, `tinystories`, `qwen`, `chosen` = `HuggingFaceTB/SmolLM2-360M`) plus one substantive modification (`tinystories/improved`: 3-candidate continuity and anti-repetition reranking within the 256-token budget), alongside a deterministic linguistic-and-continuity evaluator (`story_continuity_rules_v1`).

## Key Files
- `train.py`, `gru_config.json`, `artifacts/model.pt`, `artifacts/vocab.json`: 2-layer unidirectional GRU trained on the 4,000-story TinyStories split (val NLL `2.9052`, test NLL `2.9125`).
- `solution.py`: CPU offline inference wrappers for all 5 systems.
- `evaluator_solution.py`, `evaluation/evaluator_profile.json`, `evaluation_checks.jsonl`: Automatic evaluator and controlled perturbation checks.
- `results/`: Saved development (`development.jsonl`), final 420-request experiment (`requests.jsonl`, `loading.csv`, `reproduction.jsonl`, `metrics.csv`, `copy_metrics.csv`), human review (`human_review.jsonl`), automatic review (`automatic_review.jsonl`, `evaluator_trace.jsonl`), and agreement summary (`quality_summary.csv`).
- `report.md`: Analysis, evaluator validation, and audience recommendations.

## AI Assistance Disclosure
AI assistance (Antigravity / Gemini) was used to help implement the training/inference boilerplate (`train.py`, `solution.py`, `evaluator_solution.py`), run the offline experiment pipeline, and format tables and documentation. All experiments were executed locally, and all 15 human-review ratings and report conclusions were verified against the actual generated outputs and `check_submission.py` logs.
