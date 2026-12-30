# B05 — matched output-token budget pilot, batch 1

**Run 28 December 2026; receipt independently recovered and validated 30 December.** Actual remote GPU inference, not a queued notebook or a fixture. Exploratory three-task result, not a certified score or a general performance claim. This supplements [LABS v0.1](LOCAL-AI-BENCHMARK-STANDARD-v0.1.md) and the earlier B02–B04 calibration; it does not meet all new LABS fields.

## Configuration
- Public model: [HuggingFaceSwarms/SmolSwarm-9B](https://huggingface.co/HuggingFaceSwarms/SmolSwarm-9B), revision `55ca9d12254c77e106da4db89efb69212258b451`; declared Apache-2.0. Weight size 18,819,722,392 bytes; expected SHA256 `00dcc1ba977c4bce752ea4903763df67df1dc184a4681830e0eb530bf9b7e557`, receipt reports weight digest verified. No weights redistributed.
- Remote discrete GPU class: dual Tesla T4, compute capability 7.5, 14,911 MiB total and 14,806 MiB initially free **per device**; actual parameters placed on cuda:0 and cuda:1. Host available RAM 30,318 MiB. Not a consumer laptop benchmark.
- Python 3.13.16, torch 2.11.0+cu130, transformers 5.20.2, accelerate 1.15.0, HF hub 1.33.0, safetensors 0.8.0. Reference PyTorch fallback for optional causal convolution / linear attention kernels. Pinned source template hash `b19bc94344f59dc71e06f51489877f02c3ac3fc14dd64b9ea52ab5a0a8e880c5`.
- Same model, sampled temperature 1.0, top-p 1.0, top-k 40, cache enabled, thinking disabled in chat template; seed base 5200 incremented by task and call. Each task-arm has equal 1,536 **aggregate generated/output-token ceiling**. Solo one call (1,536); independent three sequential calls (512 each, majority vote); collaborative three sequential calls (512 each, prior answers provided, last answer decision). No parallel-agent claim; calls and task order fixed.
- Independent oracle: 17×6−19=83; positive multiples of 8 below 190 not divisible by 3 =16 (enumerated); 75×120/50=180. Tasks are small arithmetic probes.

## Actual measured output and verification

| Task | Solo output tokens / seconds | Independent output tokens / seconds | Collaborative output tokens / seconds |
|---|---:|---:|---:|
| T01 | 44 / 9.421 | 141 / 11.822 | 159 / 14.396 |
| T02 | 338 / 28.229 | 1,002 / 83.332 | 979 / 82.734 |
| T03 | 224 / 18.587 | 634 / 52.803 | 853 / 71.413 |
| Total | 606 / 56.237 | 1,777 / 147.957 | 1,991 / 168.543 |
| Verified final task answers | 3/3 | 3/3 | 3/3 |

All 21 individual call finals matched the expected answers; all nine decision summaries independently rechecked. All reported generated counts fit the caps. Per-device peak allocated MiB during generation: solo 9,472.440 / 8,599.168; independent 9,476.312 / 8,602.292; collaborative 9,644.352 / 8,763.995. These are allocated peaks, not reserved or whole-device usage. Download/verification 177.823 s; load 62.999 s; overall benchmark receipt 654.105 s. Summed generation times are not full workflow times; fixed order and warm-up differences may affect latency. Prompt input tokens (including collaboration context), host peak RAM, energy, actual cash cost and measured quota delta are unknown. No assumption of zero costs.

## Integrity and collector finding
The remote version-one job completed with 21 calls and a FINAL receipt. Initial automated collection stopped after an output size/set check. Manual download recovered the two expected artifacts; the provider-reported listing sizes disagreed with the downloaded sizes and also returned a run log. The actual receipt was 12,836 bytes, checksum sidecar 65 bytes. Receipt SHA256 `8c1871c76c78c3fbc29eaebedd868a58fe09af7c960fa39997ae64d0025aae16` independently reproduced and matched the sidecar and local computed digest. Private run identity, nonce, batch and source template digest matched the submitted record; the original verifier was run offline and passed. Independent arithmetic, 21 unique task/arm/call rows, seed/cap identity, final-tail parsing, vote and aggregate sums passed. Receipt reports actual inference and device placement; no new inference was executed in the verification environment. No private notebook reference, nonce, machine identifier, local paths, raw private receipt or private repository details exposed.

## Interpretation
For these three questions, neither repeated independent calls nor sequential collaboration improved verified answers. Independent generated 2.93× solo's output tokens; collaboration 3.29×. Solo is preferred **on this specific probe** under a generated-token efficiency target. No empirical claim about all-task quality, total tokens, cost, CPU/single GPU/hybrid performance, or general superiority. Next: compare on more discriminating held-out tasks, include input/communication and failed attempts, alternate order, and recover collection via bounded verified file transfer before any additional remote jobs.
