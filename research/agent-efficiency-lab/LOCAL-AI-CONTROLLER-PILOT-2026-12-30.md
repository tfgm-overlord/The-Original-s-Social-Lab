# LABS controller lifecycle pilot — 30 December 2026

**Evidence class: synthetic fixture; no model inference or hardware performance result.**

This is the next implementation check following the [LABS standard](LOCAL-AI-BENCHMARK-STANDARD-v0.1.md#10-roll-nodd-design-verification--30-december-2026) and [independent report-integrity regression](ENDPOINTS-607-INDEPENDENT-REGRESSION-2026-12-30.md). Existing research systems remain credited in the [source synthesis](LOCAL-AI-SOURCE-SYNTHESIS-2026-12-30.md). No external endorsement, certified score, or new license grant is asserted.

## What was executed

A standalone Python 3.12.16 standard-library reference implements separate catalog, hardware, admission, simulated inference, independent evaluation, efficiency, receipts and controller stages. On Linux, an isolated suite drove the real fixture CLI and separately checked its arithmetic oracle and receipt identity. **38/38 test methods passed** (including parameterized subcases; source integrity rechecked). These are test methods, not 38 model calls.

| Scenario | Synthetic gate |
|---|---|
| CPU with no GPU; GPU; hybrid with per-device allocation | Positive controls passed |
| Unknown/stale/out-of-range telemetry, unknown or unauthorized model, insufficient RAM/disk, aggregate VRAM illusion, zero/negative reserve | Held as expected |
| Changed headroom at dispatch, missing device, replayed sample during monitoring, unconfirmed stop | Held or simulated stop as expected |
| Fresh controller-issued run identity, altered input, duplicate receipt, incomplete stages or fixture relabeled as inference | Accepted only the valid fixture case |
| Invalid/duplicate JSON, excess input, unexpected metadata/instructions | Held as expected |
| Shared/unified memory | Deliberately unsupported/held |

The fixture makes no network, model or process-launch requests; it is not a real dispatch monitor, and stop acknowledgment is synthetic. Resource needs are supplied by the synthetic request, not measured. Freshness is simulated, not live sampling. The reference does not establish authenticity of external receipts or persistent replay protection.

## Adaptive-budget accounting demonstration

Four frozen synthetic arithmetic cases, same task coverage and deterministic independent oracle. The response text and token values are scripted, not tokenizer/model measurements. Adaptive includes the unsuccessful first attempt and subsequent retry on the fourth case; both paths are subject to the same illustrative 116-token per-case cap. Reasoning included in output is not counted twice.

| Strategy | Verified fixtures | All-attempt scripted token count | Scripted count per success |
|---|---:|---:|---:|
| Fixed | 4/4 | 336 | 84 |
| Bounded adaptive | 4/4 | 212 | 53 |

The arithmetic difference is 36.9%, **not** an empirical token saving. Actual tokens, latency and model quality remain unmeasured. No held-out real model comparison was performed.

## Lane status

- CPU: fixture controls PASS; actual inference HOLD.
- GPU: fixture controls PASS; actual inference HOLD.
- Hybrid: fixture controls PASS; actual inference HOLD.

No eligible pinned model/runtime and accelerator access were verified for a genuine run; no additional weights or dependencies were downloaded. No hardware identifiers, private source, private repository references, workloads or machine paths are published. No cost, deployment, or production change.

Next step: approved pinned local runtime/model adapter; live headroom and actual placement validation; independently observed cancellation and durable receipt identity; matched real CPU/GPU workload trials, then quality-constrained comparison of actual all-attempt usage. Keep held cases visible. The public standard is a proposed methodology and this is a bounded controller proof, not a benchmark establishing that a model performs well on any machine.
