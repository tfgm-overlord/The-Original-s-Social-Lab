# Folder-based agent organisation

Eight teams and 64 specialist role contracts, based on an organisational-role reference. Teams 9 and 10 were not provided and have not been invented. No role is a separate model or a permanently running process. This is an inspectable proposed architecture, not a deployed multi-agent system.

```text
agents/
  coordinator/ROLE.md
  registry.json
  contracts/task.md
  teams/
    engineering/<role>/ROLE.md
    marketing/<role>/ROLE.md
    sales/<role>/ROLE.md
    advertising/<role>/ROLE.md
    design/<role>/ROLE.md
    product/<role>/ROLE.md
    projects/<role>/ROLE.md
    support/<role>/ROLE.md
```

One coordinator selects only the roles necessary for a request; each has separate task context and a shared message board. The first research profile selects four roles (engineering/ai-engineer, engineering/agent-systems, projects/ab-experiments, engineering/code-reviewer), sharing a single pinned inference engine. SmolSwarm's research card and [pi-swarm](https://github.com/huggingface/pi-swarm) demonstrate a precedent for communicating workers, but this design must prove runtime safety, budget enforcement and task-level success before activation. No external tool is enabled by these files. Use the [research protocol](../research/agent-efficiency-lab/PROTOCOL.md) for the initial matched-budget benchmark. The benchmark's current sequential text-sharing methodology is distinct from an implemented asynchronous swarm.

Inspect `registry.json` and run `python -B agents/validate_registry.py` from the repository root. All role contracts are editable, versioned and inactive until separately reviewed and wired to an execution backend.

The original registry-validation script is licensed under Apache-2.0; see [LICENSE-SCOPE.md](../LICENSE-SCOPE.md) for the exact scope.
