# TOSL Local AI Benchmark Standard (LABS) v0.1

**Status: public draft standard for review; not an implemented certification or a new measured result.** Existing experiments and AE01 remain unchanged. The goal is a hardware-aware, local-first AI agent that discovers compatible models, executes them in a safe resource envelope, evaluates useful output, and chooses the least expensive verified configuration for the task.

## 1. Claim we want to support

> Model revision X, quantization Q, runtime R, context C and execution path P performs well on hardware class H for workload W under the declared quality, latency, memory and token limits.

"Performs well" never means universally best. It means the measured configuration meets that specific workload's predeclared requirements. An estimated fit is not a measured fit. An incomplete or unverified run is not a poor model score; it is a separate evidence status.

## 2. Scope and research umbrella

Trustworthy, resource-efficient local and agentic AI: model discovery, hardware fit, CPU inference, GPU inference, measured CPU/GPU hybrid inference, workload verification, and token-efficient selection. Larger remote accelerator profiles are separate external-machine results; no remote execution is represented as local. TPU is an optional future extension, not required for CPU/GPU conformance.

A single deterministic control plane chooses rather than runs every model; inference adapters do the actual computation. The architecture is additive and provider-neutral. Existing tools and benchmarks are collaborators and references, not rebranded implementations.

## 3. Privacy-preserving machine class

Record only what a researcher needs to reproduce the conditions:

- CPU architecture and public processor model/family, physical and logical core counts used, ISA support where relevant, total and initial available RAM in MiB.
- GPU public accelerator model/family, each device's total and initial available VRAM, number of devices, backend, compute capability when applicable, memory placement/sharding. CPU-only is a first-class lane. Shared/unified memory must not be double-counted.
- OS family/version, runtime build/revision, driver version, accelerator API version, power/thermal state and configured limits when available; free storage at admission and measured working-set peaks.
- Use a public hardware-class label such as CPU-8C-16GB or GPU-T4x2-16GB-each (illustrative names; record exact reported capacities separately). Class labels can be reused by unrelated machines. Never use hostname, MAC address, serial number, machine GUID, IP, username, absolute local path, credentials or a fingerprint derived from those values. Never expose private repository names or business/customer data. Only public upstream model/source references and cleared synthetic evidence.

A GPU-present system may be CPU-only for a given run; verify actual placement. A pair of GPUs' VRAM is not a single pool unless a measured supported placement plan shows it. Unknown telemetry remains unknown, not zero.

## 4. Pipeline and agent folders (proposed, no resident model required)
- `agents/catalog/`: discover public model metadata (revision, files and sizes, architecture, modality, declared license, quantization, supported engines). Exact artifacts pinned and verified before loading. Popularity may prioritize a shortlist, never evidence of fit or task value.
- `agents/hardware/`: read actual free RAM, GPU-by-GPU VRAM, CPU cores/features, disk and runtime availability. Distinguish total capacity and current safe operating headroom.
- `agents/admission/`: fail-closed gates for license/access, verified artifacts, runtime compatibility, resource reserve, unknown custom code, context/KV cache and temporary allocation. Estimate and document weights + KV/context + runtime overhead + reserve; unsupported or unknown configurations hold. No security modifications. No model launch merely because the catalog says it fits.
- `agents/inference/`: adapters for CPU llama.cpp (or approved supported runtime), exact GPU backend, and optional verified partial offload. Preserve engine and model identity; bounded time and token ceilings, fresh workspace and stop/cancellation, no background resident heavyweight worker required.
- `agents/evaluation/`: predetermined tasks, independent deterministic oracle or documented judge (never a model judging its own claim), capture actual accepted outcome and all failed/aborted attempts.
- `agents/efficiency/`: compare only valid measurements for the same workload and requirements. Score correctness first; then useful output per actual token, latency, memory and optionally energy. Select Pareto-efficient configurations, not just largest or fastest model. A smaller model/shorter budget wins only if quality requirements hold.
- `agents/receipts/`: append-only records, run/task/model/configuration identities, trace completeness and hashes. Stale or partial records never report success.
- `agents/controller/`: schedule one bounded job at a time, enforce reserve and no hidden retries; review unknown licenses, new trust, spending or permission changes. Local-only by default; a separately authorized remote route cannot silently process private context.

These folders are a proposed decomposition, not deployed agents or a replacement for the already published role registry.

## 5. Fair CPU/GPU measurement

For every admitted model select an explicit path:
- **CPU:** real model inference on CPU, no hidden GPU computation. Record threads, ISA and context settings.
- **GPU:** verify runtime/backend and actual placement on named public hardware class; record per-device allocation and offload. Distinguish full GPU from hybrid.
- **Hybrid:** independently record GPU offload layers, CPU work and RAM/VRAM. Do not label as full GPU.
- **Fixture replay or metadata check:** may run on CPU, but is not model inference.

Use the same model artifact (digest), quantization, task subset, prompt template, effective context, output budget, repeat policy and quality verifier when comparing hardware. If a backend needs different artifact/precision, record a separate configuration; no causal "GPU versus CPU" inference from confounded comparisons. Establish a known-output smoke check; then freeze calibration and held-out cases. Randomize or alternate run order, log cold-load versus warm inference separately and record repeat count, variation and missing metrics. Use runtime-reported actual token counts where available, not max_tokens or estimated character count. Retain unknown or unsupported cases.

