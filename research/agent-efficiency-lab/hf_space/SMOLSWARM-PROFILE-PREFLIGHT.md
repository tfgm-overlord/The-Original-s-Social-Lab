# SmolSwarm-9B on ZeroGPU — bounded next step (2026-12-28)

Status: HOLD — documentation and feasibility assessment only. No new model inference, allocation, grant, or deployment. The current public CPU/accelerator preflight demo remains unchanged.

## Evidence

- The recorded accelerator preflight on 27 December returned a 48,512 MiB CUDA Blackwell MIG device, exact CPU matmul match and BF16 support. It explicitly performed no inference.
- [ZeroGPU documentation](https://huggingface.co/docs/hub/spaces-zerogpu) describes Gradio-only dynamic GPU allocation, default 48 GB / full 96 GB at double quota cost, free account five GPU minutes per 24-hour window, a default 60 s maximum decorated invocation, supported Python 3.10/3.12 and recent torch. Quota must be checked in the actual signed-in session. Public documentation is not proof of current remaining quota.
- [SmolSwarm-9B model card](https://huggingface.co/HuggingFaceSwarms/SmolSwarm-9B) describes Qwen3.5 architecture and recent Transformers v5. Pin the exact checkpoint `55ca9d12254c77e106da4db89efb69212258b451`; historical FP16 checkpoint 17.53 GiB. Nominal 48 GiB allocation is not runtime compatibility evidence; hybrid-kernel availability and model initialization on ZeroGPU are unverified.

## Safe smallest profile

Do not modify the working Space with import-time 17.53 GiB weights before a separate free eligible Space, runtime and licensed storage are verified. Preserve the current public CPU demo and microbenchmark. An isolated opt-in model profiler should use no untrusted remote code, no private prompt, no paid credits, no external side-effecting tools, and set deterministic version/revision/dtype/seed, context and output limits.

Start with one predeclared synthetic calibration problem and one short model warm-up, separate from evaluation. Verify genuine cuda placement and finite first-token outputs, then record model-load seconds, allocated/reserved/device memory, GPU identity, input and output tokens, time to first token, wall-clock, answer and oracle score (including malformed/truncated/incorrect). Measure cold startup, warm generation, and quota use separately. Failure stops further GPU calls, with a typed HOLD or FAIL receipt. No fallback backend counted as a pass.

The matched-budget comparison should use one resident shared model and predeclared sequential arms (one solo, four independent, four communicating), output caps totaling 2,048 per arm per protocol; all nine calls only after a warm-up measures sufficient time/quota for their maximum budgets. Do not silently shrink held-out budget to fit, claim parallelism or infer efficacy from one item. If available GPU time is insufficient, leave staged arm(s) incomplete and label calibration not general comparison. Do not re-run repeatedly to obtain a desired score.

## Blockers and next action

Current Space access and remaining free quota could not be independently reverified on 28 December. The last accelerator receipt proves compute access on 27 December only, not model fit or future quota. No inference adapter deployed, no model loaded, no grant submission. First reverify account eligibility/free quota and a separate build environment against official provider docs; then test an isolated adapter, leaving the working Space unmodified. Report measured model profile before requesting dedicated resources.
