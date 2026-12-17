"""Deterministic date-seeded Daily Challenge generator and streak logic."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

from .game import GameState, solve_level
from .levels import LevelDefinition

DAILY_ROWS = 9
DAILY_COLS = 12


def _imul32(a: int, b: int) -> int:
    return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF


def _fnv1a_32(text: str) -> int:
    h = 0x811C9DC5
    for byte in text.encode("ascii"):
        h ^= byte
        h = _imul32(h, 0x01000193)
    return h & 0xFFFFFFFF


class Mulberry32:
    """Exact 32-bit unsigned Mulberry32 PRNG mirrored identically in docs/daily.js."""

    def __init__(self, seed: int) -> None:
        self.state = seed & 0xFFFFFFFF

    def next_uint32(self) -> int:
        self.state = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.state
        t = _imul32(t ^ (t >> 15), t | 1)
        t = (t ^ ((t + _imul32(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return (t ^ (t >> 14)) & 0xFFFFFFFF

    def rand_int(self, bound: int) -> int:
        return self.next_uint32() % bound


def normalize_date_str(date_str: str | None = None) -> str:
    """Validate or default a YYYY-MM-DD date string."""
    if date_str is None:
        return date.today().isoformat()
    parsed = date.fromisoformat(date_str)
    return parsed.isoformat()


def generate_daily_level(date_str: str | None = None) -> LevelDefinition:
    """Procedurally generate a deterministic, BFS-verified Daily Challenge sector."""
    iso_date = normalize_date_str(date_str)
    seed = _fnv1a_32(f"antigravity-daily:{iso_date}")
    rng = Mulberry32(seed)

    rows, cols = DAILY_ROWS, DAILY_COLS
    corner_variant = seed % 4
    if corner_variant == 0:
        start_pos, exit_pos = (1, 1), (rows - 2, cols - 2)
    elif corner_variant == 1:
        start_pos, exit_pos = (1, cols - 2), (rows - 2, 1)
    elif corner_variant == 2:
        start_pos, exit_pos = (rows - 2, 1), (1, cols - 2)
    else:
        start_pos, exit_pos = (rows - 2, cols - 2), (1, 1)

    base_inner = [
        (r, c)
        for r in range(1, rows - 1)
        for c in range(1, cols - 1)
        if (r, c) != start_pos and (r, c) != exit_pos
    ]
    tile_plan = (
        ("O", 2),
        ("#", 14),
        ("X", 5),
        ("+", 4),
        ("*", 3),
    )
    need = sum(cnt for _, cnt in tile_plan)

    for attempt in range(2000):
        pool = list(base_inner)
        chosen: list[tuple[int, int]] = []
        for _ in range(need):
            idx = rng.rand_int(len(pool))
            chosen.append(pool[idx])
            pool[idx] = pool[-1]
            pool.pop()

        grid = [
            list("#" * cols if r in (0, rows - 1) else "#" + "." * (cols - 2) + "#")
            for r in range(rows)
        ]
        grid[start_pos[0]][start_pos[1]] = "@"
        grid[exit_pos[0]][exit_pos[1]] = "E"

        cursor = 0
        for ch, cnt in tile_plan:
            for _ in range(cnt):
                r, c = chosen[cursor]
                cursor += 1
                grid[r][c] = ch

        grid_tuple = tuple("".join(row) for row in grid)
        candidate = LevelDefinition(
            number=0,
            name=f"Daily Drift · {iso_date}",
            subtitle="Daily procedural orbital sector — solve at Par to build your streak.",
            par=0,
            grid=grid_tuple,
        )
        sol = solve_level(candidate)
        if not sol:
            continue

        min_par = 9 if attempt < 1200 else 6
        max_par = 17 if attempt < 1200 else 22
        if not (min_par <= len(sol) <= max_par):
            continue

        # Verify wormhole is genuinely used on the optimal path.
        st = GameState(candidate)
        warped = any(st.move(d).warped for d in sol)
        if not warped and attempt < 1200:
            continue

        return LevelDefinition(
            number=0,
            name=candidate.name,
            subtitle=candidate.subtitle,
            par=len(sol),
            grid=grid_tuple,
        )

    raise RuntimeError(f"Could not generate daily challenge for {iso_date}")


@dataclass(frozen=True)
class DailyStreakState:
    """Tracks consecutive daily challenge completions."""

    streak: int = 0
    best_streak: int = 0
    last_completed_date: str | None = None


def effective_streak(state: DailyStreakState, today_str: str) -> int:
    """Return active streak as of today (0 if yesterday and today were both missed)."""
    if not state.last_completed_date:
        return 0
    today = date.fromisoformat(today_str)
    last = date.fromisoformat(state.last_completed_date)
    if last == today or last == today - timedelta(days=1):
        return state.streak
    return 0


def record_daily_completion(state: DailyStreakState, completed_date: str) -> DailyStreakState:
    """Update streak state when the player completes a Daily Challenge date."""
    today = date.fromisoformat(completed_date)
    if state.last_completed_date == completed_date:
        return state

    if state.last_completed_date:
        last = date.fromisoformat(state.last_completed_date)
        if last == today - timedelta(days=1):
            new_streak = state.streak + 1
        elif last > today:
            # Ignore retroactive completions of past dates for active streak count.
            return state
        else:
            new_streak = 1
    else:
        new_streak = 1

    return DailyStreakState(
        streak=new_streak,
        best_streak=max(state.best_streak, new_streak),
        last_completed_date=completed_date,
    )
