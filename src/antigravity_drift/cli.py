"""Terminal renderer and interactive CLI for Antigravity Drift."""

from __future__ import annotations

import sys
import time
from typing import Callable, TextIO

from .game import Direction, GameState, get_level, solve_level
from .levels import LEVELS, LevelDefinition

RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[2m"
CYAN = "\033[96m"
YELLOW = "\033[93m"
RED = "\033[91m"
GREEN = "\033[92m"
BLUE = "\033[94m"
MAGENTA = "\033[95m"
GRAY = "\033[90m"


def _paint(text: str, code: str, use_color: bool) -> str:
    return f"{code}{text}{RESET}" if use_color else text


def render_board(state: GameState, *, use_color: bool = True) -> str:
    """Render the current sector grid, HUD, and legend as text."""
    lines: list[str] = []
    lvl = state.level
    if lvl.number == 0:
        header = f"Daily Challenge: {lvl.name}"
    else:
        header = f"Sector {lvl.number}/{len(LEVELS)}: {lvl.name}"
    lines.append(_paint(header, BOLD + CYAN, use_color))
    lines.append(_paint(lvl.subtitle, DIM, use_color))

    collected = len(state.collected_cores)
    total = len(state.all_cores)
    exit_label = "UNLOCKED" if state.exit_unlocked else "LOCKED"
    hud = (
        f"Moves: {state.moves} (Par {lvl.par})  |  "
        f"Cores: {collected}/{total}  |  "
        f"Airlock: {exit_label}"
    )
    lines.append(hud)
    lines.append("")

    trail = set(state.last_path[:-1])

    for r in range(state.rows):
        row_cells: list[str] = []
        for c in range(state.cols):
            pos = (r, c)
            if pos == state.position:
                glyph = "!" if state.status == "crashed" else "@"
                color = BOLD + RED if state.status == "crashed" else BOLD + CYAN
                row_cells.append(_paint(glyph, color, use_color))
            elif pos in state.walls:
                row_cells.append(_paint("#", GRAY, use_color))
            elif pos in state.hazards:
                row_cells.append(_paint("X", BOLD + RED, use_color))
            elif pos in state.all_cores and pos not in state.collected_cores:
                row_cells.append(_paint("*", BOLD + YELLOW, use_color))
            elif pos == state.exit_pos:
                exit_color = BOLD + GREEN if state.exit_unlocked else MAGENTA
                row_cells.append(_paint("E", exit_color, use_color))
            elif pos in state.clamps:
                row_cells.append(_paint("+", BOLD + BLUE, use_color))
            elif pos in state.wormholes:
                row_cells.append(_paint("O", BOLD + MAGENTA, use_color))
            elif pos in trail:
                row_cells.append(_paint("·", CYAN, use_color))
            else:
                row_cells.append(_paint(".", DIM, use_color))
        lines.append(" ".join(row_cells))

    lines.append("")
    lines.append(
        "Legend: @ Bot  * Core  + Clamp  O Wormhole  X Plasma  E Airlock  # Hull"
    )
    return "\n".join(lines)


def run_demo(
    level_number: int = 1,
    *,
    level: LevelDefinition | None = None,
    use_color: bool = False,
    delay: float = 0.0,
    out: TextIO | None = None,
) -> int:
    """Auto-play the optimal BFS solution for a sector or Daily Challenge."""
    stream = out or sys.stdout
    lvl = level if level is not None else get_level(level_number)
    solution = solve_level(lvl)
    if solution is None:
        print(f"No solution found for {lvl.name}.", file=stream)
        return 1

    state = GameState(lvl)
    label = lvl.name if lvl.number == 0 else f"Sector {lvl.number} ({lvl.name})"
    print(f"=== Auto-Demo: {label} ===", file=stream)
    print(f"Optimal path ({len(solution)} moves): {' -> '.join(d.label for d in solution)}", file=stream)
    print("", file=stream)
    print(render_board(state, use_color=use_color), file=stream)

    for step, direction in enumerate(solution, start=1):
        if delay > 0:
            time.sleep(delay)
        outcome = state.move(direction)
        print("", file=stream)
        print(f"Step {step}: Thrust {direction.label} ({direction.key}) — {outcome.message}", file=stream)
        print(render_board(state, use_color=use_color), file=stream)

    return 0


def play_interactive(
    start_level: int = 1,
    *,
    daily_level: LevelDefinition | None = None,
    use_color: bool | None = None,
    input_fn: Callable[[str], str] = input,
    out: TextIO | None = None,
) -> int:
    """Run the interactive terminal campaign or Daily Challenge loop."""
    stream = out or sys.stdout
    color_enabled = stream.isatty() if use_color is None else use_color

    is_daily = daily_level is not None
    level_num = 0 if is_daily else start_level
    state = GameState(daily_level if daily_level is not None else get_level(level_num))
    status_msg = "Thrust with W/A/S/D. Type H for a hint, U to undo, R to restart, Q to quit."
    total_stars = 0
    cleared: set[int] = set()

    print(_paint("=== ANTIGRAVITY DRIFT ===", BOLD + CYAN, color_enabled), file=stream)

    while True:
        print("", file=stream)
        print(render_board(state, use_color=color_enabled), file=stream)
        print(f"> {status_msg}", file=stream)

        if state.status == "won":
            if is_daily:
                prompt = "Daily Challenge complete! | [R] Replay | [Q] Quit > "
            else:
                if level_num not in cleared:
                    cleared.add(level_num)
                    total_stars += state.stars()
                if level_num < len(LEVELS):
                    prompt = "[Enter] Next sector | [R] Replay | [Q] Quit > "
                else:
                    prompt = f"Campaign complete! Stars: {total_stars}/{len(LEVELS) * 3} | [R] Replay | [Q] Quit > "
        else:
            prompt = "[W/A/S/D] Thrust | [H] Hint | [U] Undo | [R] Restart | [Q] Quit > "

        try:
            raw = input_fn(prompt)
        except EOFError:
            print("\nExiting Antigravity Drift.", file=stream)
            return 0

        cmd = raw.strip().lower()

        if state.status == "won" and cmd == "":
            if not is_daily and level_num < len(LEVELS):
                level_num += 1
                state = GameState(get_level(level_num))
                status_msg = f"Entered Sector {level_num}: {state.level.name}."
                continue
            return 0

        if cmd in ("q", "quit", "exit"):
            print("Safe travels, pilot!", file=stream)
            return 0

        if cmd in ("r", "restart", "reset"):
            state.restart()
            status_msg = "Sector reset."
            continue

        if cmd in ("u", "undo"):
            if state.undo():
                status_msg = "Reverted last thrust."
            else:
                status_msg = "Nothing to undo."
            continue

        if cmd in ("h", "hint"):
            plan = state.hint()
            if plan:
                nxt = plan[0]
                status_msg = (
                    f"Nav computer suggests: {nxt.label} ({nxt.key}) "
                    f"[{len(plan)} move{'s' if len(plan) != 1 else ''} to dock]."
                )
            else:
                status_msg = "No winning path from here — press U to undo or R to restart."
            continue

        if not is_daily and cmd.startswith("level "):
            parts = cmd.split()
            if len(parts) == 2 and parts[1].isdigit():
                target = int(parts[1])
                if 1 <= target <= len(LEVELS):
                    level_num = target
                    state = GameState(get_level(level_num))
                    status_msg = f"Warped to Sector {level_num}: {state.level.name}."
                    continue
            status_msg = f"Choose a sector between 1 and {len(LEVELS)}."
            continue

        direction = Direction.parse(cmd)
        if direction is not None:
            outcome = state.move(direction)
            status_msg = outcome.message
            continue

        status_msg = "Unknown command. Use W/A/S/D, H (hint), U (undo), R (restart), or Q (quit)."
