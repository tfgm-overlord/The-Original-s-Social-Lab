# Independent regression: stale metrics receipts (30 December 2026)

**Credit:** [MLCommons Endpoints issue #607](https://github.com/mlcommons/endpoints/issues/607) was discovered and reported by **kimseunghyun-kr** on 24 December 2026, including the stale-file cleanup approach. TOSL independently validated the reported failure at the actual reporting boundary, designed additional regression checks, and assessed the suggested repair. We do not claim discovery or ownership of the upstream code or idea. Upstream is Apache-2.0; this document is research evidence, not a new license grant or certification.

## Reproducible evidence

- Source: [MLCommons Endpoints revision 719746338d2e05b56ebe784dd601458190cba2d8](https://github.com/mlcommons/endpoints/commit/719746338d2e05b56ebe784dd601458190cba2d8); verified current main at experiment time; issue open. CPU-only Linux x86_64, Python 3.12.16, locked msgspec 0.20.0 and pyzmq 27.1.0. No model inference.
- The real CLI echo baseline was attempted using the local test tokenizer; IPC socket binding was denied before completion. Full end-to-end reproduction and exit-code behavior remain **HOLD**. No security controls changed.
- Independently exercised actual upstream `MetricsPipeline.start` up to the IPC boundary, real disk loading, snapshot conversion and report building. Simulated only IPC/service lifecycle and synthetic metric snapshots. No external service invocation.
- Six boundary cases: untouched source **4 passed / 2 failed**: an old complete 50-sample snapshot falsely overrides current partial 7 samples; without a live snapshot it falsely reports success. Candidate based on reporter's proposed cleanup: **6 passed**. Reverse patch: same **4 pass / 2 fail**. No performance claim follows.
- Adapted three cases into the upstream pytest test module `tests/unit/commands/test_benchmark_final_snapshot.py`. On unmodified production code: **48 passed / 2 failed**. With local candidate: **50 passed**, including existing tests. Ruff check and format check on both modified files passed. Pytest timings are test execution only, not inference latency. Full upstream suite, CI, actual service termination, concurrency, and submission/acceptance not verified.
- The candidate is limited to sequential directory reuse. For overlapping runs the safer independent design is unique run-scoped receipts with checked run identity, fresh completion and atomic writes; this is a proposed TOSL standard, not an upstream claim.

## Implication for LABS
A run must never inherit the appearance of success from an earlier run. Every benchmark result needs independent verification bound to the exact run identity, artifact, runner and terminal evidence. A missing or stale receipt is HOLD/FAIL, not a measured successful inference. Report prior-art attribution and failure controls alongside hardware compatibility and efficiency measurements. The fixture is explicitly separate from real CPU/GPU/hybrid inference data.

No public benchmark performance claim, live system changes, compute grant, upstream acceptance or payment. Upstream contribution draft pending review/authorization. See [LABS v0.1 benchmark standard](LOCAL-AI-BENCHMARK-STANDARD-v0.1.md).
