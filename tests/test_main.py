"""Unit tests for the Antigravity Drift CLI entry point."""

import io
import unittest
from contextlib import redirect_stdout

from antigravity_drift.main import main


class TestMainCLI(unittest.TestCase):
    def test_cli_list_levels(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--list-levels"])
        self.assertEqual(exit_code, 0)
        output = buf.getvalue()
        self.assertIn("Docking Bay Alpha", output)
        self.assertIn("Singularity Core", output)

    def test_cli_demo_mode(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--demo", "--level", "2", "--no-color"])
        self.assertEqual(exit_code, 0)
        self.assertIn("Airlock docked in 6 moves!", buf.getvalue())

    def test_cli_demo_all_levels(self) -> None:
        for level_num in range(1, 6):
            buf = io.StringIO()
            with redirect_stdout(buf):
                exit_code = main(["--demo", "--level", str(level_num), "--no-color"])
            self.assertEqual(exit_code, 0)
            self.assertIn("Airlock docked in", buf.getvalue())


if __name__ == "__main__":
    unittest.main()
