# TOSL Agent Efficiency Lab

**Research programme — proposed, with a measured exploratory baseline.** This is an independent public research effort to establish when open-weight agent collaboration justifies its compute cost, especially for learners and developers without workstation-class hardware.

## The problem

A team of agents may explore more approaches, but it can also repeat the same reasoning, transfer excessive context, and consume more compute without improving the result. A model loading successfully is not evidence of an agent succeeding. Our research asks when to choose one agent, several independent attempts, or genuinely communicating specialists, and how to preserve verifiable task state across these choices.

## Work already done

[SmolSwarm pilot, 27 December 2026](../../experiments/smolswarm-kaggle-gpu-2026-12-27/README.md): actual dual Tesla T4 inference of pinned SmolSwarm-9B. One arithmetic smoke test was wrong (31 versus 23); the initial collaboration calibration truncated all nine responses; increasing the budget yielded correct explicit answers on one calibration item. Solo consumed 280 generated tokens in 22.72 s; four independent calls 1,077 in 86.77 s; four sequential communicating calls 1,368 in 112.65 s. The communicating arm used 4.89 times the output tokens and 4.96 times the sequential elapsed time of solo for the same correct result. This is one calibration item, not a general efficacy claim, and the sequential text-sharing implementation is not an asynchronous swarm. No TPU run was completed.

[State-integrity experiment](../../experiments/001-agent-state-integrity/README.md) and [agent one-shot experiment](../../experiments/003-agent-one-shot/README.md) are earlier public research tracks. They provide context for evaluating evidence and task state, not proof that any particular agent architecture is correct.

## Research tracks

| Track | Question | Planned artifact | State |
|---|---|---|---|
| A: Agent efficiency | When does collaboration improve task-level success per compute budget? | Matched-budget evaluation, open fixtures, sanitized per-run receipts, negative results and reproducibility guide | GPU calibration observed; broader evaluation pending |
| B: Accelerator portability | How do architecture, precision, compilation and memory change the quality/latency tradeoff? | Same-checkpoint GPU/TPU compatibility proof and benchmark report | T4 baseline observed; other accelerators pending |
| C: Artifact workflow | Can an agent-directed creative pipeline reject invalid outputs rather than claiming completion? | Original synthetic video prompts, bounded job receipts, artifact validator, visual rubric | Separate video/audio feasibility tests; no end-to-end claim |

The public [protocol](PROTOCOL.md) and [creative-media protocol](MEDIA.md) define proposed experiments. No future hardware allocation, grant, performance outcome, or partner endorsement is implied.

## Reproduce and contribute

The CPU scoring fixture checks run without model weights, accelerator access, external credentials, or a private checkout. From this directory:

```bash
python -B -m unittest -v test_score_receipts.py test_build_manifest.py
python -B score_receipts.py fixtures/synthetic-manifest.json fixtures/synthetic-receipts.json
python -B build_manifest.py /tmp/tosl-generated-manifests
```

The included fixture is synthetic, not LLM output. The test suite checks 13 cases (locally executed on CPython 3.12): strict final parsing, truncation, malformed/edited receipts, equal caps, identical majority aggregation for both team arms, deterministic disjoint calibration/evaluation splits, and independent oracle checks for graph and divisibility problems. Its sample aggregation yields solo 1/1, independent 1/1, and sequential communicating 0/1 (2–2 tie). `manifests/` contains the 20 calibration and 200 evaluation tasks; regenerate with the command above. These 220 prompts are not model results. The scorer validates claims and completeness, not the authenticity of an inference receipt or actual device execution; those checks remain part of the accelerator harness. Full inference requires the upstream models and suitable hardware. Published evidence preserves unsuccessful runs and separates observed measurements from plans. For the existing GPU notebook, follow the pilot's reproduction instructions. Please report reproducibility gaps and counterexamples as issues rather than treating a favorable example as proof.

Keep all outputs within [DISCLOSURE.md](../../DISCLOSURE.md). Only original/publicly cleared synthetic tasks and data; no private business records, personal information, credentials, or internal implementations. Upstream model and code licensing remains separate; no third-party weights are redistributed. The newly authored research scripts and CI configuration are Apache-2.0 licensed as specified in [LICENSE-SCOPE.md](../../LICENSE-SCOPE.md). This is not a license for the entire repository, model weights or unrelated material.

## Interactive CPU demonstrator

Run the [local MVP](DEMO.md) to inspect the historical GPU calibration, score built-in synthetic receipts, browse the 220 synthetic tasks, and review the inactive role registry. No inference or external calls are made. Seven additional regression tests cover the live loopback server and evidence labeling.

## Local AI model selection (30 December 2026)

The programme now also investigates a one-stop local AI discovery, admission, profiling and adaptive execution workflow, treating CPU and GPU as first-class lanes and explicitly labeling hybrid execution. [LABS v0.1 benchmark standard](LOCAL-AI-BENCHMARK-STANDARD-v0.1.md) defines privacy-preserving machine classes, independent correctness checks, all-attempt token accounting and evidence-qualified recommendations. [Source synthesis](LOCAL-AI-SOURCE-SYNTHESIS-2026-12-30.md) records prior art and current upstream contribution opportunities. This is a draft research direction, not a live inference controller or a comparative CPU/GPU result. Existing AE01 protocols and findings are preserved.
