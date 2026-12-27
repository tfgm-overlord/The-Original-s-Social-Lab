# SPDX-FileCopyrightText: 2026 The Original's Social Lab contributors
# SPDX-License-Identifier: Apache-2.0

"""Synthetic CPU-only regression tests; no model output or run claims."""
import copy
import unittest

from score_receipts import ARMS, evaluate, score_answer


def fixture():
    manifest = {
        "schema": "tosl.integer-manifest.v1",
        "trials": [0],
        "max_output_tokens_per_arm": 64,
        "tasks": [{"task_id": "toy-01", "expected": 14}],
    }
    receipts = {"schema": "tosl.integer-receipts.v1", "provenance": "synthetic fixture", "runs": []}
    for arm, n in ARMS.items():
        cap = 64 // n
        for agent in range(1, n + 1):
            receipts["runs"].append(dict(task_id="toy-01", trial=0, arm=arm, agent=agent,
                                        cap=cap, tokens=8, input_tokens=16, seconds=0.5,
                                        answer="FINAL: 14", finish_reason="stop"))
    return manifest, receipts


class StrictFinal(unittest.TestCase):
    def test_correct_and_wrong(self):
        self.assertEqual(score_answer("work\nFINAL: 14\n", 14, "stop"), ("correct", 14))
        self.assertEqual(score_answer("FINAL: -2", 14, "stop"), ("wrong", -2))

    def test_missing_and_malformed(self):
        self.assertEqual(score_answer("Answer: 14", 14, "stop"), ("missing_final", None))
        for value in ("FINAL: 14.0", "FINAL: 14 and done", "FINAL: 14\ntrailing text"):
            self.assertEqual(score_answer(value, 14, "stop"), ("malformed_final", None))

    def test_ambiguous(self):
        self.assertEqual(score_answer("FINAL: 14\nFINAL: 14", 14, "stop"), ("ambiguous_final", None))

    def test_truncation_and_error(self):
        self.assertEqual(score_answer("partially complete", 14, "length"), ("truncated", None))
        self.assertEqual(score_answer("FINAL: 14", 14, "length"), ("truncated", None))
        self.assertEqual(score_answer("", 14, "error"), ("error", None))


class ReceiptChecks(unittest.TestCase):
    def test_matched_task_outcomes_and_costs(self):
        manifest, receipts = fixture()
        result = evaluate(manifest, receipts)
        for arm, n in ARMS.items():
            summary = result["arms"][arm]
            self.assertEqual(summary["tasks"], 1)
            self.assertEqual(summary["correct"], 1)
            self.assertEqual(summary["output_tokens"], n * 8)
            self.assertEqual(summary["total_tokens"], n * 24)
            self.assertEqual(summary["sequential_seconds"], n * 0.5)

    def test_both_team_arms_use_same_majority_rule(self):
        manifest, receipts = fixture()
        for row in receipts["runs"]:
            if (row["arm"] == "independent" and row["agent"] in (3, 4)) or (
                row["arm"] == "sequential_communicating" and row["agent"] in (3, 4)
            ):
                row["answer"] = "FINAL: 31"
        result = evaluate(manifest, receipts)
        self.assertEqual(result["arms"]["independent"]["no_consensus"], 1)
        self.assertEqual(result["arms"]["sequential_communicating"]["no_consensus"], 1)
        self.assertEqual(result["arms"]["sequential_communicating"]["correct"], 0)
        self.assertEqual(result["arms"]["solo"]["correct"], 1)

    def test_truncated_agents_do_not_become_votes(self):
        manifest, receipts = fixture()
        for row in receipts["runs"]:
            if row["arm"] == "independent" and row["agent"] in (2, 3):
                row.update(tokens=row["cap"], answer="FINAL: 14", finish_reason="length")
        result = evaluate(manifest, receipts)
        self.assertEqual(result["arms"]["independent"]["no_consensus"], 1)
        self.assertEqual(result["arms"]["independent"]["agent_outcomes"]["truncated"], 2)

    def test_edited_result_rejected(self):
        manifest, receipts = fixture()
        for updates in ({"answer": "FINAL: 31", "passed": True}, {"expected": 31},
                        {"value": 31}, {"passed": 1}):
            modified = copy.deepcopy(receipts)
            modified["runs"][0].update(updates)
            with self.assertRaisesRegex(ValueError, "disagrees"):
                evaluate(manifest, modified)

    def test_invalid_caps_duplicate_missing(self):
        manifest, receipts = fixture()
        for kind in ("cap", "tokens", "duplicate", "missing"):
            modified = copy.deepcopy(receipts)
            if kind == "cap":
                modified["runs"][0]["cap"] = 32
            elif kind == "tokens":
                modified["runs"][0]["tokens"] = 65
            elif kind == "duplicate":
                modified["runs"].append(modified["runs"][0])
            else:
                modified["runs"].pop()
            with self.assertRaises(ValueError):
                evaluate(manifest, modified)

    def test_bad_time_and_input_tokens(self):
        manifest, receipts = fixture()
        for update in ({"seconds": -1}, {"seconds": float("nan")}, {"input_tokens": True}):
            modified = copy.deepcopy(receipts)
            modified["runs"][0].update(update)
            with self.assertRaises(ValueError):
                evaluate(manifest, modified)


if __name__ == "__main__":
    unittest.main()
