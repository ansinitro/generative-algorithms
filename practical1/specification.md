# Story Submission Interfaces and Measurements — r4

## Worker and budgets

The worker uses Python 3.11, PyTorch 2.5.1, NumPy 2.1.2, Transformers 4.57.3, huggingface-hub 0.36.2, tokenizers 0.22.2, safetensors 0.8.0 and llama-cpp-python 0.3.38 on CPU. The organizer supplies Linux wheels; your requirements file documents your experiment and does not install arbitrary libraries on Codabench. Include additional pure-Python modules in your ZIP if needed. No remote model code or inference APIs are loaded.

The assignment's **Resource limits** section is the complete resource contract: shared preparation, separate generator/evaluator budgets, output caps, checkpoint sizes and the overall checking limit. The same values are distributed in `_course_check/data/limits.json`; trusted `_course_check/teacher_policy.json` applies the current preparation and Prometheus-load budgets to older input-data copies. The public checker and hosted runner apply those values.

Memory means the sum of resident memory (RSS) of a role's process tree, rather than checkpoint size or virtual memory. A load timer starts with the role process and includes imports and checkpoint loading; each subsequent adapter reload has its own load timer. Batch timers include all loads and requests in that role. Generator request timers include candidate generation and selection. The checker measures generation and evaluator roles independently; the course baseline's resource costs are not assigned to the student's individual budgets.

Two organizer-stage watchdogs also apply: installing the packaged runtime libraries is limited to 70 seconds, counted within shared preparation, and the saved-record/GRU validation stage is limited to 120 seconds. The complete checker is limited to 3,500 seconds, within the 3,600-second phase. The smaller saved-only mode leaves all seven independent model/evaluator execution checks NOT_RUN. Queue waiting and Docker image unpacking are platform operations, not generator inference measurements. Missing execution results are not numerical quality ratings.

## Interfaces

In `solution.py`, implement `load_gru(artifacts_dir)` and `load_system(system_id, variant, artifacts_dir, models_dir)`. Imports and loaders must not train or generate. Use absolute paths and evaluation mode. All generation runs offline.

`load_gru` returns a CPU PyTorch module: `forward(input_ids, hidden=None)` returns `(logits, hidden)`, with input shape `[batch,length]` and logits `[batch,length,vocab_size]`. Hidden-state layout, layer names, dimensions and layer count follow your own unidirectional GRU architecture. `artifacts/model.pt` is its ordinary tensor state_dict; `gru_config.json` records the architecture. Its submitted weights are at most 100 MiB.

`load_system` returns an object with `generate(prefix, seed, limits)`. It must handle `gru`, `tinystories`, `qwen`, `chosen` with `baseline`, and your selected system with `improved`. All five combinations execute independently. Return `continuation`, `raw_output`, `stop_reason`, `generated_native_tokens`, and `attempts` (raw candidate records); optional `status` defaults to `ok`. Statuses are `ok`, `timeout`, `context_overflow`, `memory_limit`, `error`. Successful stops are `eos`, `word_limit`, `token_limit`; other stop reasons equal status. Nonempty successful continuations must meet the word cap. Include all candidates in the time/token budget.

`limits` provides `max_words=80`, `max_new_tokens=256`, `timeout_seconds=30`. Same-worker repeat calls, including after adapter reload, must agree. Cross-platform exact sampled text need not match; saved-versus-worker differences are diagnostic. Do not silently discard an overlong baseline context. A modified system may use declared context management.

In `evaluator_solution.py`, implement `load_evaluator(profile, models_dir)`, returning `evaluate(opening, continuation, rubric)`. Return an object with `criteria`, `raw_response` (may be null), and a `metadata` object. Each of the four criteria has exactly `score` (0, 1, 2 or null), `explanation` and `evidence`; evidence items contain `source` (`opening` or `continuation`) and an exact nonempty `quote`. The checker executes this method, validates its output and verifies quotations. No agreement with a prescribed model rating is required. Returning null for every substantive criterion does not meet the evaluator requirement.

## Offline model assets

The runner writes `course_assets.json` inside `models_dir`. The supplied helper `assets.asset_path(models_dir, name)` returns the prepared file/directory for `tinystories`, `qwen`, `chosen`, `evaluator` (if declared), or `prometheus`. Do not assume a global home cache, download in a loader, or require credentials.

