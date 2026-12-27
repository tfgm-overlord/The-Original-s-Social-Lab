# TOSL Agent Efficiency Lab — Hugging Face mirror

Canonical repository: https://github.com/tfgm-overlord/The-Original-s-Social-Lab/pull/11

The Space uses the public TOSL scorer and a minimal snapshot of synthetic benchmark tasks, historical aggregate results and inactive role metadata. It does not run a language model, enable tool execution, collect uploads or request GPU jobs automatically. The optional 15-second GPU preflight performs real bounded synthetic matrix multiplication in the ZeroGPU runtime and checks it against a CPU oracle; this is not model inference. It is a deployment mirror, not a separate research project.

Original app and scorer code are Apache-2.0, see LICENSE and LICENSE-SCOPE.md. Snapshot data and historical records retain their upstream scope; no model weights or private data are included. Source snapshot: e589a3443484298d106633073db1151dd319ca23; the adapter is tracked in the canonical repository.

Use `python -m unittest -v test_app.py` on the mirrored files for CPU regression tests. Gradio version is pinned by the Space's SDK metadata. Hosted app verification, actual accelerator receipts and model inference are separate.
