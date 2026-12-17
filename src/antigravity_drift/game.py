"""Core zero-gravity game engine and BFS optimal-path solver."""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from enum import Enum

from .levels import LEVELS, LevelDefinition

Position = tuple[int, int]


class Direction(Enum):
    """Cardinal thrust directions."""

    UP = (-1, 0, "UP", "W")
    DOWN = (1, 0, "DOWN", "S")
    LEFT = (0, -1, "LEFT", "A")
    RIGHT = (0, 1, "RIGHT", "D")

    @property
    def dr(self) -> int:
        return self.value[0]

    @property
    def dc(self) -> int:
        return self.value[1]

    @property
    def label(self) -> str:
        return self.value[2]

    @property
    def key(self) -> str:
        return self.value[3]

    @classmethod
    def parse(cls, raw: str) -> Direction | None:
        """Parse user input such as 'w', 'up', or 'n' into a Direction."""
        token = raw.strip().lower()
        mapping = {
            "w": cls.UP,
            "up": cls.UP,
            "n": cls.UP,
            "north": cls.UP,
            "s": cls.DOWN,
            "down": cls.DOWN,
            "south": cls.DOWN,
            "a": cls.LEFT,
            "left": cls.LEFT,
            "west": cls.LEFT,
            "d": cls.RIGHT,
            "right": cls.RIGHT,
            "east": cls.RIGHT,
        }
        return mapping.get(token)


@dataclass(frozen=True)
class MoveOutcome:
    """Result of executing a single zero-G thrust."""

    moved: bool
    status: str  # "playing" | "won" | "crashed"
    path: tuple[Position, ...]
    collected_this_move: tuple[Position, ...]
    warped: bool
    message: str


@dataclass(frozen=True)
class _Snapshot:
    position: Position
    collected_cores: frozenset[Position]
    moves: int
    status: str


