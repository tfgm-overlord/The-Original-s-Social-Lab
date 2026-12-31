# LABS owned runtime lifecycle pilot — 31 December 2026

**Evidence classification: actual controlled CPU subprocesses with scripted output; no model inference.** This increment follows the [controller fixture pilot](LOCAL-AI-CONTROLLER-PILOT-2026-12-30.md) and [LABS draft standard](LOCAL-AI-BENCHMARK-STANDARD-v0.1.md). The original 38 fixture tests were preserved unchanged. 21 additional lifecycle tests passed: **59/59** methods in 4.658 s on a Linux Python standard-library implementation. Test duration is not model latency.

The controller binds a reviewed, installed interpreter and the exact fixed synthetic program to SHA-256 pins. It samples live available host RAM and disk before launch and rechecks at dispatch, then monitors remaining headroom and sampled owned-process RSS separately. Available RAM already accounts for allocations; it does not subtract the original whole allocation a second time or assume RSS can be added back. The test child has bounded address space, CPU time and output file. No caller-supplied commands, shell or model path are executable in this prototype.

## Actual process receipt results

Seven real, separately launched controlled CPU child processes were recorded. Every one had parent-observed process exit and a durable terminal receipt.

| Case | Observed outcome |
|---|---|
| Valid scripted arithmetic output | 23, exit code 0 |
| Timeout | OS termination and exit verified |
| Timeout with ignored termination | OS kill and exit verified |
| Invalid output | Rejected |
| Nonzero exit | Rejected |
| Output exceeding bound | Rejected |
| Injected synthetic headroom drop | Actual child terminated and exit verified |

The last row deliberately injects a synthetic resource sample, not actual physical memory pressure. The valid stub's peak **sampled** RSS was 15 MiB, not a private/physical memory peak or model requirement. The SQLite ledger reserves a fresh run ID and input digest before dispatch, permits one conditional terminal write, rejects replay, and blocks new attempts while an unresolved pending record remains.

## Boundaries and remaining research

CPU model inference HOLD; GPU and hybrid model inference HOLD. No authorized pinned local model/runtime was available for actual inference. GPU telemetry was not collected. Nested and effective container memory limits were not established; only the host view and the owned child's sample were used. An actual model adapter must verify effective limits and per-device placement before execution. File hash checks are not operating-system immutability; the subprocess proof is not a sandbox, arbitrary process-tree containment, complete crash recovery, or security certification. No model downloads, new dependencies, remote inference, paid resources, security bypass, or production changes.

This increment validates lifecycle mechanics, not inference performance, actual tokenizer usage, accuracy, physical GPU compatibility or cost savings. The next step is a separately approved, pinned llama.cpp CPU model/runtime with measured headroom and independently graded fixed tasks; then run matched GPU/hybrid trials only when equivalent placement/accounting evidence is available. The earlier upstream work remains attributed in the [source synthesis](LOCAL-AI-SOURCE-SYNTHESIS-2026-12-30.md). No new license release, private code, individual machine identity, or private source identifiers are included.
