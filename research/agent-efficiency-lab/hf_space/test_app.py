# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0
import unittest
from app import load_payload, score_scenario, browse, historic_text, roles_text, run_gpu_probe, SCENARIOS
from unittest.mock import patch
import sys
class SpaceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.data=load_payload()
    def test_correct_and_tie(self):
        a=score_scenario(self.data,SCENARIOS[0])[1]["arms"]
        self.assertEqual(a["sequential_communicating"]["no_consensus"],1)
        a=score_scenario(self.data,SCENARIOS[1])[1]["arms"]
        self.assertTrue(all(x["correct"]==1 for x in a.values()))
    def test_truncation_tamper(self):
        a=score_scenario(self.data,SCENARIOS[2])[1]["arms"]
        self.assertEqual(a["solo"]["agent_outcomes"],{"truncated":1})
        self.assertIn("Receipt rejected", score_scenario(self.data,SCENARIOS[3])[0])
    def test_task_browse(self):
        label, rows=browse(self.data,"evaluation","graph",3)
        self.assertIn("50 matching",label);self.assertEqual(len(rows),10)
        self.assertEqual(browse(self.data,"evaluation","all",99)[1],[])
    def test_missing_accelerator_runtime_is_hold(self):
        with patch.dict(sys.modules,{'torch':None}):
            r=run_gpu_probe()
        self.assertEqual(r['status'],'HOLD')
        self.assertFalse(r['inference_performed'])
    def test_labels(self):
        self.assertIn("One calibration item",historic_text(self.data))
        self.assertIn("no agents are running",roles_text(self.data))
if __name__=="__main__": unittest.main()
