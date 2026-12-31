# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0
"""TOSL Space adapter: read-only CPU evidence and synthetic evaluation."""
import json
from copy import deepcopy
from collections import Counter
from pathlib import Path
from score_receipts import evaluate

ROOT = Path(__file__).resolve().parent
SCENARIOS = ("Committed fixture (2–2 tie)", "All synthetic answers correct", "Solo truncated at cap", "Tampered pass claim")
ARMS = ("solo", "independent", "sequential_communicating")
SPLITS = ("calibration", "evaluation")
CATEGORIES = ("all","divisibility","state","code_trace","graph")

def load_payload(path=ROOT/"payload.json"):
    data = json.loads(path.read_text(encoding="utf-8"))
    if data["schema"] != "tosl.space-payload.v1":
        raise ValueError("wrong published snapshot schema")
    for s,n in (("calibration",20),("evaluation",200)):
        if len(data["manifests"][s]["tasks"]) != n:
            raise ValueError("manifest count mismatch")
    prompts=[t["prompt"] for s in SPLITS for t in data["manifests"][s]["tasks"]]
    if len(set(prompts)) != 220 or len(data["registry"]["roles"]) != 64:
        raise ValueError("snapshot count mismatch")
    if any(r["state"]!="defined_not_running" or any(r["permissions"].values()) for r in data["registry"]["roles"]):
        raise ValueError("unexpected active role")
    if data["historical"]["status"]!="exploratory_calibration_not_general_efficacy":
        raise ValueError("unexpected historical result")
    return data

def score_scenario(data, scenario):
    if scenario not in SCENARIOS:
        return "Invalid scenario", {}
    m=deepcopy(data["fixture_manifest"]); r=deepcopy(data["fixture_receipts"])
    expected=m["tasks"][0]["expected"]
    solo=next(x for x in r["runs"] if x["arm"]=="solo")
    if scenario==SCENARIOS[1]:
        for x in r["runs"]: x.update(answer=f"FINAL: {expected}",finish_reason="stop")
    elif scenario==SCENARIOS[2]:
        solo.update(answer="Calculation incomplete",tokens=solo["cap"],finish_reason="length")
    elif scenario==SCENARIOS[3]:
        solo.update(answer=f"FINAL: {expected+1}",passed=True)
    try:
        out=evaluate(m,r)
    except ValueError as e:
        return "**Receipt rejected:** "+str(e), {}
    lines=["| Arm | Task-level correct | Output tokens | Total tokens | Summed seconds |",
           "|---|---:|---:|---:|---:|"]
    for arm in ARMS:
        a=out["arms"][arm]
        lines.append(f"| {arm.replace('_',' ')} | {a['correct']}/{a['tasks']} | {a['output_tokens']} | {a['total_tokens']} | {a['sequential_seconds']} |")
    return "\n".join(lines)+"\n\nSynthetic fixture only. Numbers are not measured model performance.",out