The course supplies the pinned TinyStories tensors exported without numerical changes as safetensors. It downloads the pinned Qwen safetensors and Prometheus GGUF during setup. Use `trust_remote_code=False` and safetensors for Transformers model loading. Old `.bin` weights must be exported to a supported format in your training environment before submission. Do not rely on unpickling a released legacy checkpoint on the worker.

For a pretrained chosen model, declare `repo_id`, immutable `revision`, `parameter_count`, and optional `download_files` patterns in `model_registry.json`. Default downloads include JSON/text/tokenizer files and safetensors. GGUF users select the particular GGUF filename in `download_files`. No Python modules are downloaded. For your own trained/adapted model, supply the `training` and `checkpoint` objects described below. Included checkpoint paths are SHA-256 verified; optional `checkpoint.directory` selects their common model directory. A remote checkpoint is one hashed ZIP in a public Hugging Face model/dataset repository at an immutable revision. It is extracted into `asset_path(models_dir, 'chosen')`. Keep your implementation code in the submission, separate from a remote data archive. If your improvement changes weights and needs separate assets, add `model_registry.improved` using the same schema and load `asset_path(models_dir, 'improved')` for that variant; otherwise reuse the original system's assets.

For a learned evaluator, add `assets` to `evaluation/evaluator_profile.json`, using the same pretrained or trained/checkpoint schema. A rule needs no assets. `{"origin":"teacher_baseline"}` reuses the supplied Prometheus file if your evaluator uses it, under the student evaluator's separate budget. Access learned assets with `asset_path(models_dir, 'evaluator')`.

A custom checkpoint/selection is at most **5 GiB** downloaded or expanded; chosen/improved/evaluator assets together are at most **6 GiB**, excluding a reference to the teacher's already supplied baseline. This disk limit is separate from the RSS limit. Archives must contain data/configuration, without executable files, symlinks or paths escaping the archive root. Supported checkpoint data includes safetensors, GGUF and your own tensor `.pt/.pth`, plus tokenizer/configuration files. Missing/private/unpinned or incompatible assets cannot be executed.

For local asset preparation, use the same helper as the checker:

```sh
python _course_check/prepare.py --submission . --data _course_check/data --cache MODEL_CACHE --models MODEL_CACHE --target MODEL_CACHE/preparation.json
```

Then pass `MODEL_CACHE` as `--models-dir` to your experiment and evaluator runners. Preparation uses public downloads; add `--offline` after caching everything.

## Live quality comparison

All five combinations receive two common short openings and a repeated first opening at seed 17, with a reload before the repeat. The additional opening varies names/objects between checking runs, without requiring a fixed output; all systems within a run receive identical inputs. The common live-quality sample is the first continuation from each working system/version; a failed generation has no quality score. Both evaluators also receive six controlled examples (three contrastive pairs). Your evaluator sees only the opening, continuation and common rubric, not the expected control label.

Prometheus scores each criterion separately with a pinned prompt, native scale **1–5**, a fixed acceptable illustration, 2,048-token context and at most 160 output tokens. The illustration is not an expected plot. For displaying disagreement only, scores 1–2 map to 0, 3 to 1, and 4–5 to 2. This mapping does not make the two scales calibrated or equate disagreement with an error. Invalid/missing scores stay missing; generation and evaluator failures stay separate. The three earlier-tested criteria are factual consistency, coherence and progression; language quality uses an additional published rubric and is not validated by the earlier three-criterion study.

The control summary reports selected, scored, decided, uncertain/unavailable and correct-on-declared-controls counts separately. Its instructor-authored labels describe these deliberately constructed probes; they are not independent human gold or a general accuracy estimate. Bonus claims require additional justified validation and instructor review. Prometheus is the course baseline, not ground truth.

## Records

`experiment_plan.json` contains `improvement.system_id`, one of `gru`, `tinystories`, `qwen`, `chosen`, and the actual settings used for all combinations. Seeds and request limits follow the assignment. In `model_registry.json`, `tinystories` and `qwen` identify the two specified repositories with immutable 40-character `revision` values, tokenizer identities, actual parameter counts and dependency versions.

The `chosen` entry has `origin` (`pretrained` or `trained`), a positive integer `parameter_count` of at most 2 billion, tokenizer identity/configuration and dependency versions:

