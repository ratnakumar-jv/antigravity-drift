"""Antigravity Drift — a zero-gravity Python puzzle game."""

from .game import Direction, GameState, MoveOutcome, get_level, solve_level
from .levels import LEVELS, LevelDefinition
from .main import greet

__all__ = [
    "Direction",
    "GameState",
    "LEVELS",
    "LevelDefinition",
    "MoveOutcome",
    "get_level",
    "greet",
    "solve_level",
]
__version__ = "0.2.0"
