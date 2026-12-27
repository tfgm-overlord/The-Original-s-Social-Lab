# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Create deterministic synthetic integer tasks; no inference or dependencies."""
import argparse
import json
import math
import random
from pathlib import Path

SEEDS = {"calibration": 17021, "evaluation": 98137}
COUNTS = {"calibration": 20, "evaluation": 200}

def one_task(rng, family):
    if family == 0:
        bound = rng.randrange(100, 20001)
        a, b = rng.sample(range(2, 37), 2)
        expected = (bound - 1) // a - (bound - 1) // math.lcm(a, b)
        return "divisibility", f"Count positive multiples of {a} strictly below {bound} that are not divisible by {b}.", expected
    if family == 1:
        initial = rng.randrange(25, 501)
        actions = [rng.randrange(-30, 40) for _ in range(rng.randrange(5, 12))]
        # Fictional nonnegative counter: negative updates that would cross zero are rejected.
        stock = initial
        for change in actions:
            if stock + change >= 0:
                stock += change
        return "state", f"A counter starts at {initial}. Apply these signed changes in the written order: {actions}. Reject a change only if it would make the counter negative; do not change the value on rejection. What is the final counter?", stock
    if family == 2:
        start = rng.randrange(0, 75)
        length = rng.randrange(4, 20)
        a = rng.randrange(2, 10)
        b = rng.randrange(1, 15)
        mod = rng.randrange(41, 233)
        value = start
        for i in range(length):
            value = (value * a + i + b) % mod
        return "code_trace", f"Trace this deterministic loop: x = {start}; for i in range({length}): x = (x * {a} + i + {b}) % {mod}. What is x after the loop? range(n) runs i from 0 to n-1.", value
    # Small forward DAG, shortest path by dynamic programming.
    n = rng.randrange(5, 9)
    edges = {}
    for u in range(n - 1):
        edges[u, u + 1] = rng.randrange(1, 20)
        for v in range(u + 2, n):
            if rng.random() < .55:
                edges[u, v] = rng.randrange(1, 31)
    distance = [0] + [math.inf] * (n - 1)
    for v in range(1, n):
        distance[v] = min(distance[u] + w for (u, j), w in edges.items() if j == v)
    edge_text = "; ".join(f"{u}->{v}: {w}" for (u, v), w in edges.items())
    return "graph", f"Directed acyclic graph nodes 0 through {n-1}; only edges listed exist, with positive costs: {edge_text}. What is the lowest total path cost from 0 to {n-1}?", int(distance[-1])

def build(split):
    rng = random.Random(SEEDS[split])
    tasks, seen = [], set()
    count = COUNTS[split]
    for i in range(count):
        while True:
            category, prompt, expected = one_task(rng, i % 4)
            if prompt not in seen:
                seen.add(prompt)
                break
        tasks.append({"task_id":f"{split}-{i+1:03d}", "category":category,
                      "prompt":prompt + " End with FINAL: <integer>.", "expected":expected})
    return {"schema":"tosl.integer-manifest.v1", "provenance":"deterministically generated synthetic tasks; not model output",
            "split":split, "generator_seed":SEEDS[split], "trials":[4200,4201,4202],
            "max_output_tokens_per_arm":2048, "tasks":tasks}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("directory", type=Path)
    args = p.parse_args()
    args.directory.mkdir(parents=True, exist_ok=True)
    a, b = build("calibration"), build("evaluation")
    assert not ({t["prompt"] for t in a["tasks"]} & {t["prompt"] for t in b["tasks"]}), "overlap"
    for data in (a, b):
        path = args.directory / (data["split"] + "-manifest.json")
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        print(path.name, len(data["tasks"]), "synthetic tasks")

if __name__ == "__main__":
    main()
