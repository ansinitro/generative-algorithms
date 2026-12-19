# Lab 1 Completion Notes — Meet the Generator

## Dataset Used
- **File:** `/home/ansinitro/AITU/GA/input.txt` (teacher-supplied Tiny Shakespeare corpus)
- **Size:** 1,115,394 bytes
- **Total characters:** 1,115,394
- **Total lines:** 40,000

## Summary of Completed Parts
- **Setup:** Verified and loaded the teacher-supplied `input.txt` using UTF-8, printing its absolute path, byte size, character count, line count, and first 200 characters.
- **Part 1 (Generation by rules):** Predicted and verified `1296` sentences after expanding each list to 6 options (`TODO 1.1`) and `2592` sentences after adding the second template (`TODO 1.2`). Explained why rule-based grammars cannot exceed author-defined bounds (`TODO 1.3`).
- **Part 2 (Generation from a distribution):** Explained character-frequency vs. uniform sampling (`TODO 2.1`) and computed the corpus space probability `0.15` (`0.152316`, `TODO 2.2`).
- **Part 3 (Conditioning):** Explained the quality vs. memorization trade-off as `n` grows (`TODO 3.1`) and ran `copy_rate()` for `n = 2..8`, finding `n = 6` (`0.117`) as the smallest `n` strictly above `0.10` (`TODO 3.2`).
- **Part 4 (Temperature):** Analyzed low-temperature repetition (`T = 0.2`) vs. high-temperature typos (`T = 2.0`) (`TODO 4.1`) and greedy decoding loops at `T = 0` (`TODO 4.2`).
- **Part 5 (Metrics):** Ran `n = 0..8`, identifying `n = 5` (`valid = 0.973 >= 0.95`, `TODO 5.1`), `n = 8` (`novelty3 = 0.457 < 0.50`, `TODO 5.2`), and explaining the inverse movement of `valid` and `novelty3` (`TODO 5.3`).
- **Part 6 (Challenge):** Executed an 81-combination grid search (`ORDER` 0–8 × `TEMP` `[0.2, 0.5, 0.8, 1.0, 1.2, 1.5, 2.0, 2.5, 3.0]`) with `seed = 42` and length `3000`.
  - **Best observed configuration:** `ORDER = 5`, `TEMP = 3.0` → `valid = 0.958`, `distinct2 = 0.998`, `novelty3 = 0.962`, `SCORE = 0.920`.
- **Part 7 (Spot the real one):** Generated 5 samples with `MY_SEED = 2026` using `ORDER = 5, TEMP = 3.0`. Identified `A` as the real Shakespeare excerpt (AI-assisted identification based on blank-verse meter, syntax, and coherence; verified as `✅ correct!`).
- **Part 8 (Letters or words?):** Evaluated word-level n-gram models (`n = 1, 2, 3`), contrasting character vs. word models (`TODO 8.1`) and explaining why `n = 1` scores `0.870` despite lacking semantic meaning or global coherence (`TODO 8.2`).
- **Part 9 (Extra):** Completed prompt conditioning (`TODO 9.1`), candidate filtering (`TODO 9.2`, 24% vs. 3% acceptance), and the average-word-length metric (`TODO 9.3`, real = `4.422`).
- **Final Summary:** Populated `answer("final", ...)` and ran `show_summary()` with all 20 answers populated.

## Code Modifications Made
- **Setup cell (Cell 2):** Updated corpus loading to explicitly check local `input.txt` and Colab's `/content/input.txt` first, raising `FileNotFoundError` if missing rather than silently falling back to the artificial text or downloading from GitHub, and added dataset metadata logging (path, bytes, chars, lines, first 200 chars).
- **Part 6 cell (Cell 29):** Added the systematic 81-combination grid search loop before `challenge_run(ORDER, TEMP)` while keeping the original `generate_chars`, `evaluate`, `seed = 42`, and `length = 3000` methodology unchanged.

## Execution Confirmation & Student Review Notes
- Executed `GA_Lab1_Meet_the_Generator_COMPLETED.ipynb` from top to bottom in a fresh Python 3 Jupyter kernel (`nbclient`) with zero cell errors and all outputs/plots preserved.
- **Note for student before Moodle submission:** Replace `STUDENT_NAME = "AITU Student"` in Cell 2 with your full name (and re-run Cell 2 + Cell 44 if you want `show_summary()` to display your name), and review the AI-assisted Part 7 identification (`my_guess = "A"`) and written explanations.
