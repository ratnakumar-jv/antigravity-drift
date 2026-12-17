"""Handcrafted and BFS-verified zero-gravity puzzle sectors (1–100) for Antigravity Drift."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class LevelDefinition:
    """Blueprint for a single Antigravity Drift sector."""

    number: int
    name: str
    subtitle: str
    par: int
    grid: tuple[str, ...]


def _load_levels() -> tuple[LevelDefinition, ...]:
    data_path = Path(__file__).with_name("levels_data.json")
    raw = json.loads(data_path.read_text(encoding="utf-8"))
    return tuple(
        LevelDefinition(
            number=int(item["number"]),
            name=str(item["name"]),
            subtitle=str(item["subtitle"]),
            par=int(item["par"]),
            grid=tuple(item["grid"]),
        )
        for item in raw
    )


LEVELS: tuple[LevelDefinition, ...] = _load_levels()