class GameState:
    """Mutable state for an active Antigravity Drift sector."""

    def __init__(self, level: LevelDefinition) -> None:
        self.level = level
        self.rows = len(level.grid)
        self.cols = len(level.grid[0]) if self.rows else 0

        self.walls: set[Position] = set()
        self.hazards: set[Position] = set()
        self.clamps: set[Position] = set()
        self.all_cores: set[Position] = set()
        wormhole_list: list[Position] = []
        self.start: Position | None = None
        self.exit_pos: Position | None = None

        for r, row in enumerate(level.grid):
            if len(row) != self.cols:
                raise ValueError(f"Level {level.number} has non-rectangular grid.")
            for c, ch in enumerate(row):
                pos = (r, c)
                if ch == "#":
                    self.walls.add(pos)
                elif ch == "@":
                    self.start = pos
                elif ch == "*":
                    self.all_cores.add(pos)
                elif ch == "X":
                    self.hazards.add(pos)
                elif ch == "+":
                    self.clamps.add(pos)
                elif ch == "O":
                    wormhole_list.append(pos)
                elif ch == "E":
                    self.exit_pos = pos
                elif ch != ".":
                    raise ValueError(f"Unknown tile {ch!r} in level {level.number}.")

        if self.start is None or self.exit_pos is None:
            raise ValueError(f"Level {level.number} must define '@' start and 'E' exit.")

        if len(wormhole_list) not in (0, 2):
            raise ValueError(
                f"Level {level.number} must define either 0 or 2 'O' wormhole tiles."
            )

        self.wormholes: dict[Position, Position] = {}
        if len(wormhole_list) == 2:
            w1, w2 = wormhole_list
            self.wormholes[w1] = w2
            self.wormholes[w2] = w1

        self.position: Position = self.start
        self.collected_cores: set[Position] = set()
        self.moves: int = 0
        self.status: str = "playing"
        self.last_path: tuple[Position, ...] = (self.start,)
        self._history: list[_Snapshot] = []

    @property
    def remaining_cores(self) -> int:
        return len(self.all_cores) - len(self.collected_cores)

    @property
    def exit_unlocked(self) -> bool:
        return self.remaining_cores == 0

    def stars(self) -> int:
        """Compute 1-3 star rating once the sector is won."""
        if self.status != "won":
            return 0
        if self.moves <= self.level.par:
            return 3
        if self.moves <= self.level.par + 2:
            return 2
        return 1

    def restart(self) -> None:
        """Reset the sector back to its initial state."""
        assert self.start is not None
        self.position = self.start
        self.collected_cores = set()
        self.moves = 0
        self.status = "playing"
        self.last_path = (self.start,)
        self._history.clear()

    def undo(self) -> bool:
        """Revert the most recent move. Returns False if nothing to undo."""
        if not self._history:
            return False
        snap = self._history.pop()
        self.position = snap.position
        self.collected_cores = set(snap.collected_cores)
        self.moves = snap.moves
        self.status = snap.status
        self.last_path = (self.position,)
        return True

    def _simulate_glide(
        self,
        start_pos: Position,
        collected: frozenset[Position],
        direction: Direction,
    ) -> tuple[
        Position,
        frozenset[Position],
        str,
        tuple[Position, ...],
        tuple[Position, ...],
        bool,
    ]:
        """Pure physics simulation of a single zero-G thrust (including wormhole warps)."""
        r, c = start_pos
        path: list[Position] = [start_pos]
        cur_collected = set(collected)
        newly_collected: list[Position] = []
        status = "playing"
        warped = False

        while True:
            nr, nc = r + direction.dr, c + direction.dc
            nxt = (nr, nc)
            if not (0 <= nr < self.rows and 0 <= nc < self.cols) or nxt in self.walls:
                break

            r, c = nr, nc
            path.append(nxt)

            if nxt in self.hazards:
                status = "crashed"
                break

            if nxt in self.all_cores and nxt not in cur_collected:
                cur_collected.add(nxt)
                newly_collected.append(nxt)

            if nxt == self.exit_pos and len(cur_collected) == len(self.all_cores):
                status = "won"
                break

            if nxt in self.clamps:
                break

            if nxt in self.wormholes and not warped:
                warped = True
                dest = self.wormholes[nxt]
                r, c = dest
                path.append(dest)

        return (
            (r, c),
            frozenset(cur_collected),
            status,
            tuple(path),
            tuple(newly_collected),
            warped,
        )

    def move(self, direction: Direction) -> MoveOutcome:
        """Thrust in a direction until blocked, clamped, zapped, or docked."""
        if self.status != "playing":
            return MoveOutcome(
                moved=False,
                status=self.status,
                path=(self.position,),
                collected_this_move=(),
                warped=False,
                message="Sector already ended. Press R to restart or U to undo.",
            )

        (
            new_pos,
            new_collected,
            new_status,
            path,
            newly_collected,
            warped,
        ) = self._simulate_glide(
            self.position,
            frozenset(self.collected_cores),
            direction,
        )

        if new_pos == self.position and new_status == "playing" and not warped:
            return MoveOutcome(
                moved=False,
                status="playing",
                path=(self.position,),
                collected_this_move=(),
                warped=False,
                message=f"Blocked by hull to the {direction.label.lower()}!",
            )

        self._history.append(
            _Snapshot(
                position=self.position,
                collected_cores=frozenset(self.collected_cores),
                moves=self.moves,
                status=self.status,
            )
        )

        self.position = new_pos
        self.collected_cores = set(new_collected)
        self.moves += 1
        self.status = new_status
        self.last_path = path

        if new_status == "crashed":
            msg = "Zapped by plasma vent! Press U to undo or R to restart."
        elif new_status == "won":
            stars = "*" * self.stars()
            msg = f"Airlock docked in {self.moves} moves! Rating: [{stars}]"
        elif newly_collected:
            count = len(newly_collected)
            noun = "core" if count == 1 else "cores"
            prefix = "Warped through wormhole and collected" if warped else "Collected"
            if self.exit_unlocked:
                msg = f"{prefix} {count} {noun}! All cores online — Airlock E unlocked!"
            else:
                msg = f"{prefix} {count} {noun}! {self.remaining_cores} remaining."
        elif new_pos in self.clamps:
            msg = "Warped and engaged magnetic clamp." if warped else "Magnetic clamp engaged."
        elif warped:
            msg = f"Warped through wormhole drifting {direction.label.lower()}!"
        else:
            msg = f"Drifted {len(path) - 1} cells {direction.label.lower()}."

        return MoveOutcome(
            moved=True,
            status=new_status,
            path=path,
            collected_this_move=newly_collected,
            warped=warped,
            message=msg,
        )

    def hint(self) -> list[Direction] | None:
        """Compute the shortest winning sequence of thrusts from the current state."""
        if self.status != "playing":
            return None
        return solve_from(self, self.position, frozenset(self.collected_cores))


def solve_from(
    state: GameState,
    start_pos: Position,
    collected: frozenset[Position],
) -> list[Direction] | None:
    """Find a shortest winning move sequence using Breadth-First Search."""
    initial = (start_pos, collected)
    queue: deque[tuple[Position, frozenset[Position], list[Direction]]] = deque(
        [(start_pos, collected, [])]
    )
    visited: set[tuple[Position, frozenset[Position]]] = {initial}

    while queue:
        pos, cores, path = queue.popleft()
        for direction in Direction:
            nxt_pos, nxt_cores, status, _, _, _ = state._simulate_glide(pos, cores, direction)
            if status == "crashed":
                continue
            nxt_path = [*path, direction]
            if status == "won":
                return nxt_path
            key = (nxt_pos, nxt_cores)
            if key not in visited:
                visited.add(key)
                queue.append((nxt_pos, nxt_cores, nxt_path))
    return None


def solve_level(level: LevelDefinition) -> list[Direction] | None:
    """Return the shortest winning path for a level, or None if unsolvable."""
    game = GameState(level)
    return game.hint()


def get_level(number: int) -> LevelDefinition:
    """Look up a 1-indexed level definition."""
    for lvl in LEVELS:
        if lvl.number == number:
            return lvl
    raise ValueError(f"Invalid level {number}. Choose between 1 and {len(LEVELS)}.")
