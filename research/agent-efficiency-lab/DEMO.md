# CPU demonstration (local MVP)

**Status:** local CPU demonstrator tested, public Hugging Face mirror now running on free ZeroGPU. No model inference, paid resource activation or grant approval.

From the root of the public TOSL checkout:

```bash
python -B research/agent-efficiency-lab/demo.py
```

Open http://127.0.0.1:8765/ on the same computer. Stop with Ctrl+C. A different local port is optional (`--port 8766`). The demo only binds loopback and does not read user-supplied files, use external services, execute model text, upload results, or load weights. It needs Python 3.10+ and the repository's existing scorer/generator and public JSON. No dependencies to install.

The read-only HTML app shows the reconstructed B02/B03/B04 historical GPU evidence separately from synthetic scorer output. Four built-in scenarios exercise correct results, ties, truncation, and an inconsistent claimed pass; both 4-member arms use the same majority-vote rule. The task browser shows all 220 synthetic tasks across two splits and four families, including known oracles, after regeneration/comparison with the published manifest generator. No inference was performed on them here. The 64-role registry summary verifies inactive states and denied permissions, not actual agent execution or individual contract prose.

## Locally reproduce the tests

From this directory:

```bash
python -B -m unittest -v test_demo.py
```

Tests exercise actual loopback HTTP, strict routes and escaping, historical/synthetic labeling, all scoring scenarios, immutable fixtures, task pagination and verified counts. The MVP uses only fixed public paths and the existing CPU scorer.

## Thin Gradio mirror design (deployed; no grant awarded)

1. Pin a reviewed public commit of TOSL; copy a minimal snapshot of the lab generator, scorer, two manifests, two fixture files, public historical aggregate JSON and role registry into the Space. Preserve the expected directory structure; do not copy private files, weights, credential/config stores or the wider repo. Record the source commit/hash and keep the original repo canonical; the Space is a read-only mirror, not a second research repository.
2. After approval of the dependency/license scope, make a CPU Gradio entry point using the same `load_data()`, `score_fixture()`, and `task_slice()` functions. Native fixed-choice controls and non-executable JSON/table outputs are sufficient: show historical results, call the scorer on one of the four scenarios, paginate the synthetic task list, and list inactive roles. Do not use unrestricted shell commands, arbitrary user-submitted code, network download at request time, inference endpoints or user file upload. Pin the tested Gradio version when building the mirror.
3. Run the CPU checks in the Space build and verify the app reaches Running, then perform public smoke tests without credentials or GPU billing. A grant request would refer to the canonical GitHub portfolio and this working CPU demo. Only after a separate approved accelerator extension, measurement, and proof that shared GPU limits are insufficient should a dedicated GPU grant be justified.

The demo does not establish that Gradio is installed, a Hugging Face account is eligible for a grant, or a Space exists. The original demo and test scripts are included in the file-specific Apache-2.0 scope; no public host deployment or grant approval is implied.

## Hosted mirror adapter

The [HF Space adapter snapshot](hf_space/MIRROR.md) packages the public evidence, CPU scorer and Gradio controls. Run `python -B -m unittest -v test_app.py` in that directory for four CPU tests. Hosted Gradio execution and any future GPU inference are separately verified; these tests do not claim either.

## Hosted verification: 27 December 2026

[Public Space](https://huggingface.co/spaces/thefeelgoodmachine/tosl-agent-efficiency-lab) ran on free ZeroGPU. The first startup failed because ZeroGPU required an actual GPU-decorated operation; the corrected deployment has a bounded genuine GPU microbenchmark. The hosted scorer returned the expected synthetic 1/1 solo, 1/1 independent and 0/1 communicating (tie), and the [actual GPU receipt](hf_space/zero-gpu-preflight-2026-12-27.json) recorded an exact CPU/GPU matrix match. This is hardware validation, not a new model inference result. Source deployment commit `9d860ac75ccc4cfe44020bddb67c881626215dd1` on Hugging Face; canonical source commit `0cb77b4cf9cc38b658ac90cf5ba77b253212a77f`.
