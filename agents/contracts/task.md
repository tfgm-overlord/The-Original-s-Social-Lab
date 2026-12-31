# Shared task and handoff contract (proposed)

- Parent job ID, child task ID, role ID, task brief, upstream evidence IDs, scope, approved tool allowlist, token/time ceilings and cancellation policy.
- State: proposed, queued, running, validated, failed, blocked, unknown. Validation requires independent check or a deterministic oracle; a model's claimed completion is insufficient.
- Board post: immutable task/role ID, timestamp, result type, evidence reference, failure reason if applicable, and concise handoff; no agent may modify another's post.
- Result: matched parent/child IDs, model revision and backend, prompt/response provenance, actual input/output tokens, wall-clock duration, known resource use, artifact hashes if applicable, verifier result and limitations.
- Permissions are enforced by the host runtime, not natural-language instructions. Default deny. Keep private records and credentials out of public fixtures. A future runtime must verify provider, destination, side effects and user approval before activation.
