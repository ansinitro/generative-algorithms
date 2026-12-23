---
name: coursework-organization
description: Standardize folder layout, Codabench submission isolation, walkthrough notebooks, cleanup, and Git hygiene for all weekly labs and practical tasks in Generative Algorithms. Use whenever starting, organizing, cleaning up, or finalizing any weekly lab or practical assignment.
---

# Coursework Organization & Consistency Skill

Enforce this exact repository structure for every weekly assignment (`week01/`, `week02/`, ...) so labs, Codabench submissions, reports, media, and website assets stay clean and consistent.

## 1. Standard Weekly Folder Layout

```text
generative-algorithms/
├── README.md                                       # Weekly index (keep updated)
├── .gitignore                                      # Ignores venvs, caches, zips, _course_check/, etc.
├── .agents/skills/
│   ├── latex-academic-report/SKILL.md              # LaTeX/PDF report standards
│   └── coursework-organization/SKILL.md            # This layout & hygiene skill
├── website/                                        # Portfolio & interactive study site
└── weekXX/
    ├── labX_<short_name>/
    │   ├── *_COMPLETED.ipynb                       # Executed notebook with STUDENT_NAME filled
    │   ├── LABX_COMPLETION_NOTES.md
    │   └── <dataset files>
    └── practicalX/
        ├── README.md                               # Clean overview & quick links
        ├── PracticalX_Walkthrough.ipynb            # Single-file executed defense notebook
        ├── report.pdf                              # Self-contained compiled PDF for LMS
        ├── DEFENSE_GUIDE.md                        # Oral Q&A, formulas, & code map
        ├── report_src/
        │   ├── report.tex                          # LaTeX source (uses figures/)
        │   └── figures/                            # 300-DPI PNG plots from saved results
        ├── media/                                  # Audio/video walkthroughs if provided
        └── submission/                             # Exact Codabench flat submission root
            ├── train.py / solution.py / ...
            ├── artifacts/  data/  evaluation/  results/
            └── ... (course scripts & required JSONs)
```

## 2. Hard Rules for Codabench / Grader Tasks
- **Isolate flat grader packages inside `submission/`:** Never scatter 20+ grader scripts at `practicalX/` root, and never reorganize files *inside* `submission/` into subfolders (Codabench hardcodes root paths and imports).
- **Relative ZIP root:** When creating `weekXX/practicalX_submission.zip`, archive files **from inside `submission/`** so required paths sit at the ZIP root—never wrapped inside an outer `submission/` folder—and exclude `_course_check/`, `data/`, `check_results/`, caches, and virtualenvs.
- **Keep `.venv*` and `MODEL_CACHE/` outside `submission/`** (or delete after verification) so they are never packaged or committed.

## 3. Defense-Ready Deliverables Checklist
Before finalizing any practical task:
1. **`PracticalX_Walkthrough.ipynb`:** Executed with `0` errors from saved artifacts (no retraining needed), displaying live-inspected Python snippets from `submission/*.py`, formulas, summary tables, sample outputs, and embedded 300-DPI figures.
2. **`report.pdf` (via `latex-academic-report` skill):** Self-contained (formulas, module map, code listing, full result/agreement tables, verbatim sample outputs, figures), within word limit, zero table overflows.
3. **`DEFENSE_GUIDE.md`:** Plain-English answers for model selection, architecture/loss formulas, modification tradeoffs, and evaluator agreement.
4. **Cleanup & Git Sync:** Delete temporary caches, `.venv*`, starter ZIPs, `_course_check/`, `check_results/`, and LaTeX `.aux`/`.log`/`.out` files; verify `git status` is clean; update root `README.md`; commit and push to `origin/main`.
5. **Website Handoff (if applicable):** Sync `report.pdf`, walkthrough notebook, figures, and audio into `website/assets/`.
