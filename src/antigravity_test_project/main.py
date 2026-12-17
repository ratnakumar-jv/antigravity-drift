"""Entry point for the Antigravity test starter project."""

from __future__ import annotations

import argparse


def greet(name: str = "world") -> str:
    """Return a friendly greeting message."""
    cleaned = name.strip() or "world"
    return f"Hello, {cleaned}!"


def main(argv: list[str] | None = None) -> int:
    """Parse CLI arguments and print a greeting."""
    parser = argparse.ArgumentParser(
        prog="antigravity-test",
        description="Run the Antigravity Python starter greeting.",
    )
    parser.add_argument(
        "--name",
        default="Antigravity",
        help="Name to greet (default: Antigravity)",
    )
    args = parser.parse_args(argv)
    print(greet(args.name))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
