# Offline regression-check candidate for Legion #288

**Status: synthetic CPU demonstration, not a Legion run or a reference baseline.** The upstream request [huggingface/legion#288](https://github.com/huggingface/legion/issues/288) asks for 10–20 task instances per run on mini-swarm and s3-aggregation in serial, parallel@2, and team@2, around five measured main-commit references, per-metric mean/sample standard deviation and z-scores, exact equality at zero spread, completion/error/session hard gates, per-agent and per-run message/tool counts, and an on-request check, not CI. This candidate addresses the local metrics-adaptation and comparison boundary. It does **not** implement the official upstream suite, modify Legion results/export, publish Hub data, or establish a performance baseline.

## Reproduce without an accelerator

Run from this directory in the public TOSL checkout, with Python 3.12+:

```bash
python -B -m unittest -v test_regression_check.py
python -B build_fixture.py ./legion-288-synthetic-run --verify
```

Use a new/empty directory for the second command. It creates local explicitly synthetic export-shaped fixtures for three modes, including five reference-shaped rows and two candidates per mode across 12 existing TOSL calibration tasks (three per task family). It imports the existing TOSL scorer to check synthetic `FINAL:` answers. The included public manifest and scorer are the actual sources pinned at [TOSL commit ac811a7](https://github.com/tfgm-overlord/The-Original-s-Social-Lab/tree/ac811a7cfafefcc55ab49cdf536214c9d1561dbc); no raw inference result, fabricated main measurement or protected upstream task is copied. All generated token counts, times, message counts and reference rows are arbitrary synthetic inputs. The sentinel all-zero commit is explicitly not a main commit. `--allow-synthetic` is required for checking them. Do not use those values as performance evidence, training data, or actual grant compute measurements. In particular, the Apache-2.0 license scope applies only to the specified original scripts, not the public task manifest, generated datasets, or synthetic fixture values; upstream material has separate terms.

Actual local verification: 11 unittest cases passed (CPython 3.12.16); 21 adapter CLI invocations and six comparison CLI invocations all reached expected exit codes. Normal candidates returned 0 for each mode; intentionally regressed candidates returned 1. No Legion package, Harbor task, model, cloud account, credits, or network inference was used.

## Real local export adapter boundary

`regression_check.py adapt EXPORT --config CONFIG.json --commit MAIN_SHA --run-id ID` reads an already-settled and sanitized, single-arm local export, then prints a normalized JSON receipt. The config schema is shown in synthetic mode folders. Measured rows require full model/dataset revision hashes, provider and exact task IDs, replay rates, and claimed run commit. The caller must independently verify these claims against the upstream run; the adapter does not attest to device or model execution.

The parser is based on the documented export shape and source pinned at Legion commit [0a195b7](https://github.com/huggingface/legion/tree/0a195b7c72e176e56b66aad9544192f91da046db):

- [export.md](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/docs/export.md): root `index.jsonl`, per-job Harbor `result.json` and `latency.json`, per-trial events under `artifacts/legion/`, board history.
- [export.py](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/src/legion/export.py): run-level usage and latency repeated across Trial rows; do not double-count them.
- [evidence.py](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/src/legion/evidence.py): equal task weighting, accuracy threshold 1, reward/accuracy semantics.
- [health.py](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/src/legion/controller/health.py): tool calls via `turn_ended`; [token_accounting.py](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/src/legion/token_accounting.py) documents event wrapper and ID dedup conventions.
- [latency.py](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/src/legion/latency.py): board messages use stable message IDs and sender external IDs; latency is derived at fixed rates, not wall-clock runtime.

Only complete selected jobs, one task/job, exactly one Trial per expected agent, non-race/no-selector, are supported. Tool calls count unique completed-turn events and messages count unique known-agent posts; explicit human-user messages are excluded. Missing/unattributable board, interrupted turns or missing counters do not become measured zeros. Counts are separately reported per task/agent, and their sums per suite run. Reward/accuracy, derived latency and output/total token usage are per-task means. Accuracy is mean verifier pass fraction within each complete cohort, not Vote@k, Pass@k or selector accuracy. A complete board file (possibly empty) is required; absent board evidence or old/unsupported event shapes will be rejected. A real no-board configuration needs an upstream convention to record a verified zero. Only local, frozen, sanitized export trees are intended. The adapter does not implement concurrent-writer-resistant filesystem isolation, retry/selection semantics or the upstream live runner. Upstream harness parity, completeness of raw events and field-level exports must still be validated against actual settled outputs. The upstream Legion/Harbor runner was **not exercised**.

## Reference comparison

`regression_check.py check REFERENCES.jsonl CANDIDATE.json --threshold 2` validates a minimum of five independent reference run IDs with identical suite/configuration/provenance and one pinned reference commit. It recomputes means and sample standard deviations from rows, reports numeric z-scores for nonzero spread, flags absolute z > threshold, and flags exact mismatches at zero spread. Missing candidate metrics or failed hard gates flag the report; malformed, incomplete or mixed reference inputs are rejected. Exit 0 means within threshold, 1 means flagged (investigate, not proof of statistical significance), 2 means invalid/incomplete input. It does not refresh references, call a provider, execute tools, change a repo, upload results, or run automatically in CI.

Next steps with maintainers: agree on canonical counters and no-board semantics; upstream the adapter/checker (or use native exporter fields once available); establish authorized measured mini-swarm/s3-aggregation task subsets and five authentic main runs per config; test live Legion results/export and publish only reviewed, sanitized Hub reference rows. No costs, grants, partner involvement, or results are assumed.

