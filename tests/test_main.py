"""Unit tests for antigravity_test_project."""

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

    def test_cli_main_prints_greeting(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            exit_code = main(["--name", "GitHub"])
        self.assertEqual(exit_code, 0)
        self.assertEqual(buf.getvalue().strip(), "Hello, GitHub!")


if __name__ == "__main__":
    unittest.main()
