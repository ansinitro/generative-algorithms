# Practical 1 — Choosing and Evaluating a Story Continuation System

**Author:** Angsar Shaumen  
**Course:** Generative Algorithms (Week 1)

## Clean Directory Structure

```text
practical1/
├── README.md                      # You are here
├── Practical1_Walkthrough.ipynb   # Single-file interactive defense walkthrough (executed)
├── report.pdf                     # Final PDF report for LMS submission
├── DEFENSE_GUIDE.md               # Oral defense Q&A & formula cheat sheet
├── report_src/                    # LaTeX source & 300-DPI figures
│   ├── report.tex
│   └── figures/
├── media/                         # Russian CPU walkthrough audio (.m4a)
└── submission/                    # Exact Codabench submission root (24/24 student checks PASS)
    ├── train.py                   # 2-layer unidirectional GRU training
    ├── solution.py                # CPU inference for all 5 systems + improved reranking
    ├── evaluator_solution.py      # Rule-based continuity & quality evaluator
    ├── artifacts/                 # Trained model.pt (22.54 MiB) & vocab.json
    ├── data/                      # TinyStories subset & 28 final openings
    ├── evaluation/                # Rubric, selection, evaluator profile
    ├── results/                   # Saved 420-request metrics, reviews & summaries
    └── ...                        # Course runner & checker scripts
```

## Quick Links
- **Open for oral defense:** [Practical1_Walkthrough.ipynb](Practical1_Walkthrough.ipynb) & [DEFENSE_GUIDE.md](DEFENSE_GUIDE.md)
- **Upload to LMS:** [report.pdf](report.pdf)
- **Codabench ZIP source:** `submission/`
