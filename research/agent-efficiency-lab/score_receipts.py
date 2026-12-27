# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Strict CPU-only scorer for matched-budget integer-task receipts (v1)."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import re

ARMS = {"solo": 1, "independent": 4, "sequential_communicating": 4}
MARKER = re.compile(r"(?im)^[ \t]*FINAL[ \t]*:")
FINAL = re.compile(r"(?i)[ \t]*FINAL:[ \t]*([+-]?[0-9]+)[ \t]*")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def score_answer(answer, expected, finish_reason):
    require(type(answer) is str and type(expected) is int, "invalid answer/oracle")
    require(finish_reason in ("stop", "length", "error", "timeout", "oom", "unsupported"), "unsupported finish_reason")
    if finish_reason in ("error", "timeout", "oom", "unsupported"):
        return finish_reason, None
    if finish_reason == "length":
        return "truncated", None
    markers = MARKER.findall(answer)
    if len(markers) > 1:
        return "ambiguous_final", None
    if not markers:
        return "missing_final", None
    last_line = answer.strip().splitlines()[-1]
    match = FINAL.fullmatch(last_line)
    if match is None:
        return "malformed_final", None
    try:
        value = int(match.group(1))
    except ValueError:
        return "malformed_final", None
    return ("correct" if value == expected else "wrong"), value

def positive_int(n):
    return type(n) is int and n > 0

def nonnegative_int(n):
    return type(n) is int and n >= 0

def evaluate(manifest, receipts):
    require(isinstance(manifest, dict) and manifest.get("schema") == "tosl.integer-manifest.v1",
            "invalid manifest schema")
    tasks = manifest.get("tasks")
    trials = manifest.get("trials")
    total_cap = manifest.get("max_output_tokens_per_arm")
    require(isinstance(tasks, list) and tasks, "tasks required")
    require(isinstance(trials, list) and trials and all(nonnegative_int(x) for x in trials),
            "trial IDs must be nonnegative integers")
    require(len(trials) == len(set(trials)), "duplicate trial ID")
    require(positive_int(total_cap) and total_cap % 4 == 0, "cap must be positive and divisible by 4")
    oracles = {}
    for task in tasks:
        require(isinstance(task, dict), "invalid task")
        ident, expected = task.get("task_id"), task.get("expected")
        require(type(ident) is str and ident and ident not in oracles, "invalid/duplicate task ID")
        require(type(expected) is int, "integer oracle required")
        oracles[ident] = expected
    require(isinstance(receipts, dict) and receipts.get("schema") == "tosl.integer-receipts.v1",
            "invalid receipts schema")
    rows = receipts.get("runs")
    require(isinstance(rows, list), "runs required")
    groups = {}
    for row in rows:
        require(isinstance(row, dict), "invalid receipt row")
        ident, trial, arm, agent = (row.get(k) for k in ("task_id", "trial", "arm", "agent"))
        require(type(ident) is str and ident in oracles and nonnegative_int(trial) and trial in trials,
                "unknown task or trial")
        require(type(arm) is str and arm in ARMS and positive_int(agent) and agent <= ARMS[arm],
                "invalid arm or agent")
        cap, count, input_count = (row.get(k) for k in ("cap", "tokens", "input_tokens"))
        require(positive_int(cap) and cap == total_cap // ARMS[arm], "unmatched token cap")
        require(nonnegative_int(count) and count <= cap and nonnegative_int(input_count),
                "invalid token count")
        seconds = row.get("seconds")
        require(type(seconds) in (int, float) and 0 <= seconds <= 1e9 and math.isfinite(seconds),
                "invalid duration")
        finish = row.get("finish_reason")
        require(finish != "length" or count == cap, "length finish below cap")
        expected = oracles[ident]
        outcome, value = score_answer(row.get("answer"), expected, finish)
        for field, computed in (("expected", expected), ("value", value), ("passed", outcome == "correct")):
            if field in row:
                stated = row[field]
                require(type(stated) is type(computed) and stated == computed,
                        f"receipt {field} disagrees with recomputed result")
        key = (ident, trial, arm)
        group = groups.setdefault(key, {})
        require(agent not in group, "duplicate receipt")
        record = dict(task_id=ident, trial=trial, arm=arm, agent=agent, outcome=outcome,
                      value=value, input_tokens=input_count, output_tokens=count, seconds=seconds)
        group[agent] = record
    summaries = {arm: dict(tasks=0, correct=0, no_consensus=0, incorrect_or_incomplete=0,
                           input_tokens=0, output_tokens=0, sequential_seconds=0.0,
                           agent_outcomes=Counter()) for arm in ARMS}
    task_results = []
    for ident, expected in oracles.items():
        for trial in trials:
            for arm, n in ARMS.items():
                group = groups.get((ident, trial, arm), {})
                require(set(group) == set(range(1, n + 1)),
                        f"incomplete group {ident}/{trial}/{arm}; record explicit errors")
                members = [group[i] for i in range(1, n + 1)]
                if n > 1:
                    votes = Counter(r["value"] for r in members if r["value"] is not None)
                    majority = [v for v, count in votes.items() if count > n // 2]
                    value = majority[0] if majority else None
                    outcome = ("correct" if value == expected else "wrong") if majority else "no_consensus"
                else:
                    value, outcome = members[-1]["value"], members[-1]["outcome"]
                summary = summaries[arm]
                summary["tasks"] += 1
                summary["correct"] += outcome == "correct"
                summary["no_consensus"] += outcome == "no_consensus"
                summary["incorrect_or_incomplete"] += outcome != "correct"
                for m in members:
                    summary["input_tokens"] += m["input_tokens"]
                    summary["output_tokens"] += m["output_tokens"]
                    summary["sequential_seconds"] += m["seconds"]
                    summary["agent_outcomes"][m["outcome"]] += 1
                task_results.append(dict(task_id=ident, trial=trial, arm=arm,
                                         value=value, outcome=outcome))
    for summary in summaries.values():
        summary["accuracy"] = summary["correct"] / summary["tasks"]
        summary["total_tokens"] = summary["input_tokens"] + summary["output_tokens"]
        summary["sequential_seconds"] = round(summary["sequential_seconds"], 6)
        summary["agent_outcomes"] = dict(summary["agent_outcomes"])
    return {"schema": "tosl.integer-score.v1", "provenance": receipts.get("provenance", "unspecified"),
            "task_results": task_results, "arms": summaries}

def read_json(path):
    def unique(pairs):
        result = {}
        for k, v in pairs:
            require(k not in result, f"duplicate JSON key {k}")
            result[k] = v
        return result
    return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=unique,
                      parse_constant=lambda x: (_ for _ in ()).throw(ValueError(f"invalid JSON constant {x}")))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest")
    parser.add_argument("receipts")
    args = parser.parse_args()
    try:
        result = evaluate(read_json(args.manifest), read_json(args.receipts))
    except (OSError, ValueError) as err:
        parser.exit(2, f"invalid input: {err}\n")
    print(json.dumps(result, indent=2, sort_keys=True))

if __name__ == "__main__":
    main()
