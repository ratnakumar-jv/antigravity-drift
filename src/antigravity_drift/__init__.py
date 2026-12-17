"""Antigravity Drift — a zero-gravity Python puzzle game."""

from .game import Direction, GameState, MoveOutcome, get_level, solve_level
from .levels import LEVELS, LevelDefinition

__all__ = [
    "Direction",
    "GameState",
    "LEVELS",
    "LevelDefinition",
    "MoveOutcome",
    "get_level",
    "solve_level",
]
__version__ = "0.4.0"
