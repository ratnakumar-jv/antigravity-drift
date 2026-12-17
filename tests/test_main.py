"""Unit tests for the Antigravity Drift CLI entry point."""

import io
import unittest
from contextlib import redirect_stdout

from antigravity_drift.levels import LEVELS
from antigravity_drift.main import main


class TestMainCLI(unittest.TestCase):
    def test_cli_list_levels(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--list-levels"])
        self.assertEqual(exit_code, 0)
        output = buf.getvalue()
        self.assertIn("Docking Bay Alpha", output)
        self.assertIn("Wormhole Gate", output)
        self.assertIn("Omega Station", output)

    def test_cli_demo_mode(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--demo", "--level", "10", "--no-color"])
        self.assertEqual(exit_code, 0)
        self.assertIn("Airlock docked in 13 moves!", buf.getvalue())

    def test_cli_demo_all_levels(self) -> None:
        for level_num in range(1, len(LEVELS) + 1):
            buf = io.StringIO()
            with redirect_stdout(buf):
                exit_code = main(["--demo", "--level", str(level_num), "--no-color"])
            self.assertEqual(exit_code, 0)
            self.assertIn("Airlock docked in", buf.getvalue())


if __name__ == "__main__":
    unittest.main()
