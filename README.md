# Generative Algorithms — Coursework

**Author:** Angsar Shaumen  
**Repository:** `ansinitro/generative-algorithms`

## Repository Layout

Each week has its own folder (`week01/`, `week02/`, …), with one subfolder per lab or practical task:

```text
.
├── README.md
├── .gitignore
├── .agents/skills/latex-academic-report/SKILL.md
├── website/                                        # Portfolio & interactive study site
└── week01/
    ├── lab1_meet_the_generator/
    │   ├── GA_Lab1_Meet_the_Generator.ipynb
    │   ├── GA_Lab1_Meet_the_Generator_COMPLETED.ipynb
    │   ├── LAB1_COMPLETION_NOTES.md
    │   └── input.txt
    └── practical1/
        ├── README.md
        ├── Practical1_Walkthrough.ipynb            # Single-file defense notebook
        ├── report.pdf                              # Compiled PDF report for LMS
        ├── DEFENSE_GUIDE.md                        # Oral Q&A & formula cheat sheet
        ├── report_src/                             # LaTeX source & 300-DPI figures
        ├── media/                                  # Audio walkthrough (.m4a)
        └── submission/                             # Codabench submission root
```

## Weekly Index

### Week 1
- **Lab 1 — Meet the Generator** (`week01/lab1_meet_the_generator/`)
  - Executed end-to-end on the supplied Tiny Shakespeare corpus (`1,115,394` chars, `40,000` lines).
  - 81-point grid search (`ORDER` 0–8 × `TEMP` 0.2–3.0): best score **`0.920`** at `ORDER = 5`, `TEMP = 3.0`.
- **Practical 1 — Choosing and Evaluating a Story Continuation System** (`week01/practical1/`)
  - Evaluated 5 systems (`gru/baseline`, `tinystories/baseline`, `tinystories/improved`, `chosen/baseline` = `SmolLM2-360M`, `qwen/baseline` = `Qwen3-0.6B`) across `420` requests (`28` openings × `3` seeds × `5` systems; `0` failures; `100%` repeatability).
  - `tinystories/improved` (3-candidate continuity & anti-repetition reranking) raised `distinct_2` (`0.697 → 0.787`), cut repeated bigrams **6.3×**, and cut opening trigram copying **8.1×**.
  - **Recommendations:** `SmolLM2-360M` for **editors**; `tinystories/improved` for **writers**.
  - **Codabench Verification:** `24 / 24` student technical checks **PASS**.
