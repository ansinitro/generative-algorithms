# Continuation Quality Evaluation

Read the opening and displayed continuation together. Use the same four criteria for your independent reading and your selected automatic evaluator. Keep criteria separate; no single overall story score is required.


| Criterion | 0 | 1 | 2 |
| --- | --- | --- | --- |
| `factual_consistency` | An explicit contradiction of the opening or an unexplained change in a character's identity or an established property | An ambiguous statement or a substantial continuity gap prevents a confident decision | No conflict with established facts is identified |
| `coherence` | The narrative is difficult to follow because of incompatible events, broken references, or disconnected fragments | The continuation is understandable but has a disruptive causal, temporal, or referential gap | The events and references form an understandable continuation |
| `progression` | No new story event or meaningful development; the answer only copies the opening, gives instructions or commentary, or consists of unrelated text | Some development occurs, but substantial copying, circular repetition, or irrelevant material limits its usefulness | The text adds a relevant event, reaction, dialogue, or meaningful scene development |
| `language_quality` | Persistent grammatical or lexical problems, fragments, or repetition make the text difficult to understand | The text is readable but contains noticeable language problems or disruptive repetition | The language is understandable and reasonably fluent, with no disruptive language defects |

Score each criterion separately. There is no required plot, preferred writing style, or overall score.

Use `null` only when a criterion cannot be assessed, and explain why. Uncertainty about an otherwise readable story is usually a score of 1, not a missing rating. If generation failed, retain the selected record with all four scores `null`, even when partial text is available; the generation failure is already counted separately. A successful but empty or purely non-story answer receives `progression=0`; other criteria can be `null` if there is no assessable story content. Missing scores are never converted to 0 or treated as passes.


## Selection and records

`selection.json` fixes 30 automatic and 15 human records. Each review JSONL row has `prompt_id,system_id,variant,seed,status,criteria,error`. Status is `ok`, `generation_failed`, or, only for automatic records, `evaluator_error`. Keep all selected failures. A criterion contains exactly `score,explanation,evidence`. Score is 0, 1, 2 or null. Evidence is a list of `{"source":"opening" or "continuation","quote":"exact substring"}`. Explain every rating; quote locatable concerns, especially contradictions. Missing values never become zero.

Read the 15 human-subset texts before seeing automatic results. Preserve initial decisions and later revisions separately. In the automatic subset, your evaluator must attempt at least one substantive criterion (factual_consistency, coherence or progression); dimensions beyond its scope may be null with an explanation. A formula or trained model is allowed. Declare training/calibration data and preserve the human evaluation subset outside fitting and selection.

`run_evaluator.py` sends only the opening, continuation and rubric, without generator identity or human ratings. The same method and configuration apply to all five systems. Profile hashes and raw traces link results but do not prove authorship or the order in which a reader formed an opinion.

## Summary

Run `quality.py`. It produces 20 rows: five systems × four criteria. Columns are `system_id,variant,criterion,selected,generation_failed,evaluator_errors,automatic_scored,automatic_unassessable,automatic_mean,human_selected,paired,exact_matches,exact_agreement,mean_absolute_difference,automatic_pass_human_fail,automatic_fail_human_pass`.

Counts include failures; means include numerical scores only. Paired agreement uses only successful human and automatic ratings with numerical scores for that criterion. Exact agreement is equal-score pairs divided by paired records; absolute difference is the mean absolute score difference. Strong disagreements are automatic=2/human=0 and its reverse. Leave a mean blank if its denominator is zero. A disagreement with one student's reading is not automatically an objective error.

For a controlled evaluator check, save `evaluation_checks.jsonl` with `id,opening,original,changed,expected_effect,observed_effect,interpretation`. Report what you changed and why that should or should not affect the chosen criterion. One or more cases are required; do not claim population accuracy from them.
