# SmolSwarm-9B: dual-GPU inference and collaboration calibration

**Status:** Public exploratory pilot. Actual GPU execution verified in the retained notebook logs. Calibration outcome only; no general collaboration-efficacy claim. 27 December 2026.

## Research question

When a model is run on shared accelerator hardware, what happens when we distribute a bounded output-token allowance across a solo agent, independent agents and sequentially communicating agents? Does a completed answer justify the additional compute? We also test whether the initial token cap is sufficient to observe the behavior at all.

## Prior art and distinction

The [SmolSwarm-9B model card](https://huggingface.co/HuggingFaceSwarms/SmolSwarm-9B) and [research implementation](https://github.com/huggingface/smol-swarm) describe tool-enabled, asynchronous collaboration and token-matched comparisons. This pilot loads one model and uses repeated generation calls with no tools or sandboxed agent execution. A later call receives earlier text in the collaboration arm; there is no reciprocal message-board interaction or concurrency. This is **not a replication of the authors' swarm benchmark**.

## Observation and setup

- Kaggle GPU T4 ×2, each 14.56 GiB reported by PyTorch; CUDA available, native BF16 unsupported.
- Python 3.13.16; PyTorch 2.11.0+cu130; Transformers 5.20.2; Accelerate 1.15.0. No vLLM.
- Original model checkpoint, 17.527 GiB, pinned to revision `55ca9d12254c77e106da4db89efb69212258b451`. FP16 with balanced device placement and 12 GiB cap per GPU. Both model parameter devices measured CUDA; no CPU/disk parameter offload accepted. Some optional optimized kernels absent, so PyTorch reference implementations were used.
- Load time 159.38 s (includes first download/load). B02 peak GPU allocations: 9.243/8.392 GiB. End-to-end generation timing includes prompt processing and device synchronization; it is not isolated decode throughput.
- No TPU inference was performed.

## Outcome and state change

| Run | Test | Outcome |
|---|---|---|
| B02 | 12 + 18 − 7, greedy, 64-token cap | Actual GPU generation; model returned 31, expected 23. Correctness FAIL. |
| B03 | Count positive multiples of 7 below 150 not divisible by 3; solo cap 256, independent and collaboration 4×64 | All 9 exhausted their caps without parseable final answers. Solo intermediate arithmetic was correct. Completion FAIL, not proof of incorrect mathematics. |
| B04 | Same problem, same seeds and scoring, cap increased to 2,048 solo / 4×512 in each team arm | All 9 explicitly finished with the correct integer 14. |

### B04 measured results

| Arm | Correct | Actual generated tokens | Sequential elapsed time |
|---|---:|---:|---:|
| Solo | 1/1 | 280 | 22.72 s |
| Independent | 4/4 | 1,077 | 86.77 s |
| Sequential communicating | 4/4 | 1,368 | 112.65 s |

Sampling used temperature 1, top-p 1, top-k 40, thinking disabled, seeds 4200–4203. Every arm had the same **maximum** output-token budget; actual consumption differed. Answers were graded only on the explicitly parsed final integer, with failures retained. The oracle is 21 multiples of 7 minus 7 multiples of 21 = 14.

**Interpretation:** the first hardware run did not establish correctness. Low token caps prevented observation of complete reasoning in B03; raising the cap in B04 allowed completion on this calibration question. On this one question, collaboration added cost with no accuracy gain, and solo was fastest. It would be premature to conclude that team reasoning improves or degrades accuracy in general. The next research step is multiple fresh held-out problems, predeclared budgets, model revision and seed controls, input/output token reporting, independent adjudication, and explicit separation of sequential text sharing from an actual agent swarm. A genuine TPU comparison additionally requires validated device execution and architecture support.

## Reproduction and provenance

Open [the cleared notebook](smolswarm-gpu-pilot.ipynb) in a private Kaggle notebook with dual T4s, internet for the initial model download, and adequate ephemeral disk/host RAM. Run cells in order; do not execute model-generated text as code. The notebook retains the six previously executed cells and their stdout/stderr, with transient session/widget metadata removed and a generic cache directory substituted. No other substantive experiment code or observed output was modified for publication. Actual original B03/B04 per-agent JSON files were not retained; the notebook contains partial response excerpts and aggregate results, not the full traces.

- [B02 receipt](b02-gpu-smoke.json): recovered verbatim as structured data from notebook output.
- [Aggregate results](results.json): explicitly reconstructed from the notebook's printed evidence, not original per-agent receipts.
- Public dependencies and weights are obtained directly from their upstream sources; no weights, credentials, private implementation or non-research content are included.

The experiment documents failures as well as successes, following the lab's [disclosure boundary](../../DISCLOSURE.md).
