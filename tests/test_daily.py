"""Unit tests for Daily Challenge procedural generation, streaks, and Python/JS parity."""

from __future__ import annotations

import json
import shutil
import subprocess
import unittest
from pathlib import Path

from antigravity_drift.daily import (
    DailyStreakState,
    effective_streak,
    generate_daily_level,
    record_daily_completion,
)
from antigravity_drift.game import GameState, solve_level


class TestDailyChallenge(unittest.TestCase):
    def test_daily_generation_is_deterministic_and_bfs_verified(self) -> None:
        lvl_a = generate_daily_level("2026-12-17")
        lvl_b = generate_daily_level("2026-12-17")
        lvl_next = generate_daily_level("2026-12-18")

        self.assertEqual(lvl_a, lvl_b)
        self.assertNotEqual(lvl_a.grid, lvl_next.grid)
        self.assertEqual(lvl_a.number, 0)
        self.assertIn("2026-12-17", lvl_a.name)

        sol = solve_level(lvl_a)
        self.assertIsNotNone(sol)
        assert sol is not None
        self.assertEqual(len(sol), lvl_a.par)

        state = GameState(lvl_a)
        warped = False
        for d in sol:
            out = state.move(d)
            self.assertTrue(out.moved)
            warped = warped or out.warped
        self.assertEqual(state.status, "won")
        self.assertEqual(state.stars(), 3)
        self.assertTrue(warped, "Daily Challenge optimal route should use the wormhole")

    def test_daily_streak_transitions(self) -> None:
        s0 = DailyStreakState()
        self.assertEqual(effective_streak(s0, "2026-12-17"), 0)

        # First completion -> streak 1
        s1 = record_daily_completion(s0, "2026-12-15")
        self.assertEqual(s1.streak, 1)
        self.assertEqual(s1.best_streak, 1)
        self.assertEqual(effective_streak(s1, "2026-12-15"), 1)
        self.assertEqual(effective_streak(s1, "2026-12-16"), 1)
        self.assertEqual(effective_streak(s1, "2026-12-17"), 0)

        # Same-day repeat keeps streak unchanged
        s1_dup = record_daily_completion(s1, "2026-12-15")
        self.assertEqual(s1_dup, s1)

        # Consecutive next day increments streak
        s2 = record_daily_completion(s1, "2026-12-16")
        self.assertEqual(s2.streak, 2)
        self.assertEqual(s2.best_streak, 2)

        s3 = record_daily_completion(s2, "2026-12-17")
        self.assertEqual(s3.streak, 3)
        self.assertEqual(s3.best_streak, 3)

        # Skipping a day resets current streak to 1 while preserving best_streak
        s_reset = record_daily_completion(s3, "2026-12-20")
        self.assertEqual(s_reset.streak, 1)
        self.assertEqual(s_reset.best_streak, 3)

    @unittest.skipUnless(shutil.which("node"), "Node.js required for JS parity check")
    def test_daily_python_and_js_produce_identical_sectors_and_streaks(self) -> None:
        repo_root = Path(__file__).resolve().parents[1]
        dates = ["2026-12-15", "2026-12-16", "2026-12-17", "2027-01-01", "2027-02-28"]
        py_levels = [generate_daily_level(d) for d in dates]

        js_script = (
            "const fs = require('fs'), vm = require('vm');"
            "const sandbox = { window: {}, Date, Math, Set, Map, Number, String, Error };"
            "vm.runInNewContext(fs.readFileSync('./docs/daily.js', 'utf8'), sandbox);"
            "const d = sandbox.window.AntigravityDaily;"
            f"const dates = {json.dumps(dates)};"
            "const levels = dates.map(x => d.generateDailyLevel(x));"
            "let st = {streak:0, bestStreak:0, lastCompletedDate:null};"
            "st = d.recordDailyCompletion(st, '2026-12-15');"
            "st = d.recordDailyCompletion(st, '2026-12-16');"
            "const eff = d.effectiveStreak(st, '2026-12-17');"
            "const stReset = d.recordDailyCompletion(st, '2026-12-19');"
            "console.log(JSON.stringify({levels, st, eff, stReset}));"
        )
        raw = subprocess.check_output(
            ["node", "-e", js_script],
            cwd=repo_root,
            text=True,
        )
        payload = json.loads(raw)

        for py_lvl, js_lvl in zip(py_levels, payload["levels"]):
            self.assertEqual(js_lvl["par"], py_lvl.par)
            self.assertEqual(tuple(js_lvl["grid"]), py_lvl.grid)
            self.assertEqual(js_lvl["name"], py_lvl.name)

        self.assertEqual(payload["st"]["streak"], 2)
        self.assertEqual(payload["eff"], 2)
        self.assertEqual(payload["stReset"]["streak"], 1)
        self.assertEqual(payload["stReset"]["bestStreak"], 2)


if __name__ == "__main__":
    unittest.main()
