"""Unit tests for the Antigravity Drift game engine and solver."""

from __future__ import annotations

import io
import unittest

from antigravity_test_project.cli import play_interactive, render_board, run_demo
from antigravity_test_project.game import Direction, GameState, get_level, solve_level
from antigravity_test_project.levels import LEVELS, LevelDefinition


class TestGameEngine(unittest.TestCase):
    def test_all_campaign_levels_are_solvable_at_par(self) -> None:
        for lvl in LEVELS:
            solution = solve_level(lvl)
            self.assertIsNotNone(solution, f"Sector {lvl.number} should be solvable")
            assert solution is not None
            self.assertEqual(
                len(solution),
                lvl.par,
                f"Sector {lvl.number} par ({lvl.par}) should match optimal moves ({len(solution)})",
            )

            state = GameState(lvl)
            for direction in solution:
                outcome = state.move(direction)
                self.assertTrue(outcome.moved)
            self.assertEqual(state.status, "won")
            self.assertEqual(state.stars(), 3)

    def test_blocked_move_does_not_increment_counter(self) -> None:
        state = GameState(get_level(1))
        outcome = state.move(Direction.UP)
        self.assertFalse(outcome.moved)
        self.assertEqual(state.moves, 0)
        self.assertEqual(state.position, state.start)

    def test_magnetic_clamp_stops_glide_mid_corridor(self) -> None:
        custom = LevelDefinition(
            number=99,
            name="Clamp Test",
            subtitle="Test clamp stop",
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
        # Glides past E (locked), collects *, stops at wall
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
        # Waste 2 extra moves (Right, Left) before optimal 4-move solution -> 6 moves (par+2 => 2 stars)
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
        state = GameState(get_level(1))
        rendered = render_board(state, use_color=False)
        self.assertIn("Docking Bay Alpha", rendered)
        self.assertIn("Moves: 0 (Par 4)", rendered)

        buf = io.StringIO()
        code = run_demo(level_number=1, use_color=False, out=buf)
        self.assertEqual(code, 0)
        self.assertIn("Airlock docked in 4 moves!", buf.getvalue())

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
