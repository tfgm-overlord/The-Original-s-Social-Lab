# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Create 12-task synthetic Legion-export-shaped regression inputs. Not a live runner."""
import argparse
import json
import subprocess
import sys
from pathlib import Path
from collections import Counter

from regression_check import MODES

HERE=Path(__file__).resolve().parent
LAB=HERE.parent
sys.path.insert(0,str(LAB))
from score_receipts import score_answer

TOSL_COMMIT = "ac811a7cfafefcc55ab49cdf536214c9d1561dbc"
SYNTHETIC_COMMIT="0"*40

def dump(path, value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2)+"\n",encoding="utf-8")

def jsonl(path, rows):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text("".join(json.dumps(row)+"\n" for row in rows),encoding="utf-8")

def subset():
    original=json.loads((LAB/"manifests"/"calibration-manifest.json").read_text())
    counts=Counter()
    tasks=[]
    for task in original["tasks"]:
        family=task["category"]
        if counts[family]<3:
            tasks.append(task)
            counts[family]+=1
    assert len(tasks)==12 and sorted(counts.values())==[3,3,3,3]
    return tasks

def config_for(mode):
    return dict(suite="tosl-synthetic-calibration-not-legion-main",mode=mode,model="none-synthetic",
                model_revision="none-synthetic",provider="none-offline",
                dataset="TOSL calibration subset; not mini-swarm or s3-aggregation",
                dataset_revision=TOSL_COMMIT,task_ids=[t["task_id"] for t in subset()],
                prefill_rate=5000,decode_rate=100)

def build_export(directory, mode, variation=0, bad=False):
    """Simulated evidence-shaped records; all timings/counts arbitrary and explicitly synthetic."""
    k=MODES[mode]
    rows=[]
    for task_idx, task in enumerate(subset()):
        name=task["task_id"]
        job=directory/name
        out=k*(18+variation)+(80 if bad else 0)
        inp=k*40
        tokens={"output":out,"total_input":inp}
        derived=round(out/(k*100)+inp/(k*5000),6)
        board=[]
        for j in range(1,k+1):
            agent=f"agent-{j:03d}"
            trial=f"{name}-{agent}-t1"
            answer=task["expected"]+(1 if bad and task_idx==0 else 0)
            outcome,_=score_answer("FINAL: "+str(answer),task["expected"],"stop")
            reward=int(outcome=="correct")
            row=dict(job=name,run=name,status="completed",run_id=name,run_outcome="completed",
                     reasons=[],axes={"arm":mode},selected=True,agent=agent,agent_outcome="completed",
                     trial=trial,task=name,reward=reward,answer=str(answer),exception_type=None,steps=1,
                     tokens=tokens,mode=mode,planned_agents=k,stop_on_success=False,latency_s=derived,
                     agent_latency_s=derived,latency_complete=True,worker_latency_complete=True,
                     agent_latency_complete=True,selector_configured=False)
            rows.append(row)
            events=[dict(type="custom",customType="turn_ended",id=f"{name}-{agent}-event1",
                         data={"tool_calls":1+(1 if bad else 0),"status":"completed"})]
            jsonl(job/trial/"artifacts/legion/events.jsonl",events)
            if mode=="team":
                board.append({"channel_id":1,"message":{"id":j,"sender":{"external_id":agent,"identity_type":"agent"},
                             "created_at":float(j),"body":"synthetic placeholder"}})
        jsonl(job/"board.jsonl",board)
        dump(job/"result.json",{"n_total_trials":k,"stats":{"n_completed_trials":k,"n_errored_trials":0}})
        dump(job/"latency.json",dict(latency_s=derived,prefill_rate=5000,decode_rate=100,
             missing_sessions=[],incomplete_agents=[],skipped={},board=True))
    jsonl(directory/"index.jsonl",rows)

def create(output):
    if output.exists() and any(output.iterdir()):
        raise ValueError("choose a new or empty output directory")
    for mode in MODES:
        d=output/mode
        dump(d/"config.json",config_for(mode))
        for i, variation in enumerate((-2,-1,0,1,2),1):
            build_export(d/f"ref-{i}",mode,variation)
        build_export(d/"candidate-normal",mode)
        build_export(d/"candidate-regressed",mode,bad=True)
    print("SYNTHETIC ONLY: created 3 modes × (5 reference-shaped fixtures + 2 candidates) × 12 task jobs; no model ran.")

def verify(output):
    checker=HERE/"regression_check.py"
    for mode in MODES:
        d=output/mode
        references=[]
        for name in (*(f"ref-{i}" for i in range(1,6)), "candidate-normal","candidate-regressed"):
            proc=subprocess.run([sys.executable,"-B",str(checker),"adapt",str(d/name),
              "--config",str(d/"config.json"),"--commit",SYNTHETIC_COMMIT,"--run-id",mode+"-"+name,
              "--synthetic-fixture"],capture_output=True,text=True,check=True)
            receipt=json.loads(proc.stdout)
            dump(d/(name+".json"),receipt)
            if name.startswith("ref-"):
                references.append(receipt)
        refpath=d/"references.jsonl"
        jsonl(refpath,references)
        for name, expected in (("candidate-normal",0),("candidate-regressed",1)):
            proc=subprocess.run([sys.executable,"-B",str(checker),"check",str(refpath),str(d/(name+".json")),
                                 "--allow-synthetic"],capture_output=True,text=True)
            if proc.returncode!=expected:
                raise RuntimeError(f"{mode}/{name}: unexpected checker exit {proc.returncode}: {proc.stderr}")
            report=json.loads(proc.stdout)
            dump(d/(name+"-report.json"),report)
            print(f"{mode} / {name}: {report['status']} (expected exit {expected})")
    print("SYNTHETIC CLI DEMO PASS: 21 adapters and 6 checks. No live Legion run; no main reference measurements.")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path)
    p.add_argument("--verify",action="store_true",help="execute the offline adapter/checker CLI on the fixtures")
    args=p.parse_args()
    output=args.output.resolve()
    create(output)
    if args.verify:
        verify(output)

if __name__=="__main__":
    main()

