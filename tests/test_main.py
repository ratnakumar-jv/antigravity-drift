"""Unit tests for antigravity_test_project CLI entry points."""

import io
import unittest
from contextlib import redirect_stdout

from antigravity_test_project.main import greet, main


class TestMain(unittest.TestCase):
    def test_greet_default(self) -> None:
        self.assertEqual(greet(), "Hello, world!")

    def test_greet_custom_name(self) -> None:
        self.assertEqual(greet("Antigravity"), "Hello, Antigravity!")

    def test_greet_blank_falls_back_to_world(self) -> None:
        self.assertEqual(greet("   "), "Hello, world!")

    def test_cli_greet_flag(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--greet", "GitHub"])
        self.assertEqual(exit_code, 0)
        self.assertEqual(buf.getvalue().strip(), "Hello, GitHub!")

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


if __name__ == "__main__":
    unittest.main()