- For `pretrained`, provide `repo_id` and an immutable 40-character `revision` for the released weights.
- For `trained` (including your adaptation of a pretrained model), provide a `training` object with `command`, submitted file paths `code`, `config` (a JSON object) and `log`, a nonempty list of training-data identities `data`, and `initialization` (`scratch` or `pretrained`). For pretrained initialization, add `training.base_model` with `repo_id` and immutable `revision`.
- For `trained`, also provide `checkpoint`: either `files`, a nonempty list of objects with submitted `path` and `sha256`, or `url` and `sha256` identifying a publicly downloadable large checkpoint archive. Include the tokenizer and model configuration among the supplied files/archive. Use SHA-256 values of 64 lowercase hexadecimal characters. Paths are relative to the submission root. Do not include credentials. The checker verifies included hashes and downloads remote checkpoint archives during preparation. Remote ZIP URLs must be public immutable huggingface.co resolve URLs (model or dataset repository), with a 40-character revision and SHA-256; see the runtime asset rules above.

All four systems and the modified variant use the same `generate` interface and execute independently on the worker. The fourth system's architecture is your choice, within the runtime contract. Existing registries with a released-model `repo_id` and `revision` but no `origin` are interpreted as `pretrained` for compatibility.

`results/requests.jsonl` has one object per `(prompt_id,system_id,variant,seed)` with `group,pair_id,status,continuation,raw_output,stop_reason,generated_native_tokens,latency_seconds,peak_rss_mib,attempts,error`. Five combinations × 28 prompts × three seeds give 420 records. Use null for unavailable measurements and retain failed requests. The common runner adds identities and records hardware measurements. The CPU memory limit refers to resident memory, not virtual address space.

`results/loading.csv`: `system_id,variant,load_seconds,warmup_seconds,peak_rss_mib,error`, one row per combination. One warm-up uses the first development opening and seed 11. Warm-up and loading are excluded from warm request latency. `results/reproduction.jsonl` contains one original request key per combination, repeated continuation/stopping reason and comparison flags; if none succeeds, record that failure. `results/development.jsonl` preserves trials, choices and outcomes; no minimum number of hyperparameter trials is prescribed.

`results/training.csv`: `step,target_tokens,train_nll,validation_nll,elapsed_seconds`. Unmeasured validation values are blank. `train.py` accepts `--config`, `--data-dir`, `--output-dir`. No optimizer, number of steps, validation frequency or checkpoint-selection rule is prescribed.

`results/gru_evaluation.json` contains `validation` and `test` objects with `nll`, `target_tokens`, and `checkpoint_sha256`. The supplied `evaluate_gru.py` computes summed cross-entropy divided by non-padding target tokens, including end-of-story, in independent windows of 96 targets; each within-story transition appears once. This common *measurement* window does not prescribe your training window. The grader replays a fixed small probe rather than the entire corpus and checks the submitted full-split identities.

## Metrics

Use the supplied `evaluate.py`. Twenty rows cover five combinations × `ordinary,names,context,all`. The existing word/resource fields are fixed in that script. Distinct-2 pools successful outputs' lowercase ASCII word bigrams. Repeated-bigram fraction is averaged per output. Seed uniqueness averages the fraction of distinct successful continuation strings per opening. Latency percentiles use nearest rank `sorted_times[ceil(p*n)-1]`, including available failure times. Missing means are blank, not zero.

Also report `mean_opening_trigram_copy` in `results/copy_metrics.csv`: mean fraction of each successful continuation's word trigrams found in its own opening, by system/version. This identifies copied fragments, not necessarily whole-story copying or plagiarism. Interpret length and the number of usable outputs alongside diversity.

Review and summary schemas are in `evaluation/rubric.md`. The shared scripts validate arithmetic and quotations; they do not establish semantic correctness or independent authorship.

## Commands

```sh
python train.py --config gru_config.json --data-dir data --output-dir artifacts
python evaluate_gru.py --submission-dir . --data-dir data --output results/gru_evaluation.json
python run_experiment.py --plan experiment_plan.json --prompts data/evaluation_prompts.jsonl --models-dir MODEL_CACHE --output-dir results
python evaluate.py --requests results/requests.jsonl --output results/metrics.csv
python copy_metrics.py --requests results/requests.jsonl --prompts data/evaluation_prompts.jsonl --output results/copy_metrics.csv
python prepare_review.py
# Read and fill results/human_review.jsonl yourself.
python run_evaluator.py --submission-dir . --models-dir MODEL_CACHE
python quality.py --human results/human_review.jsonl --automatic results/automatic_review.jsonl --output results/quality_summary.csv
python check_submission.py --submission-dir .
```

The runner derives the modified-system ID from your plan. Do not hardcode the instructor's example modification or training settings. Extra modules are allowed; include them in the ZIP. Put required paths at the ZIP root, not inside an enclosing project directory.
