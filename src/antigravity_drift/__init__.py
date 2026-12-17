"""Antigravity Drift — a 100-sector zero-gravity Python puzzle game with Daily Challenges."""

from .daily import (
    DailyStreakState,
    effective_streak,
    generate_daily_level,
    record_daily_completion,
)
from .game import Direction, GameState, MoveOutcome, get_level, solve_level
from .levels import LEVELS, LevelDefinition

__all__ = [
    "DailyStreakState",
    "Direction",
    "GameState",
    "LEVELS",
    "LevelDefinition",
    "MoveOutcome",
    "effective_streak",
    "generate_daily_level",
    "get_level",
    "record_daily_completion",
    "solve_level",
]
__version__ = "0.5.0"
