# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""CPU demo regression tests using existing pinned public data."""
from copy import deepcopy
import http.client
from http.server import HTTPServer
import threading
import unittest

from demo import h, handler_for, load_data, page_from_url, score_fixture, task_slice

class DemoTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = load_data()

    def test_data_counts(self):
        self.assertEqual([len(m["tasks"]) for m in self.data["manifests"].values()], [20, 200])
        self.assertEqual(len(self.data["registry"]["roles"]), 64)
        self.assertEqual(self.data["historical"]["B02"]["answer"], 31)
        self.assertEqual(self.data["historical"]["B02"]["expected"], 23)

    def test_all_fixture_scenarios(self):
        cases = {
            "committed": (1, 1, 0),
            "correct": (1, 1, 1),
            "truncated": (0, 1, 0),
        }
        for scenario, expected in cases.items():
            result = score_fixture(self.data, scenario)
            self.assertEqual(result["status"], "scored")
            arms = result["result"]["arms"]
            self.assertEqual(tuple(a["correct"] for a in arms.values()), expected)
        truncated = score_fixture(self.data, "truncated")["result"]["arms"]["solo"]
        self.assertEqual(truncated["agent_outcomes"], {"truncated": 1})
        edited = score_fixture(self.data, "edited")
        self.assertEqual(edited["status"], "rejected")
        self.assertIn("passed disagrees", edited["message"])

    def test_fixture_is_immutable(self):
        before = deepcopy(self.data)
        for scenario in ("committed", "correct", "truncated", "edited"):
            score_fixture(self.data, scenario)
        self.assertEqual(self.data, before)

    def test_task_pagination_and_filters(self):
        tasks,n,pages = task_slice(self.data,"evaluation","all",10)
        self.assertEqual((len(tasks), n, pages), (20, 200, 10))
        self.assertEqual(tasks[-1]["task_id"], "evaluation-200")
        tasks,n,pages = task_slice(self.data,"evaluation","graph",3)
        self.assertEqual((len(tasks), n, pages), (10, 50, 3))
        self.assertTrue(all(t["category"] == "graph" for t in tasks))

    def test_historical_vs_fixture_labels(self):
        html = page_from_url(self.data,"/")
        for text in ("Observed GPU pilot", "Per-agent correct", "Single calibration item",
                     "Scoring playground", "Task-level correct", "not measured performance",
                     "64 inactive specialist contracts", "No agents are running",
                     "220 exactly match the generator", "0</span>Model inference runs"):
            self.assertIn(text, html)

    def test_strict_route_and_escaping(self):
        for target in ("/private", "/?filename=foo", "/?page=0", "/?page=abc",
                       "/?page=99", "/?split=secret", "/?scenario=other",
                       "/?split=calibration&split=evaluation", "https://example.com/",
                       "/?category=%3Cscript%3E"):
            with self.assertRaises(ValueError):
                page_from_url(self.data, target)
        self.assertEqual(h('<script>"'), "&lt;script&gt;&quot;")
        self.assertNotIn("http://", page_from_url(self.data,"/"))

    def test_actual_loopback_http(self):
        server = HTTPServer(("127.0.0.1",0), handler_for(self.data))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            conn = http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=3)
            conn.request("GET","/?scenario=edited&split=evaluation&category=graph&page=3")
            response = conn.getresponse()
            self.assertEqual(response.status,200)
            self.assertIn("default-src 'none'",response.getheader("Content-Security-Policy"))
            html = response.read().decode()
            self.assertIn("Receipt rejected",html)
            self.assertIn("50 matching synthetic tasks",html)
            conn.close()
            conn = http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=3)
            conn.request("GET","/etc/passwd")
            response = conn.getresponse()
            self.assertEqual(response.status,400)
            self.assertIn("Invalid demo request",response.read().decode())
            conn.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

if __name__ == "__main__":
    unittest.main()
