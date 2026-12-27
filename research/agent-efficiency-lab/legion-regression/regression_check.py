# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Offline candidate for Legion #288: normalize evidence and compare reference rows.

No Legion launch, model calls, Hub uploads, or credentials. See README for limitations.
"""
from collections import Counter, defaultdict
import argparse
import json
import math
from pathlib import Path
import re
import statistics

SCHEMA = "tosl.legion-regression/1"
MODES = {"serial": 1, "parallel": 2, "team": 2}
METRICS = ("accuracy", "reward", "messages_sent", "tool_calls", "latency_s",
           "output_tokens", "total_tokens")
GATES = ("planned_trials", "completed_trials", "errored_trials", "missing_sessions")
MAX_FILE = 20 * 1024 * 1024

def require(ok, message):
    if not ok:
        raise ValueError(message)

def number(value, label, minimum=None):
    require(type(value) in (int, float) and abs(value) <= 1e15 and math.isfinite(value),
            f"{label}: expected finite number")
    if minimum is not None:
        require(value >= minimum, f"{label}: must be >= {minimum}")
    return value

def count(value, label):
    require(type(value) is int and 0 <= value <= 10**12, f"{label}: invalid count")
    return value

def strings(values, label):
    require(isinstance(values, list) and all(type(v) is str and v for v in values),
            f"{label}: expected nonempty strings")
    require(len(values) == len(set(values)), f"{label}: duplicate")
    return values

def json_load(text):
    def pairs(rows):
        data = {}
        for key, val in rows:
            require(key not in data, f"duplicate JSON key: {key}")
            data[key] = val
        return data
    def invalid(value):
        raise ValueError(f"invalid JSON constant: {value}")
    return json.loads(text, object_pairs_hook=pairs, parse_constant=invalid)

def file_text(path):
    require(path.is_file() and not path.is_symlink(), f"{path}: missing or non-regular evidence")
    require(path.stat().st_size <= MAX_FILE, f"{path}: file exceeds cap")
    return path.read_text(encoding="utf-8")

def read_json(path):
    return json_load(file_text(path))

def read_jsonl(path):
    return [json_load(line) for line in file_text(path).splitlines() if line.strip()]

def safe_path(root, *parts):
    """Only trusted, settled local export trees; reject traversal and symlink components."""
    path = root
    for part in parts:
        require(type(part) is str and re.fullmatch(r"[A-Za-z0-9._-]+", part) and part not in (".",".."),
                "unsafe export path component")
        path = path / part
        require(not path.is_symlink(), f"{path}: symlink not allowed")
    return path

def check_config(config):
    require(isinstance(config, dict), "missing config")
    keys = {"suite", "mode", "model", "model_revision", "provider", "dataset",
            "dataset_revision", "task_ids", "prefill_rate", "decode_rate"}
    require(set(config) == keys, "unexpected config fields")
    for field in keys - {"task_ids","prefill_rate","decode_rate"}:
        require(type(config[field]) is str and config[field], f"invalid config.{field}")
    require(config["mode"] in MODES, "unsupported mode")
    task_ids = strings(config["task_ids"], "task IDs")
    require(10 <= len(task_ids) <= 20, "need 10–20 task instances")
    for field in ("prefill_rate", "decode_rate"):
        require(number(config[field], field, 0) > 0, "replay rate must be positive")
    return config

def check_row(row, allow_synthetic=False):
    require(isinstance(row, dict) and row.get("schema") == SCHEMA, "unknown row schema")
    provenance = row.get("provenance")
    require(provenance in ("synthetic_fixture", "local_export_evidence"), "unknown provenance")
    require(provenance != "synthetic_fixture" or allow_synthetic, "synthetic rows require --allow-synthetic")
    require(type(row.get("run_id")) is str and row["run_id"], "run ID required")
    require(type(row.get("commit")) is str and re.fullmatch(r"[0-9a-f]{40}", row["commit"]),
            "full upstream commit required")
    require(provenance == "synthetic_fixture" or row["commit"] != "0"*40,
            "measured evidence needs actual claimed commit")
    config = check_config(row.get("config"))
    if provenance == "local_export_evidence":
        for field in ("model_revision", "dataset_revision"):
            require(re.fullmatch(r"[0-9a-f]{40}", config[field]), f"unpinned {field}")
    gates = row.get("gates")
    require(isinstance(gates, dict) and set(gates) == set(GATES), "invalid hard gates")
    for field in GATES:
        count(gates[field], field)
    planned = len(config["task_ids"]) * MODES[config["mode"]]
    require(gates["planned_trials"] == planned, "planned trial count inconsistent with config")
    require(gates["completed_trials"] <= planned, "completed trials exceed planned")
    metrics = row.get("metrics")
    require(isinstance(metrics, dict) and set(metrics) == set(METRICS), "invalid metric fields")
    for metric in METRICS:
        value = metrics[metric]
        if value is not None:
            number(value, metric, None if metric == "reward" else 0)
            if metric == "accuracy":
                require(value <= 1, "accuracy must be 0..1")
            if metric in ("messages_sent", "tool_calls"):
                count(value, metric)
    if metrics["output_tokens"] is not None and metrics["total_tokens"] is not None:
        require(metrics["total_tokens"] >= metrics["output_tokens"], "total below output tokens")
    return row

def hard_failures(row):
    g = row["gates"]
    failures = []
    if g["completed_trials"] != g["planned_trials"]:
        failures.append("not every planned trial completed")
    if g["errored_trials"]:
        failures.append("errored trials are nonzero")
    if g["missing_sessions"]:
        failures.append("missing sessions are nonzero")
    return failures

def compare(reference, candidate, threshold=2.0, allow_synthetic=False):
    require(number(threshold, "threshold", 0) > 0, "threshold must be positive")
    require(isinstance(reference, list) and len(reference) >= 5, "minimum five reference rows required")
    refs = [check_row(r, allow_synthetic) for r in reference]
    candidate = check_row(candidate, allow_synthetic)
    first = refs[0]
    require(len({r["run_id"] for r in refs+[candidate]}) == len(refs)+1, "duplicate run ID")
    require(all(r["commit"] == first["commit"] for r in refs), "mixed reference commits")
    require(all(r["config"] == first["config"] for r in refs+[candidate]), "configuration mismatch")
    require(all(r["provenance"] == candidate["provenance"] for r in refs), "mixed synthetic/measured evidence")
    require(all(not hard_failures(r) for r in refs), "reference run violates hard gates")
    require(all(r["metrics"][m] is not None for r in refs for m in METRICS), "reference metric missing")
    rows = []
    for m in METRICS:
        vals = [r["metrics"][m] for r in refs]
        mu, sd = statistics.mean(vals), statistics.stdev(vals)
        v = candidate["metrics"][m]
        z = (v-mu)/sd if sd != 0 and v is not None else None
        flags = ("missing" if v is None else "zero_spread_mismatch" if sd == 0 and v != mu
                 else "deviation" if z is not None and abs(z) > threshold else "within")
        # A zero sample spread is exact comparison, never divide by zero.
        rows.append(dict(metric=m, reference_mean=mu, reference_stdev=sd, value=v, z_score=z, status=flags))
    hard = hard_failures(candidate)
    return {"schema":"tosl.legion-regression-report/1", "provenance":candidate["provenance"],
            "reference_commit":first["commit"], "candidate_commit":candidate["commit"],
            "reference_runs":len(refs), "threshold":threshold, "hard_failures":hard, "metrics":rows,
            "status":"flagged" if hard or any(r["status"]!="within" for r in rows) else "within"}

def tool_count(events):
    """Source-shaped turn_ended records: unique event IDs, nonnegative tool_calls.
    Missing, interrupted or malformed evidence is not a measured zero."""
    seen, total = {}, 0
    for e in events:
        require(isinstance(e, dict), "malformed event")
        entry = e["data"] if isinstance(e.get("data"),dict) and "customType" in e["data"] else e
        kind = entry.get("customType")
        if kind == "turn_interrupted":
            raise ValueError("interrupted turn; tool count incomplete")
        if kind != "turn_ended":
            continue
        ident, payload = entry.get("id"), entry.get("data")
        require(type(ident) is str and ident and isinstance(payload, dict), "turn event missing ID/data")
        n = count(payload.get("tool_calls"), "turn tool_calls")
        if ident in seen:
            require(seen[ident] == n, "conflicting duplicate turn event")
        else:
            seen[ident] = n
            total += n
    require(seen, "no completed turn evidence")
    return total

def board_counts(records, roster):
    """Known agent external_id only. Ignore explicit human user identity, reject unknown."""
    counts = Counter(dict.fromkeys(roster,0))
    seen = {}
    for e in records:
        require(isinstance(e, dict) and isinstance(e.get("message"), dict), "malformed board message")
        m = e["message"]
        mid = count(m.get("id"), "message ID")
        sender = m.get("sender")
        require(isinstance(sender,dict), "missing message sender")
        human = (sender.get("identity_type") or sender.get("type")) == "user"
        identity = sender.get("external_id")
        if not human:
            require(type(identity) is str and identity in counts, "unattributed board message")
        key = (identity, human)
        if mid in seen:
            require(seen[mid] == key, "conflicting duplicate message ID")
            continue
        seen[mid] = key
        if not human:
            counts[identity] += 1
    return dict(counts)

def export_row(root, config, commit, run_id, synthetic=False):
    """Strict candidate adapter for frozen, sanitized, single-arm local exports.
    One complete selected job per task, exactly one Trial per agent, no races/selectors/retries.
    The caller must verify model/provider/dataset/commit provenance separately."""
    check_config(config)
    require(root.is_dir() and not root.is_symlink(), "local export directory required")
    rows = read_jsonl(safe_path(root,"index.jsonl"))
    groups = defaultdict(list)
    for r in rows:
        require(isinstance(r,dict), "malformed index row")
        if r.get("selected") is False:
            continue
        require(type(r.get("job")) is str and type(r.get("trial")) is str and type(r.get("agent")) is str,
                "incomplete index row")
        groups[r["job"]].append(r)
    require(len(groups) == len(config["task_ids"]), "job count differs from task set")
    workers = MODES[config["mode"]]
    planned = len(config["task_ids"])*workers
    completed = errored = missing = 0
    task_metrics, agent_counts = {}, []
    for job, group in sorted(groups.items()):
        task = group[0].get("task")
        require(type(task) is str and task in config["task_ids"] and task not in task_metrics,
                "duplicate or unknown task")
        roster = strings([r["agent"] for r in group], "agent roster")
        require(len(roster) == workers and len({r["trial"] for r in group}) == workers,
                "missing, repeated or retried Trial")
        for r in group:
            require(r.get("task")==task and r.get("mode")==config["mode"]
                    and type(r.get("planned_agents")) is int and r["planned_agents"]==workers
                    and r.get("stop_on_success") is False and r.get("selector_configured") is False,
                    "mixed configuration, race or selector unsupported")
            require(r.get("status") in (None,"completed") and r.get("run_outcome")=="completed"
                    and r.get("agent_outcome")=="completed" and not r.get("exception_type"),
                    "not every Trial completed without an exception")
            require(r.get("latency_complete") is True and r.get("agent_latency_complete") is True,
                    "clock/session replay evidence incomplete")
        base = safe_path(root,job)
        result = read_json(safe_path(base,"result.json"))
        stats = result.get("stats") or {}
        n = count(result.get("n_total_trials"), "Harbor total trials")
        c = count(stats.get("n_completed_trials"), "Harbor completed trials")
        e = count(stats.get("n_errored_trials"), "Harbor errored trials")
        require(n==workers and c==n and e==0, "Harbor hard gate failed")
        completed += c
        errored += e
        meta = read_json(safe_path(base,"latency.json"))
        missing_names = strings(meta.get("missing_sessions"), "missing_sessions")
        missing += len(missing_names)
        require(not missing_names and meta.get("incomplete_agents")==[] and isinstance(meta.get("skipped"),dict) and not any(meta["skipped"].values())
                and not meta.get("error"), "missing/skipped session evidence")
        require(meta.get("prefill_rate")==config["prefill_rate"] and meta.get("decode_rate")==config["decode_rate"],
                "latency rates differ from configuration")
        latency = number(meta.get("latency_s"), "derived latency", 0)
        require(all(r.get("latency_s")==latency for r in group), "inconsistent derived latency")
        usage = group[0].get("tokens") or {}
        output, inp = count(usage.get("output"), "run output tokens"), count(usage.get("total_input"), "run input tokens")
        require(all(r.get("tokens")==usage for r in group), "inconsistent run tokens")
        board_file = safe_path(base,"board.jsonl")
        if not board_file.is_file():
            raise ValueError("board export absent; no measured zero inferred")
        messages = board_counts(read_jsonl(board_file), roster)
        tools = {}
        for r in group:
            events = read_jsonl(safe_path(base,r["trial"],"artifacts","legion","events.jsonl"))
            tools[r["agent"]] = tool_count(events)
            agent_counts.append(dict(task=task,agent=r["agent"],messages_sent=messages[r["agent"]],tool_calls=tools[r["agent"]]))
        rewards = [number(r.get("reward"),"reward") for r in group]
        task_metrics[task] = dict(accuracy=statistics.mean(v>=1 for v in rewards),reward=statistics.mean(rewards),
            messages_sent=sum(messages.values()),tool_calls=sum(tools.values()),latency_s=latency,
            output_tokens=output,total_tokens=inp+output)
    require(set(task_metrics)==set(config["task_ids"]), "task coverage incomplete")
    metrics = {m: (sum(r[m] for r in task_metrics.values()) if m in ("messages_sent","tool_calls")
                   else statistics.mean(r[m] for r in task_metrics.values())) for m in METRICS}
    receipt = dict(schema=SCHEMA,provenance="synthetic_fixture" if synthetic else "local_export_evidence",
        commit=commit,run_id=run_id,config=config,gates=dict(planned_trials=planned,completed_trials=completed,
        errored_trials=errored,missing_sessions=missing),metrics=metrics,agent_counts=agent_counts)
    return check_row(receipt, allow_synthetic=synthetic)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command",required=True)
    p = commands.add_parser("adapt")
    p.add_argument("export",type=Path); p.add_argument("--config",type=Path,required=True)
    p.add_argument("--commit",required=True); p.add_argument("--run-id",required=True)
    p.add_argument("--synthetic-fixture",action="store_true")
    p = commands.add_parser("check")
    p.add_argument("reference",type=Path); p.add_argument("candidate",type=Path)
    p.add_argument("--threshold",type=float,default=2.0)
    p.add_argument("--allow-synthetic",action="store_true")
    args=parser.parse_args()
    try:
        if args.command=="adapt":
            result=export_row(args.export,read_json(args.config),args.commit,args.run_id,args.synthetic_fixture)
        else:
            result=compare(read_jsonl(args.reference),read_json(args.candidate),args.threshold,args.allow_synthetic)
    except (ValueError,OSError,KeyError,TypeError) as exc:
        parser.exit(2,f"invalid/incomplete evidence: {exc}\n")
    print(json.dumps(result,indent=2,sort_keys=True,allow_nan=False))
    return int(result.get("status")=="flagged")

if __name__=="__main__":
    raise SystemExit(main())

