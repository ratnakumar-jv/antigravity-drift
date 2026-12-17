"""CLI entry point for Antigravity Drift."""

from __future__ import annotations

import argparse

from .cli import play_interactive, run_demo
from .daily import generate_daily_level
from .levels import LEVELS


def main(argv: list[str] | None = None) -> int:
    """Parse CLI arguments and launch Antigravity Drift (campaign or Daily Challenge)."""
    parser = argparse.ArgumentParser(
        prog="antigravity-drift",
        description="Antigravity Drift — a zero-gravity grid puzzle game in pure Python.",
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
        "--daily",
        action="store_true",
        help="Play today's procedural BFS-verified Daily Challenge sector.",
    )
    parser.add_argument(
        "--daily-date",
        metavar="YYYY-MM-DD",
        help="Generate the Daily Challenge for a specific ISO date (implies --daily).",
    )
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Auto-play the BFS-optimal solution for the chosen sector or Daily Challenge.",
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
    args = parser.parse_args(argv)

    if args.list_levels:
        print("Antigravity Drift — Playable Sectors:")
        for lvl in LEVELS:
            print(f"  {lvl.number}. {lvl.name} (Par {lvl.par}) — {lvl.subtitle}")
        return 0

    if args.daily or args.daily_date:
        daily_lvl = generate_daily_level(args.daily_date)
        if args.demo:
            return run_demo(
                level=daily_lvl,
                use_color=not args.no_color,
            )
        return play_interactive(
            daily_level=daily_lvl,
            use_color=False if args.no_color else None,
        )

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
