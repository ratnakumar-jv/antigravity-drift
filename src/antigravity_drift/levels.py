"""Handcrafted and BFS-verified zero-gravity puzzle sectors for Antigravity Drift."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class LevelDefinition:
    """Blueprint for a single Antigravity Drift sector."""

    number: int
    name: str
    subtitle: str
    par: int
    grid: tuple[str, ...]


LEVELS: tuple[LevelDefinition, ...] = (
    LevelDefinition(
        number=1,
        name="Docking Bay Alpha",
        subtitle="Learn zero-G inertia: you glide until you hit a hull wall.",
        par=4,
        grid=(
            "#########",
            "#@....*.#",
            "#..#....#",
            "#.....#.#",
            "#.#.....#",
            "#*.....E#",
            "#########",
        ),
    ),
    LevelDefinition(
        number=2,
        name="Magnetic Clamps",
        subtitle="Magnetic '+' clamps halt your drift mid-corridor.",
        par=6,
        grid=(
            "##########",
            "#@..+....#",
            "#..#....*#",
            "#...X.#..#",
            "#*..+....#",
            "#..#...E.#",
            "##########",
        ),
    ),
    LevelDefinition(
        number=3,
        name="Plasma Corridor",
        subtitle="Weave around 'X' plasma vents using hull rebounds and clamps.",
        par=8,
        grid=(
            "###########",
            "#@X..X#XX*#",
            "#...#...#.#",
            "##......+.#",
            "#.###.....#",
            "##...+..*E#",
            "###########",
        ),
    ),
    LevelDefinition(
        number=4,
        name="Orbital Relay",
        subtitle="Collect all three energy cores across a tight bulkhead maze.",
        par=10,
        grid=(
            "###########",
            "#@.#X.##..#",
            "#X.....#X.#",
            "#..#..#...#",
            "#...X##X..#",
            "#**.+*.#..#",
            "#+...#.+.E#",
            "###########",
        ),
    ),
    LevelDefinition(
        number=5,
        name="Singularity Core",
        subtitle="Master momentum, magnetic clamps, and plasma fields to escape.",
        par=14,
        grid=(
            "############",
            "#@........+#",
            "#*##X.*.X#+#",
            "#..X.#.....#",
            "#.#.##..#..#",
            "#.X#X.X.*+.#",
            "##..#..#..E#",
            "############",
        ),
    ),
)