Suggested MVP workload families: arithmetic/state transitions/code tracing/path computation using the existing original deterministic task manifests; structured extraction and sandboxed coding verification only when separate oracles and reproducible cases are defined. First use a small predeclared calibration subset and then held-out tasks; avoid overclaiming broad usefulness. No raw customer/employee data, private code or copyrighted dataset redistribution. Record sources and licenses for any added tasks.

## 6. Measurement fields (minimum)
| Category | Required fields |
|---|---|
| Identity | schema version, run ID (random per run), workload version/hash, model public ID/revision/artifact hash, quantization, runtime revision/backend, machine class, actual lane |
| Requirements | quality threshold, total allowed input/output or combined token ceilings, context maximum, maximum wall time, RAM/VRAM reserve, optional throughput/latency requirements |
| Preflight | supported flag, initial available RAM/VRAM per device, estimated required memory with explicit assumptions, decision and reason |
| Inference | actual input/output tokens; reasoning tokens if exposed and accounting semantics; retries (including failed attempts); first-token time, end-to-end duration, prompt processing and decode rates separately, termination reason, actual device |
| Resources | peak process RAM working set and private/committed memory if available (separate), peak device allocation/reservation/observed usage per GPU (separate), accelerator seconds and memory headroom; energy source and scope if measured |
| Outcome | task-level correctness, independent oracle ID/hash, valid attempt count, completed/aborted/skipped counts, receipt completeness, evidence status |

Count prompt/context/communication overhead and all attempts. Do not double count reasoning tokens if included in output usage. For a completed task, report total tokens and wall time across the whole workflow separately from raw token throughput. Report total cost of all attempts divided by verified successes; if zero successes, rate is undefined, not zero. Label actual cash, estimated equivalent API price, and quota burn separately. Power-counter measurements are component-level diagnostics unless independently valid whole-system measurements exist; missing energy cannot be treated as zero. No certified MLPerf or external endorsement claim.

## 7. Decision standard

An operator or task profile supplies minimum quality, resource reserves and time/token ceilings **before** running. For each admitted comparable configuration:
1. Confirm workload and receipt validity. Invalid/missing evidence yields `HOLD_EVIDENCE`.
2. Check verified quality threshold; fail as `BELOW_QUALITY` if measured below it. Keep a separate `UNSUPPORTED`, `RESOURCE_HOLD`, `TRUNCATED`, `TIMEOUT`, `UNVERIFIED` or `INCOMPLETE` as appropriate.
3. Confirm headroom and configured time/token limits. Prefer the configuration achieving verified quality within the lowest actual total tokens and end-to-end time; report tradeoffs via a Pareto frontier and a transparent preference (e.g., latency-sensitive vs RAM-limited) rather than forcing one arbitrary score.
4. Emit `PASS_FOR_PROFILE` only if all required measured criteria hold. Report observed variability and sample size, no universal ranking. If CPU and GPU have not both been evaluated, state coverage; absence is not a comparison.

For token minimization, compare a fixed budget baseline with a small configurable first attempt, concise structured responses when appropriate, and bounded escalation based on a failed independent verifier or objective task requirement. Escalation and all retries consume the same overall budget. Do not truncate required reasoning or reduce output quality just to claim fewer tokens. Do not reuse held-out answers to tune policies.

## 8. Existing evidence and gaps

Only previously public calibration and fixture data are referenced here; no new model measurements are claimed.

| Hardware class / path | Model / configuration | Evidence |
|---|---|---|
| 2 × Tesla T4, GPU sharded FP16 | SmolSwarm-9B pinned revision 55ca9d12254c77e106da4db89efb69212258b451 | B02 incorrect smoke; B03 all truncated at 256-token arm cap; B04 one calibration item correct across arms. Solo 280 output tokens/22.72 s, independent 1,077/86.77 s, sequential communication 1,368/112.65 s. These aggregated console records are not a full standardized run, and the single task cannot establish general quality. [Public evidence](../../experiments/smolswarm-kaggle-gpu-2026-12-27/results.json) |
| CPU | Synthetic receipt scorer/fixtures, no model | 220 original synthetic tasks (20 calibration/200 evaluation); executable scorer checks. Not actual CPU model inference; no CPU speed or quality claimed. [Fixture protocol](PROTOCOL.md) |
| CPU vs GPU, same model/precision/workload | pending | No controlled comparative result yet. |
| Other GPU or TPU | pending | Not verified in this standard. |

## 9. MVP validation gates

A: privacy-safe hardware probes, deterministic selection fixtures with CPU/GPU/hybrid/unknown/low-memory cases; fixture results clearly marked.
B: genuine local CPU model smoke and real GPU smoke using approved small open-weight checkpoint and equivalent conditions when feasible. If a lane is unavailable, record the hold, no substitution.
C: bounded held-out benchmark with actual token, latency, quality and memory results for each lane; validate repeatability and memory reserve. Report failure-aware receipt completeness.
D: compare fixed-budget versus adaptive single-agent using same held-out cases; only claim savings if quality and coverage are maintained. Multi-agent comparison remains an optional separate AE01 experiment.
E: controller/registry reports top valid configurations by user need, with uncertainty and reproducibility. Fail closed on changed hardware/runtime/weights until reverified. No default model is chosen solely by popularity or parameter count.

This draft introduces no new license grant, bundled upstream files, model download, executable change, or third-party affiliation. Scope remains governed by [DISCLOSURE.md](../../DISCLOSURE.md).
