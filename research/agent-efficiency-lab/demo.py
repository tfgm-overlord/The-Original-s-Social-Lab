# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Read-only CPU demonstration for TOSL Agent Efficiency Lab.

No model runs, uploads, external requests, arbitrary execution, or credentials.
Run from a checkout: python -B research/agent-efficiency-lab/demo.py
"""
import argparse
from collections import Counter
from copy import deepcopy
from html import escape
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit

from build_manifest import build
from score_receipts import evaluate, read_json

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ARMS = ("solo", "independent", "sequential_communicating")
CATEGORIES = ("divisibility", "state", "code_trace", "graph")
SCENARIOS = {
    "committed": "Committed fixture (2–2 team tie)",
    "correct": "Replace all synthetic answers with correct finals",
    "truncated": "Solo answer hits token cap",
    "edited": "Wrong solo answer falsely marked passed",
}

def load_data(root=ROOT):
    """Only fixed public paths. Validate the task generator and role registry."""
    lab = root / "research/agent-efficiency-lab"
    manifests = {s: read_json(lab / "manifests" / (s + "-manifest.json")) for s in ("calibration", "evaluation")}
    for split, count in (("calibration", 20), ("evaluation", 200)):
        if manifests[split] != build(split) or len(manifests[split]["tasks"]) != count:
            raise ValueError(f"{split} manifest differs from its deterministic generator")
    a, b = ([t["prompt"] for t in manifests[s]["tasks"]] for s in manifests)
    if len(set(a + b)) != 220:
        raise ValueError("duplicate synthetic prompts")
    registry = read_json(root / "agents/registry.json")
    roles = registry["roles"]
    counts = Counter(r["team"] for r in roles)
    expected_counts = {"engineering":10,"marketing":10,"sales":9,"advertising":7,"design":9,"product":6,"projects":7,"support":6}
    if registry["schema"] != "tosl.role-registry.v1" or registry["status"] != "design_only" or len({r["id"] for r in roles}) != 64 or counts != expected_counts:
        raise ValueError("unexpected role registry")
    for r in roles:
        if r["path"] != f"agents/teams/{r['id']}/ROLE.md" or r["state"] != "defined_not_running" or set(r["permissions"]) != {"network","external_send","host_write","spend","execute_tools"} or any(v is not False for v in r["permissions"].values()):
            raise ValueError("role contract failed closed")
    pilot = registry["pilot"]
    if len(pilot["active_role_ids"]) != 4 or len(set(pilot["active_role_ids"])) != 4 or not set(pilot["active_role_ids"]) <= {r["id"] for r in roles} or pilot["shared_model"] is not True or pilot["execution"] != "not_implemented":
        raise ValueError("unexpected pilot")
    historical = read_json(root / "experiments/smolswarm-kaggle-gpu-2026-12-27/results.json")
    if historical["status"] != "exploratory_calibration_not_general_efficacy":
        raise ValueError("historical pilot status changed")
    return dict(manifests=manifests, registry=registry, historical=historical,
                fixture_manifest=read_json(lab / "fixtures/synthetic-manifest.json"),
                fixture_receipts=read_json(lab / "fixtures/synthetic-receipts.json"))

def score_fixture(data, scenario):
    """Recompute a named, built-in synthetic experiment; never accepts code or uploads."""
    if scenario not in SCENARIOS:
        raise ValueError("unknown fixture scenario")
    manifest, receipts = deepcopy(data["fixture_manifest"]), deepcopy(data["fixture_receipts"])
    rows = receipts["runs"]
    solo = next(r for r in rows if r["arm"] == "solo")
    expected = manifest["tasks"][0]["expected"]
    if scenario == "correct":
        for r in rows:
            r.update(answer=f"FINAL: {expected}", finish_reason="stop")
    elif scenario == "truncated":
        solo.update(answer="Calculation incomplete", tokens=solo["cap"], finish_reason="length")
    elif scenario == "edited":
        solo.update(answer=f"FINAL: {expected + 1}", passed=True)
    try:
        return {"status": "scored", "result": evaluate(manifest, receipts)}
    except ValueError as err:
        return {"status": "rejected", "message": str(err)}

def task_slice(data, split, category, page):
    if split not in ("calibration", "evaluation") or category not in ("all", *CATEGORIES):
        raise ValueError("invalid task filter")
    if type(page) is not int or page < 1:
        raise ValueError("invalid page")
    tasks = [t for t in data["manifests"][split]["tasks"] if category == "all" or t["category"] == category]
    pages = max(1, (len(tasks) + 19) // 20)
    if page > pages:
        raise ValueError("page out of range")
    return tasks[(page-1)*20:page*20], len(tasks), pages

def h(value):
    return escape(str(value), quote=True)

def option(name, label, selected):
    return f'<option value="{h(name)}"{" selected" if name == selected else ""}>{h(label)}</option>'

def table(headers, rows):
    return "<div class=scroll><table><thead><tr>" + "".join(f"<th>{h(x)}</th>" for x in headers) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(f"<td>{h(x)}</td>" for x in row) + "</tr>" for row in rows) + "</tbody></table></div>"

def render_page(data, scenario="committed", split="calibration", category="all", page=1):
    result = score_fixture(data, scenario)
    tasks, total, pages = task_slice(data, split, category, page)
    hist = data["historical"]
    b02, b03, b04 = (hist[k] for k in ("B02", "B03", "B04"))
    history_rows = []
    for label, run in (("B03", b03), ("B04", b04)):
        for arm in ARMS:
            a = run[arm]
            history_rows.append((label, arm.replace("_", " "), f'{a["correct"]}/{a["n"]}', a["tokens"], a["seconds"], run["maximum_generated_tokens_per_arm"]))
    if result["status"] == "rejected":
        score_html = f'<p class="warning" role="status">Receipt rejected: {h(result["message"])}</p>'
    else:
        score_rows = []
        for arm in ARMS:
            a = result["result"]["arms"][arm]
            score_rows.append((arm.replace("_", " "), f'{a["correct"]}/{a["tasks"]}', a["no_consensus"], a["total_tokens"], a["sequential_seconds"], ", ".join(f"{k}: {v}" for k,v in sorted(a["agent_outcomes"].items()))))
        score_html = table(("Arm", "Task-level correct", "No consensus", "Total tokens", "Summed seconds", "Agent dispositions"), score_rows)
    task_html = "".join(f'<article><p class=eyebrow>{h(t["task_id"])} / {h(t["category"])}</p><p>{h(t["prompt"])}</p><details><summary>Reveal synthetic oracle</summary><p><code>{h(t["expected"])}</code></p></details></article>' for t in tasks)
    role_html = ""
    counts = Counter(r["team"] for r in data["registry"]["roles"])
    for team in sorted(counts):
        names = [r["id"].split("/",1)[1] for r in data["registry"]["roles"] if r["team"] == team]
        role_html += f'<article><h3>{h(team.title())} ({counts[team]})</h3><p>{h(" · ".join(names))}</p></article>'
    def page_link(p):
        return "?" + h(urlencode(dict(scenario=scenario, split=split, category=category, page=p))) + "#tasks"
    navigation = (f'<a href="{page_link(page-1)}">Previous</a> ' if page > 1 else "") + f"Page {page} of {pages}" + (f' <a href="{page_link(page+1)}">Next</a>' if page < pages else "")
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TOSL Agent Efficiency Lab | CPU Demo</title><style>
:root{{color-scheme:dark;--bg:#0c1426;--panel:#152139;--line:#344365;--text:#f2f5f9;--muted:#b4c4db;--accent:#7cf3ce}}*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,sans-serif}}main{{margin:auto;max-width:1120px;padding:36px 20px}}h1{{font-size:clamp(30px,5vw,54px);line-height:1.13;margin:.25em 0}}h2{{font-size:25px;margin:1.7em 0 .4em}}h3{{font-size:18px;margin:.25em 0}}p{{margin:.6em 0}}nav{{display:flex;flex-wrap:wrap;gap:16px;margin:24px 0}}a,summary{{color:var(--accent)}}.eyebrow{{color:var(--accent);font-weight:650;letter-spacing:.07em;font-size:.86rem;text-transform:uppercase}}.muted,footer{{color:var(--muted)}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}}article,section.box{{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:18px;margin:12px 0}}.warning{{border-left:4px solid #ffb86b;padding:12px;background:#372a28}}.metric{{font-size:30px;font-weight:700;display:block}}.scroll{{overflow:auto}}table{{border-collapse:collapse;width:100%;font-size:.9rem}}td,th{{text-align:left;padding:10px;border-bottom:1px solid var(--line)}}th{{color:var(--muted)}}form{{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin:16px 0}}label{{display:block;color:var(--muted)}}button,select{{font:inherit;border:1px solid var(--line);background:#1e2f4a;color:var(--text);border-radius:8px;padding:8px;max-width:100%}}button{{cursor:pointer;background:#7cf3ce;color:#102b33;font-weight:700}}details{{margin-top:8px}}footer{{border-top:1px solid var(--line);margin-top:40px;padding-top:20px}}
</style></head><body><main><header><p class=eyebrow>Independent open research / demonstrator</p><h1>Agent Efficiency Lab</h1><p class=muted>When does agent collaboration justify its compute cost? Inspect the evidence, reproduce the scoring rule and browse the proposed task families. CPU-only; no model calls.</p><div class=grid><article><span class=metric>220</span>Synthetic prompts regenerated and checked</article><article><span class=metric>64</span>Inactive role contracts across 8 teams</article><article><span class=metric>0</span>Model inference runs in this demo</article></div><nav aria-label="Sections"><a href="#evidence">Observed evidence</a><a href="#scorer">Scoring playground</a><a href="#tasks">Task browser</a><a href="#roles">Roles</a></nav></header>
<section id=evidence><h2>Observed GPU pilot</h2><p>{h(hist["model"])} · {h(hist["device"])} · {h(hist["dtype"])} · {h(hist["date"])}</p><p>B02: GPU execution {h(b02["execution"])}; correctness {h(b02["correctness"])} ({h(b02["answer"])} vs expected {h(b02["expected"])}).</p>{table(("Run","Arm","Per-agent correct","Output tokens","Summed seconds","Output cap/arm"),history_rows)}<p class=muted>{h(hist["provenance"])} B03: {h(b03["disposition"])}. B04: {h(b04["disposition"])}. Historical per-agent outcomes are not today's majority-aggregated task-level scores. Single calibration item, no general efficacy conclusion. TPU: {h(hist["TPU"])}.</p></section>
<section id=scorer><h2>Scoring playground</h2><section class=box><p>Runs the repository CPU receipt scorer on a copied, built-in synthetic fixture. Changing the scenario does not call an LLM. Both 4-agent arms require 3 matching final answers; failures cannot become votes. No cherry-picking.</p><form action="/#scorer" method=get><input type=hidden name=split value="{h(split)}"><input type=hidden name=category value="{h(category)}"><input type=hidden name=page value="{page}"><div><label for=scenario>Scenario</label><select name=scenario id=scenario>{"".join(option(k,v,scenario) for k,v in SCENARIOS.items())}</select></div><button>Run synthetic scorer</button></form>{score_html}<p class=muted>Fixture values, token counts and times are invented for regression testing, not measured performance. The scorer checks consistency, not whether a device genuinely ran inference.</p></section></section>
<section id=tasks><h2>Task browser</h2><p>20 calibration + 200 evaluation prompts. Public deterministic generator and oracles; these are not a hidden test set, not a trained model, and not run results. All 220 exactly match the generator, with no duplicate prompts.</p><form action="/#tasks" method=get><input type=hidden name=scenario value="{h(scenario)}"><div><label for=split>Split</label><select name=split id=split>{option("calibration","Calibration (20)",split)}{option("evaluation","Evaluation (200)",split)}</select></div><div><label for=category>Task family</label><select name=category id=category>{option("all","All",category)}{"".join(option(x,x.replace("_"," ").title(),category) for x in CATEGORIES)}</select></div><button>Browse tasks</button></form><p>{total} matching synthetic tasks · {navigation}</p>{task_html}<p>{navigation}</p></section>
<section id=roles><h2>Role registry</h2><p>Design only. 64 inactive specialist contracts with network, external send, host write, spending and tool execution disabled. Four-role shared-model pilot is proposed, not implemented. No agents are running.</p><div class=grid>{role_html}</div><p class=muted>Proposed pilot: {h(", ".join(data["registry"]["pilot"]["active_role_ids"]))}</p></section><footer>Read-only CPU demonstrator. No public deployment, GPU purchase, inference, or grants are implied. Actual results require a separately verified accelerator run.</footer></main></body></html>"""

def page_from_url(data, target):
    parsed = urlsplit(target)
    if parsed.path != "/" or parsed.scheme or parsed.netloc or len(target) > 1024:
        raise ValueError("unknown route")
    query = parse_qs(parsed.query, keep_blank_values=True, max_num_fields=4)
    if set(query) - {"scenario","split","category","page"} or any(len(v) != 1 for v in query.values()):
        raise ValueError("invalid query")
    values = {k:v[0] for k,v in query.items()}
    if "page" in values:
        values["page"] = int(values["page"])
    return render_page(data, **values)

def handler_for(data):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            try:
                content = page_from_url(data, self.path)
                status = 200
            except (ValueError, TypeError):
                content, status = "<h1>Invalid demo request</h1><a href='/'>Reset</a>", 400
            body = content.encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)
        def log_message(self, *args):
            pass
    return Handler

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port", type=int, default=8765)
    args = p.parse_args()
    server = HTTPServer(("127.0.0.1", args.port), handler_for(load_data()))
    print(f"TOSL CPU demo: http://127.0.0.1:{server.server_port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
