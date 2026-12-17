"""CLI entry point for Antigravity Drift and starter utilities."""

from __future__ import annotations

import argparse

from .cli import play_interactive, run_demo
from .levels import LEVELS


def greet(name: str = "world") -> str:
    """Return a friendly greeting message."""
    cleaned = name.strip() or "world"
    return f"Hello, {cleaned}!"


def main(argv: list[str] | None = None) -> int:
    """Parse CLI arguments and launch Antigravity Drift (or demo/list mode)."""
    parser = argparse.ArgumentParser(
        prog="antigravity-drift",
        description="Antigravity Drift — a zero-gravity grid puzzle game in Python.",
    )
    parser.add_argument(
        "--level",
        type=int,
        default=1,
        choices=range(1, len(LEVELS) + 1),
        metavar=f"1..{len(LEVELS)}",
        help=f"Starting sector number (1-{len(LEVELS)}, default: 1)",
    )
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Auto-play the BFS-optimal solution for the chosen sector.",
    )
    parser.add_argument(
        "--list-levels",
        action="store_true",
        help="List all playable sectors with par move counts and exit.",
    )
    parser.add_argument(
        "--no-color",
        action="store_true",
        help="Disable ANSI color output.",
    )
    parser.add_argument(
        "--greet",
        metavar="NAME",
        help="Print a quick greeting instead of launching the game.",
    )
    args = parser.parse_args(argv)

    if args.greet is not None:
        print(greet(args.greet))
        return 0

    if args.list_levels:
        print("Antigravity Drift — Playable Sectors:")
        for lvl in LEVELS:
            print(f"  {lvl.number}. {lvl.name} (Par {lvl.par}) — {lvl.subtitle}")
        return 0

    if args.demo:
        return run_demo(
            level_number=args.level,
            use_color=not args.no_color,
        )

    return play_interactive(
        start_level=args.level,
        use_color=False if args.no_color else None,
    )


if __name__ == "__main__":
    raise SystemExit(main())
