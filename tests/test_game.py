"""Unit tests for the Antigravity Drift game engine, wormholes, and solver."""

from __future__ import annotations

import io
import json
import re
import unittest
from pathlib import Path

from antigravity_drift.cli import play_interactive, render_board, run_demo
from antigravity_drift.game import Direction, GameState, get_level, solve_level
from antigravity_drift.levels import LEVELS, LevelDefinition


class TestGameEngine(unittest.TestCase):
    def test_campaign_has_15_sectors_all_solvable_at_par(self) -> None:
        self.assertEqual(len(LEVELS), 15)
        for idx, lvl in enumerate(LEVELS, start=1):
            self.assertEqual(lvl.number, idx)
            solution = solve_level(lvl)
            self.assertIsNotNone(solution, f"Sector {lvl.number} should be solvable")
            assert solution is not None
            self.assertEqual(
                len(solution),
                lvl.par,
                f"Sector {lvl.number} par ({lvl.par}) should match optimal moves ({len(solution)})",
            )

            state = GameState(lvl)
            warps = 0
            for direction in solution:
                outcome = state.move(direction)
                self.assertTrue(outcome.moved)
                if outcome.warped:
                    warps += 1
            self.assertEqual(state.status, "won")
            self.assertEqual(state.stars(), 3)
            if lvl.number >= 6:
                self.assertGreaterEqual(
                    warps,
                    1,
                    f"Sector {lvl.number} optimal route should use a wormhole warp",
                )

    def test_web_levels_match_python_levels(self) -> None:
        js_path = Path(__file__).resolve().parents[1] / "docs" / "game.js"
        source = js_path.read_text(encoding="utf-8")
        match = re.search(r"const LEVELS = (\[.*?\n  \]);", source, re.DOTALL)
        self.assertIsNotNone(match, "Could not locate LEVELS array in docs/game.js")
        assert match is not None
        # Convert JS object literal keys/trailing commas to valid JSON for strict parity check.
        js_array = match.group(1)
        json_like = re.sub(r"(\s)(number|name|subtitle|par|grid):", r'\1"\2":', js_array)
        json_like = re.sub(r",(\s*[}\]])", r"\1", json_like)
        web_levels = json.loads(json_like)

        self.assertEqual(len(web_levels), len(LEVELS))
        for py_lvl, web_lvl in zip(LEVELS, web_levels):
            self.assertEqual(web_lvl["number"], py_lvl.number)
            self.assertEqual(web_lvl["name"], py_lvl.name)
            self.assertEqual(web_lvl["par"], py_lvl.par)
            self.assertEqual(tuple(web_lvl["grid"]), py_lvl.grid)

    def test_blocked_move_does_not_increment_counter(self) -> None:
        state = GameState(get_level(1))
        outcome = state.move(Direction.UP)
        self.assertFalse(outcome.moved)
        self.assertEqual(state.moves, 0)
        self.assertEqual(state.position, state.start)

    def test_magnetic_clamp_stops_glide_mid_corridor(self) -> None:
        custom = LevelDefinition(
            number=99,
            name="Clamp Sector",
            subtitle="Verify clamp stop",
            par=2,
            grid=(
                "#######",
                "#@.+*E#",
                "#######",
            ),
        )
        state = GameState(custom)
        outcome = state.move(Direction.RIGHT)
        self.assertTrue(outcome.moved)
        self.assertEqual(state.position, (1, 3))
        self.assertEqual(state.status, "playing")
        self.assertEqual(state.remaining_cores, 1)

        outcome2 = state.move(Direction.RIGHT)
        self.assertTrue(outcome2.moved)
        self.assertEqual(state.status, "won")
        self.assertEqual(state.position, (1, 5))

    def test_wormhole_preserves_momentum_and_avoids_loops(self) -> None:
        custom = LevelDefinition(
            number=96,
            name="Wormhole Warp",
            subtitle="Verify momentum warp across bulkhead",
            par=1,
            grid=(
                "#########",
                "#@.O#...#",
                "#...#O*E#",
                "#########",
            ),
        )
        state = GameState(custom)
        outcome = state.move(Direction.RIGHT)
        self.assertTrue(outcome.moved)
        self.assertTrue(outcome.warped)
        self.assertEqual(outcome.status, "won")
        self.assertEqual(state.position, (2, 7))

        # Two wormholes facing each other on the same row must terminate cleanly (single warp per thrust).
        loop_guard = LevelDefinition(
            number=95,
            name="Loop Guard",
            subtitle="Ensure single warp per thrust",
            par=1,
            grid=(
                "########",
                "#@O..OE#",
                "########",
            ),
        )
        loop_state = GameState(loop_guard)
        res = loop_state.move(Direction.RIGHT)
        self.assertTrue(res.moved)
        self.assertTrue(res.warped)
        self.assertEqual(res.status, "won")

    def test_invalid_wormhole_count_raises(self) -> None:
        broken = LevelDefinition(
            number=94,
            name="Broken Wormhole",
            subtitle="Only one O tile",
            par=1,
            grid=(
                "#####",
                "#@OE#",
                "#####",
            ),
        )
        with self.assertRaises(ValueError):
            GameState(broken)

    def test_exit_stays_locked_until_all_cores_collected(self) -> None:
        custom = LevelDefinition(
            number=98,
            name="Locked Exit",
            subtitle="Pass through locked exit",
            par=2,
            grid=(
                "######",
                "#@.E*#",
                "######",
            ),
        )
        state = GameState(custom)
        outcome = state.move(Direction.RIGHT)
        self.assertTrue(outcome.moved)
        self.assertEqual(state.status, "playing")
        self.assertTrue(state.exit_unlocked)
        self.assertEqual(state.position, (1, 4))

        outcome2 = state.move(Direction.LEFT)
        self.assertEqual(outcome2.status, "won")
        self.assertEqual(state.position, (1, 3))

    def test_hazard_crash_and_undo_recovery(self) -> None:
        custom = LevelDefinition(
            number=97,
            name="Hazard Undo",
            subtitle="Crash then undo",
            par=2,
            grid=(
                "######",
                "#@.X.#",
                "#*..E#",
                "######",
            ),
        )
        state = GameState(custom)
        crash = state.move(Direction.RIGHT)
        self.assertEqual(crash.status, "crashed")
        self.assertEqual(state.position, (1, 3))

        self.assertTrue(state.undo())
        self.assertEqual(state.status, "playing")
        self.assertEqual(state.moves, 0)
        self.assertEqual(state.position, (1, 1))

        state.move(Direction.DOWN)
        win = state.move(Direction.RIGHT)
        self.assertEqual(win.status, "won")

    def test_restart_clears_progress(self) -> None:
        state = GameState(get_level(1))
        state.move(Direction.DOWN)
        self.assertGreater(state.moves, 0)
        state.restart()
        self.assertEqual(state.moves, 0)
        self.assertEqual(state.collected_cores, set())
        self.assertEqual(state.position, state.start)
        self.assertFalse(state.undo())

    def test_star_rating_tiers(self) -> None:
        lvl = get_level(1)
        state = GameState(lvl)
        state.move(Direction.RIGHT)
        state.move(Direction.LEFT)
        for direction in solve_level(lvl) or []:
            state.move(direction)
        self.assertEqual(state.status, "won")
        self.assertEqual(state.stars(), 2)

    def test_direction_parse_avoids_command_collisions(self) -> None:
        self.assertEqual(Direction.parse("w"), Direction.UP)
        self.assertEqual(Direction.parse("right"), Direction.RIGHT)
        self.assertIsNone(Direction.parse("u"))
        self.assertIsNone(Direction.parse("r"))

    def test_render_board_and_demo_output(self) -> None:
        state = GameState(get_level(6))
        rendered = render_board(state, use_color=False)
        self.assertIn("Wormhole Gate", rendered)
        self.assertIn("O Wormhole", rendered)

        buf = io.StringIO()
        code = run_demo(level_number=6, use_color=False, out=buf)
        self.assertEqual(code, 0)
        self.assertIn("Airlock docked in 7 moves!", buf.getvalue())

    def test_interactive_loop_hint_and_win(self) -> None:
        commands = iter(["h", "s", "w", "d", "s", "q"])
        buf = io.StringIO()
        code = play_interactive(
            start_level=1,
            use_color=False,
            input_fn=lambda _: next(commands),
            out=buf,
        )
        self.assertEqual(code, 0)
        output = buf.getvalue()
        self.assertIn("Nav computer suggests:", output)
        self.assertIn("Airlock docked in 4 moves!", output)


if __name__ == "__main__":
    unittest.main()
