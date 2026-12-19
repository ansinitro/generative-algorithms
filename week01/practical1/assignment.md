# Practical 1 — Choosing and Evaluating a Story Continuation System

A writing studio needs a system that continues short English scenes. Editors need continuity and little corrective work; writers need useful alternative ideas. Recommend a system for each audience under the supplied CPU deployment conditions, and establish whether your evaluation method supports those recommendations.

## Generators

Compare four systems:

1. Your own **unidirectional GRU language model**, trained on the supplied TinyStories subset and 4,096-token vocabulary.
2. The supplied pinned **TinyStories-33M** pretrained model.
3. The supplied pinned **Qwen3-0.6B** pretrained model.
4. A **different generator of your choice**, with at most two billion parameters. You may use released weights, train from scratch, or adapt a pretrained model. Declare its sources and supply the runnable checkpoint.

Also develop one substantive modification of one system and compare it with its initial version. A new label or random seed is not a modification. Architecture sizes, optimization, training duration, checkpoint selection and decoding settings are your decisions. Use released weights for the initial versions of the two specified pretrained systems.

The data contains 4,000 training, 500 validation and 500 test stories; eight development openings; and 28 final openings covering ordinary scenes, character-name changes and short/long contexts. Keep the supplied data and vocabulary identities. TinyStories pretrained models may have encountered the source corpus; this comparison does not assume equal pretraining exposure. Conclusions concern this teaching domain, not general literary ability.

## Resource limits

Model choice and implementation must fit the following deployment conditions. Training may use your available hardware; the limits below apply to checking and inference. The published worker uses **CPU inference with 4 threads**, and inference is **offline** after preparation.

**Shared preparation: 900 seconds (15 minutes) per submission.** This stage installs the course runtime libraries, obtains the declared public checkpoints and verifies checkpoint files. The budget is shared by all systems and both evaluators, including the course-supplied models. It is separate from the load and request timers below. The preparation log identifies the current asset and operation. A slow download may exhaust this budget; such a setup failure leaves later execution checks unavailable and requires inspection and a rerun.

| Component | Peak process-tree RSS | Each load/reload | Each request | Whole server batch |
|---|---:|---:|---:|---:|
| Each generator and each modified version | 8 GiB | 60 s | 30 s | 180 s |
| Your automatic evaluator | 8 GiB | 60 s | 60 s per text, all criteria together | 720 s |
| Course Prometheus baseline | 9 GiB | 240 s | 90 s per criterion | 1,200 s |

A generator batch includes its initial load, three calls and an adapter reload. Request time includes generation of every candidate and selection of the returned result. The returned continuation is limited to **80 whitespace-delimited words**; the **256-native-token generation budget is shared across all candidates** in a request. Context-window limits depend on the model; record context overflow and other failures.

The fourth generator and any separately declared improved generator have at most **2 billion parameters**. The submitted GRU weight file is at most **100 MiB**. Each custom checkpoint/selection is at most **5 GiB**, both downloaded and expanded where applicable; separately declared chosen, improved and evaluator assets share a **6 GiB** limit. Reusing the supplied teacher baseline does not duplicate its asset allowance. Checkpoint size on disk and peak RAM are separate limits. See `specification.md` for supported formats and asset declarations.

The full checker has an overall **3,500-second** budget; the Codabench phase has an overall **3,600-second** limit. Component budgets are caps within that overall limit, rather than extra time added to it. Queue waiting and Docker-image preparation are not generator inference measurements. Prometheus costs are not charged to your generator or evaluator's individual budget.

Record resource failures alongside successful outputs. `SETUP_ERROR` means that infrastructure or asset preparation prevented a check from running; it is not a zero-quality continuation or evidence that a model performed poorly. Technical check percentages are not final assignment grades.

## Experiment and quality evaluation

Run the 28 final openings at seeds **17, 29 and 43**, for the four initial systems and the modified version: **420 records including failures**. Preserve outputs, settings and measurements.

Report GRU token-weighted validation/test NLL; output length; word-bigram diversity and repetition; copied opening fragments; variation across seeds; load time; median/p90 request time; peak memory; and failures. Interpret these measurements together.

Use the common rubric for **factual consistency, coherence, progression and language quality**. Independently read the 15 specified outputs. Select, implement or adapt an automatic evaluator for the 30 specified outputs. It may use rules, mathematical/statistical methods, a learned model, an LLM, or a combination. It must address at least one substantive criterion: factual consistency, coherence or progression. It may explicitly abstain on other criteria. Declare its data, calibration, dependencies and limitations, and include a controlled test of its behavior.

The course comparison baseline is **Prometheus-7B-v2.0, Q4_K_M**, using a published criterion-specific rubric and reference illustration. It is an evaluator to investigate: disagreement with it is not automatically a student error. Compare your evaluator with your own reading and the baseline where available. Distinguish failures, abstentions, uncertain judgments and numerical ratings.

Both evaluators must satisfy the separate budgets in **Resource limits**. Prometheus uses its own teacher budget.

Explain where your evaluation succeeds and fails. If you claim that your method works better than Prometheus under particular conditions, support that claim with independently justified examples, coverage and costs. A convincing result is eligible for instructor-reviewed bonus credit; a high agreement score alone does not establish superiority.

## Submission

Upload one ZIP with the required files at its root. It contains your implementation, trained GRU, fourth-model checkpoint or immutable download identity, evaluator implementation/assets, experiment records and report. The exact file tree, interfaces, commands and record schemas are in `specification.md`. Exclude course-supplied fixed model copies, datasets, caches, virtual environments and credentials.

The report is at most **1,500 words**, excluding tables, quotations and references. Present your decisions, comparisons, evaluator validation and recommendations, tied to request IDs. AI assistance is permitted and disclosed in the README. Your human ratings must represent your own reading; you remain responsible for the submitted work.

## What Codabench executes

The checker validates the saved experiment and recomputes its numerical summaries. It independently loads **all four generators and the modified version**, requests continuations for two common short openings, and repeats one request after reloading the adapter. Additional hosted openings follow the same input contract. It checks execution, CPU resources, output limits and same-worker repeatability; no particular continuation is expected.

It then runs **your evaluator and Prometheus on the same live continuation from each working system**, plus six controlled evaluator examples. The report shows the actual texts, time/memory, separate rubric ratings, missing observations and disagreements. These controlled examples probe specified behavior; they do not certify general quality or determine a bonus automatically.

The server subset does not replace your 420-record experiment. Cross-platform sampled text need not match saved text exactly. Semantic ratings are measurements to interpret, not a final grade. The report and individual defense establish whether your evidence supports your conclusions.

Run the supplied full checker before submission. A saved-record-only run is available for debugging and is clearly marked incomplete. Course deadlines and grading weights are announced separately.
