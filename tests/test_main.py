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
        self.assertIn("Singularity Apex", output)

    def test_cli_demo_milestone_sectors(self) -> None:
        for level_num in (1, 10, 25, 50, 75, len(LEVELS)):
            buf = io.StringIO()
            with redirect_stdout(buf):
                exit_code = main(["--demo", "--level", str(level_num), "--no-color"])
            self.assertEqual(exit_code, 0)
            self.assertIn("Airlock docked in", buf.getvalue())


if __name__ == "__main__":
    unittest.main()