def browse(data, split, category, page):
    if split not in SPLITS or category not in CATEGORIES:
        return "Invalid filter",[]
    try:
        if isinstance(page,bool) or int(page)!=page: raise ValueError()
        page=int(page)
    except (TypeError,ValueError,OverflowError):
        return "Page must be an integer",[]
    tasks=[t for t in data["manifests"][split]["tasks"] if category=="all" or t["category"]==category]
    pages=max(1,(len(tasks)+19)//20)
    if not 1<=page<=pages: return f"Page must be between 1 and {pages}.",[]
    return f"{len(tasks)} matching synthetic tasks · page {page}/{pages}",tasks[(page-1)*20:page*20]

def historic_text(data):
    h=data["historical"]
    b=h["B02"]
    lines=["**Observed pilot: dual Tesla T4, FP16.** One calibration item, not a general efficacy finding.",
           f"B02: GPU execution {b['execution']}; correctness {b['correctness']} ({b['answer']} vs {b['expected']}).",
           "| Run | Arm | Per-agent correct | Output tokens | Summed seconds | Max arm output cap |",
           "|---|---|---:|---:|---:|---:|"]
    for run in ("B03","B04"):
        rr=h[run]
        for arm in ARMS:
            a=rr[arm]
            lines.append(f"| {run} | {arm.replace('_',' ')} | {a['correct']}/{a['n']} | {a['tokens']} | {a['seconds']} | {rr['maximum_generated_tokens_per_arm']} |")
    lines += ["",f"B03: {h['B03']['disposition']}. B04: {h['B04']['disposition']}. TPU: {h['TPU']}.",
              "The historical per-agent outcomes predate the current task-level majority scorer. Partial outputs and failure cases are retained in the canonical research record."]
    return "\n".join(lines)

def roles_text(data):
    roles=data["registry"]["roles"]; counts=Counter(x["team"] for x in roles)
    lines=["**64 inactive role contracts, eight teams; no agents are running.**"]
    for team in sorted(counts):
        lines.append(f"- **{team.title()} ({counts[team]}):** "+", ".join(x["id"].split("/",1)[1].replace("-"," ") for x in roles if x["team"]==team))
    lines.append("\nFour-role pilot: "+", ".join(data["registry"]["pilot"]["active_role_ids"])+"; shared model planned, not deployed.")
    return "\n".join(lines)

def run_gpu_probe():
    """Small genuine GPU matmul; no model weights, no fallback, no private input."""
    try:
        import torch
        from time import perf_counter
        if not torch.cuda.is_available():
            return {"status":"HOLD", "reason":"CUDA unavailable in allocated runtime", "inference_performed":False}
        device=torch.device("cuda:0")
        gpu=torch.cuda.get_device_properties(device)
        n=512
        x=(torch.arange(n*n, dtype=torch.int32).reshape(n,n)%7-3).float()
        y=(torch.arange(n*n, dtype=torch.int32).reshape(n,n)%5-2).float().T.contiguous()
        reference=x@y
        a=x.to(device); b=y.to(device)
        if a.device.type!="cuda" or b.device.type!="cuda":
            return {"status":"HOLD","reason":"device placement not CUDA","inference_performed":False}
        with torch.inference_mode():
            result=a@b
            torch.cuda.synchronize(device)
            start=perf_counter()
            for _ in range(5): result=a@b
            torch.cuda.synchronize(device)
            elapsed=(perf_counter()-start)*1000/5
            verified=torch.equal(result.cpu(), reference)
        return {"status":"PASS" if verified else "FAIL","device":str(result.device),
                "gpu":gpu.name,"visible_vram_MiB":round(gpu.total_memory/2**20,2),
                "cuda_capability":list(torch.cuda.get_device_capability(device)),
                "bf16_supported":bool(torch.cuda.is_bf16_supported()),
                "matrix": [n,n],"dtype":"float32","warm_iterations":5,
                "mean_matmul_ms":round(elapsed,4),"cpu_reference_exact_match":verified,
                "inference_performed":False,
                "limitation":"Microbenchmark only; excludes allocation queue and model inference."}
    except Exception as e:
        return {"status":"HOLD","reason":type(e).__name__,"inference_performed":False}

def make_app(data):
    import gradio as gr
    import spaces
    @spaces.GPU(duration=15)
    def gpu_probe():
        return run_gpu_probe()
    with gr.Blocks(title="TOSL Agent Efficiency Lab") as demo:
        gr.Markdown("# TOSL Agent Efficiency Lab\n**When does collaboration justify its compute?**\n\nA public, reproducible CPU demonstration. 220 synthetic tasks · 64 inactive role contracts · 20 regression tests in the canonical branch. No model calls, no grant awarded. Optional GPU preflight runs only on request.\n\n[Canonical code and benchmark evidence](https://github.com/tfgm-overlord/The-Original-s-Social-Lab/pull/11)")
        with gr.Tab("Observed pilot"):
            gr.Markdown(historic_text(data))
        with gr.Tab("Scoring playground"):
            gr.Markdown("Run the actual CPU receipt checker on an immutable synthetic fixture. A strict majority of three matching outputs is required in each four-member arm.")
            scenario=gr.Dropdown(list(SCENARIOS), value=SCENARIOS[0], label="Fixture scenario")
            run=gr.Button("Recompute synthetic score")
            first=score_scenario(data,SCENARIOS[0])
            summary=gr.Markdown(first[0]); receipt=gr.JSON(value=first[1],label="Scorer receipt")
            run.click(lambda s: score_scenario(data,s),inputs=scenario,outputs=[summary,receipt])
        with gr.Tab("Synthetic task browser"):
            gr.Markdown("These are generated prompts and known integer oracles, not model output. No hidden evaluation dataset is claimed.")
            with gr.Row():
                split=gr.Dropdown(list(SPLITS),value="calibration",label="Split")
                category=gr.Dropdown(list(CATEGORIES),value="all",label="Family")
                page=gr.Number(value=1,label="Page (20 tasks)",precision=0)
            show=gr.Button("Browse")
            initial=browse(data,"calibration","all",1)
            status=gr.Markdown(initial[0]); rows=gr.JSON(value=initial[1],label="Tasks and oracles")
            show.click(lambda s,c,p: browse(data,s,c,p),inputs=[split,category,page],outputs=[status,rows])
        with gr.Tab("Accelerator preflight"):
            gr.Markdown("Run a small deterministic 512×512 float32 matrix multiplication on an allocated GPU and compare it exactly against a CPU reference. This consumes only the bounded ZeroGPU request and is not model inference.")
            gpu_button=gr.Button("Run GPU preflight")
            gpu_result=gr.JSON(label="Actual accelerator receipt")
            gpu_button.click(gpu_probe,inputs=[],outputs=gpu_result)
        with gr.Tab("Role architecture"):
            gr.Markdown(roles_text(data))
        gr.Markdown("Snapshot from the shared TOSL GitHub research portfolio. Local CPU checks and hosted display are not evidence of real swarm execution.")
    return demo

if __name__=="__main__":
    make_app(load_payload()).launch()
