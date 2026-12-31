# Proposed protocol: budget-aware agent collaboration (AE01)

**Status: preregistration draft; no new accelerator findings.** The earlier calibration is not part of the held-out study. Do not change rules after observing held-out results. Version any amendment and keep the original.

## Hypotheses and outcomes

H1: On sufficiently difficult tasks, communication may improve task-level correctness relative to independent sampling under the same maximum resource limits. H2: The gain can vanish or reverse on easy tasks or when context exchange dominates. H3: The same checkpoint may show different throughput and failure patterns across accelerators; no speed or quality advantage is assumed.

Primary metric: exact task-level success from an independent deterministic oracle. Secondary: output and input tokens, completion rate, warm and cold wall-clock latency (p50/p95 with sample count), peak allocated/reserved/device memory as separately available, observed accelerator time, and cost per successful task. Incorrect, malformed, truncated, timeout, OOM, and unsupported-backend results remain visible. No model-generated instruction is treated as executable code.

## Design

- Pin SmolSwarm-9B revision `55ca9d12254c77e106da4db89efb69212258b451` and record the exact base comparator revision before execution. Source: [model card](https://huggingface.co/HuggingFaceSwarms/SmolSwarm-9B); [upstream collaboration framework](https://github.com/huggingface/smol-swarm). Use the identical prompt template, seed policy, sampling settings and precision across comparable arms. Distinguish a change of precision or inference engine as a separate factor.
- Stage 0: verify scorer against synthetic correct, incorrect, truncated, ambiguous and tampered receipts on CPU. No model is used. Stage 1: calibrate on 20 new tasks, exclude them from held-out results. Stage 2: 200 predeclared synthetic evaluation tasks held out from calibration (public fixtures; no claim of model-training contamination detection), three trial seed IDs, two model configurations if supported; report by task type and difficulty. The frozen generator provides 50 each across divisibility, fictional state transitions, code tracing and graph path costs, with independent deterministic integer answers. The first study is intentionally narrow. Any tool-selection/structured-output extension requires its own oracle and preregistered schema before adding it.
- Compare one agent, four independent samples, and four communicating members, with **one final task outcome per arm**. For a fair comparison use the same predeclared aggregation for the two team arms: strict majority among valid integer votes of all four allocated members, with ties or fewer than three agreeing votes failing. For the solo arm score the sole response. Report individual-member outcomes separately from task success. Any other aggregator or actual asynchronous post/read/wait board must be labeled a separate experimental arm, not silently substituted for sequential sharing.
- Each arm gets total maximum output allowance 2,048 tokens (solo 2,048; team 4×512), identical task time ceiling, no side-effecting tools. Record actual output and input tokens including message-board context, prompt overhead and retries. No hidden retries, response repair, budget carryover or cherry-picking. Record wall time rather than sum of concurrent worker times; if workers are sequential, say so. Shared one-model inference; do not assume concurrent copies fit.
- Store task IDs, expected results computed outside the model, fixture and model revisions, seed, arm, member index, allowed/used tokens, raw completed or truncated response, termination reason, timestamps, latency, backend device proof, and hashes; recompute score rather than trusting a claimed pass. Use synthetic prompts, sandbox any later code execution separately, and exclude private data. Distinguish a fixture replay from inference. Record any hardware/driver/runtime, selected kernel path and offload behavior.

## Accelerator gates

Use genuine device placement and a small known-output smoke test before running held-out tasks. Preserve failures and report unsupported kernels. On Google TPU use a documented backend-supported model for environment diagnostic only, then validate the exact pinned checkpoint separately; never substitute another model in the cross-device benchmark. Record cold compilation and warm execution separately. Prefer one accelerator where it fits; if sharding is used, report devices and communication overhead. Do not declare a GPU or TPU pass unless execution is verified on that device.

## Milestones and resource discipline

1. CPU fixtures and public instructions, versioned benchmark manifest; no accelerator required.
2. Accelerator calibration (known-output and held-out separation, token/memory/cost profile); stop on unsupported backend or inability to obtain a faithful measurement.
3. Bounded held-out comparison; estimate GPU hours from measured calibration and cap by available compute, report partial results honestly if quotas expire.
4. Reproduce one subset on another accelerator where supported, publish sanitized receipts, aggregation, limitations and documentation. Compare with the earlier one-question calibration only descriptively.

Proposed six-week plan after resources become available, not a promised delivery date. Initial planning ceiling for two models × 200 tasks × three seeds × three arms × 2,048 output tokens = 7,372,800 output tokens. This is a maximum, not a prediction of actual usage. At assumed 10 output tokens/s plus 25% prefill/setup headroom, main-run planning need is 256 accelerator hours; replace this assumption with measured calibration before allocating the full run. Stop when agreed caps are reached. No billing or publication of private artifacts is implied.
