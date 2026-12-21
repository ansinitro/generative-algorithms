---
name: latex-academic-report
description: Create publication-quality LaTeX/PDF academic reports for Generative Algorithms coursework (with proper equations, fitted tables, high-DPI matplotlib figures from real results, and zero overflow). Use whenever asked to write, format, or compile a report or PDF for any weekly lab or practical task.
---

# LaTeX Academic Report Skill

Follow this workflow whenever creating a PDF report for an assignment in this repository:

## 1. Grounding & Accuracy
- Read all actual experiment outputs (`results/*.csv`, `results/*.jsonl`, `results/*.json`, notebook outputs) before writing.
- Never fabricate metrics, request IDs, or model behaviors. Cite exact request IDs and observed numbers.
- Respect any word-count limit (e.g., `<= 1,500` words excluding tables, quotes, and references).

## 2. Generate Real Figures First
- Save high-DPI (`300 dpi`) matplotlib plots in `<task_dir>/figures/` directly from the saved experiment files (`training.csv`, `metrics.csv`, `quality_summary.csv`, etc.).
- Use clean styling: `axes.spines.top = False`, `axes.spines.right = False`, light grid (`alpha=0.25`), clear axis labels with units, and readable font sizes (`8.5–10.5 pt`).
- Include at least:
  1. Training / loss / optimization curve (if a model was trained or tuned).
  2. Performance vs. resource / quality trade-off chart (highlighting deployment caps such as latency or memory limits).
  3. Evaluation / agreement / ablation comparison chart.

## 3. LaTeX Layout & Typography
- Place `report.tex` and compiled `report.pdf` in the task folder (e.g., `week02/practical2/report.tex`).
- Use `geometry` (`margin=2.0cm`), `lmodern`, `microtype`, `amsmath,amssymb`, `booktabs`, `graphicx`, `float`, `enumitem`, `fancyhdr`, and `hyperref`.
- **Prevent table overflow:** Wrap every wide `tabular` in `\resizebox{\linewidth}{!}{% ... %}` so tables never extend past page margins.
- **Prevent long identifier overflow:** Add `\emergencystretch=2em` in the preamble and use `\allowbreak` inside long `\texttt{...}` model/file identifiers (e.g., `\texttt{HuggingFaceTB/\allowbreak SmolLM2-360M}`).
- **Proper math:** Write all objectives, NLL, metrics, and percentile formulas in display math `\[ ... \]` or inline `$ ... $` with `\mathrm{...}` for multi-letter operators.

## 4. Compile & Clean Up
- Run `pdflatex -interaction=nonstopmode report.tex` twice so references and page numbers resolve.
- Check the log for `Overfull \hbox` warnings (`grep -E "Overfull|Warning|Output written"`) and fix any significant overflows before finalizing.
- Remove LaTeX build artifacts (`rm -f report.aux report.log report.out`).
- Commit `report.tex`, `report.pdf`, and `figures/` to git and push cleanly.
