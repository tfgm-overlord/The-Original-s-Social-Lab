# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

import copy
from pathlib import Path
import tempfile
import unittest

from build_fixture import build_export, config_for, subset, SYNTHETIC_COMMIT
from regression_check import (board_counts, compare, export_row, read_json, tool_count)

class RegressionTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.config=config_for("team")
        self.ref=[]
        for i,v in enumerate((-2,-1,0,1,2),1):
            p=self.root/f"r{i}"
            build_export(p,"team",v)
            self.ref.append(export_row(p,self.config,SYNTHETIC_COMMIT,f"r{i}",True))
        p=self.root/"candidate"
        build_export(p,"team")
        self.candidate=export_row(p,self.config,SYNTHETIC_COMMIT,"candidate",True)
        self.path=p

    def test_real_tosl_subset(self):
        self.assertEqual(len(subset()),12)
        self.assertEqual({x["category"] for x in subset()}, {"graph","state","divisibility","code_trace"})

    def test_normal_and_zero_spread(self):
        report=compare(self.ref,self.candidate,allow_synthetic=True)
        self.assertEqual(report["status"],"within")
        self.assertEqual(self.candidate["gates"]["completed_trials"],24)
        self.assertEqual(self.candidate["metrics"]["messages_sent"],24)
        self.assertEqual(self.candidate["metrics"]["tool_calls"],24)
        self.assertEqual(len(self.candidate["agent_counts"]),24)
        row=next(x for x in report["metrics"] if x["metric"]=="accuracy")
        self.assertEqual(row["reference_stdev"],0)
        self.assertIsNone(row["z_score"])

    def test_soft_deviation_and_exact_mismatch(self):
        p=self.root/"bad"
        build_export(p,"team",bad=True)
        bad=export_row(p,self.config,SYNTHETIC_COMMIT,"bad",True)
        report=compare(self.ref,bad,allow_synthetic=True)
        statuses={x["metric"]:x["status"] for x in report["metrics"]}
        self.assertEqual(report["status"],"flagged")
        self.assertEqual(statuses["accuracy"],"zero_spread_mismatch")
        self.assertEqual(statuses["tool_calls"],"zero_spread_mismatch")
        self.assertEqual(statuses["latency_s"],"deviation")

    def test_hard_gate_and_missing_candidate_metric(self):
        row=copy.deepcopy(self.candidate)
        row["gates"].update(completed_trials=23,errored_trials=1,missing_sessions=1)
        row["metrics"]["tool_calls"]=None
        report=compare(self.ref,row,allow_synthetic=True)
        self.assertEqual(report["status"],"flagged")
        self.assertEqual(len(report["hard_failures"]),3)
        self.assertEqual(next(x for x in report["metrics"] if x["metric"]=="tool_calls")["status"],"missing")

    def test_synthetic_requires_explicit_opt_in(self):
        with self.assertRaisesRegex(ValueError,"allow-synthetic"):
            compare(self.ref,self.candidate)

    def test_config_mismatch_and_reference_commit(self):
        row=copy.deepcopy(self.candidate)
        row["config"]["provider"]="other"
        with self.assertRaisesRegex(ValueError,"configuration mismatch"):
            compare(self.ref,row,allow_synthetic=True)
        refs=copy.deepcopy(self.ref)
        refs[0]["commit"]="a"*40
        with self.assertRaisesRegex(ValueError,"mixed reference commits"):
            compare(refs,self.candidate,allow_synthetic=True)

    def test_missing_reference_metric_and_duplicate(self):
        refs=copy.deepcopy(self.ref)
        refs[0]["metrics"]["tool_calls"]=None
        with self.assertRaisesRegex(ValueError,"reference metric missing"):
            compare(refs,self.candidate,allow_synthetic=True)
        with self.assertRaisesRegex(ValueError,"duplicate run ID"):
            compare(self.ref,self.ref[0],allow_synthetic=True)

    def test_missing_session_fails_adapter(self):
        job=self.path/subset()[0]["task_id"]
        meta=read_json(job/"latency.json")
        meta["missing_sessions"]=["agent-002"]
        import json
        (job/"latency.json").write_text(json.dumps(meta))
        with self.assertRaisesRegex(ValueError,"missing/skipped session"):
            export_row(self.path,self.config,SYNTHETIC_COMMIT,"candidate",True)

    def test_absent_board_and_event_not_zero(self):
        job=self.path/subset()[0]["task_id"]
        (job/"board.jsonl").unlink()
        with self.assertRaisesRegex(ValueError,"board export absent"):
            export_row(self.path,self.config,SYNTHETIC_COMMIT,"candidate",True)
        with self.assertRaisesRegex(ValueError,"no completed turn"):
            tool_count([])

class CounterTests(unittest.TestCase):
    def test_turn_events_deduplicate_and_wrapper(self):
        event={"customType":"turn_ended","id":"one","data":{"tool_calls":2}}
        self.assertEqual(tool_count([event,event,{"data":{"customType":"turn_ended","id":"two",
                         "data":{"tool_calls":3}}}]),5)
        with self.assertRaisesRegex(ValueError,"conflicting duplicate"):
            tool_count([event,{**event,"data":{"tool_calls":0}}])
        with self.assertRaisesRegex(ValueError,"invalid count"):
            tool_count([{"customType":"turn_ended","id":"one","data":{}}])
        with self.assertRaisesRegex(ValueError,"interrupted turn"):
            tool_count([event,{"customType":"turn_interrupted","id":"two","data":{}}])

    def test_board_deduplicates_and_excludes_humans(self):
        a={"message":{"id":1,"sender":{"external_id":"a","identity_type":"agent"}}}
        b={"message":{"id":2,"sender":{"external_id":"b"}}}
        human={"message":{"id":3,"sender":{"external_id":"a","type":"user"}}}
        self.assertEqual(board_counts([a,a,b,human],["a","b"]),{"a":1,"b":1})
        self.assertEqual(board_counts([],["a"]),{"a":0})
        with self.assertRaisesRegex(ValueError,"unattributed"):
            board_counts([{"message":{"id":4,"sender":{"display_name":"a"}}}],["a"])

if __name__=="__main__":
    unittest.main()

