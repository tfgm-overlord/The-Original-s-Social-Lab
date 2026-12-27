# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Tests for deterministic, disjoint task generation and independent integer oracles."""
import unittest
from build_manifest import build, one_task
from collections import Counter
import random

class ManifestChecks(unittest.TestCase):
    def test_deterministic_disjoint_splits(self):
        a, b = build("calibration"), build("evaluation")
        self.assertEqual(a, build("calibration"))
        self.assertEqual(b, build("evaluation"))
        self.assertEqual(len(a["tasks"]), 20)
        self.assertEqual(len(b["tasks"]), 200)
        pa, pb = ({t["prompt"] for t in d["tasks"]} for d in (a, b))
        self.assertEqual(len(pa), 20); self.assertEqual(len(pb), 200)
        self.assertFalse(pa & pb)
        self.assertEqual(sorted(Counter(t["category"] for t in b["tasks"]).values()), [50]*4)
        self.assertTrue(all(type(t["expected"]) is int for t in a["tasks"]+b["tasks"]))

    def test_divisibility_oracle_against_bruteforce(self):
        import re
        rng = random.Random(333)
        for _ in range(30):
            _, p, out = one_task(rng, 0)
            a, bound, b = map(int, re.findall(r"\d+", p))
            self.assertEqual(out, sum(1 for v in range(1,bound) if v%a==0 and v%b!=0))

    def test_graph_oracle_against_path_enumeration(self):
        import re
        rng = random.Random(444)
        for _ in range(30):
            _, p, out = one_task(rng, 3)
            edges=[tuple(map(int,x)) for x in re.findall(r"(\d+)->(\d+): (\d+)", p)]
            target=max(v for _,v,_ in edges)
            def paths(u):
                if u==target: return [0]
                return [w+cost for a,v,w in edges if a==u for cost in paths(v)]
            self.assertEqual(out,min(paths(0)))

if __name__ == "__main__":
    unittest.main()
