# Antigravity Drift (`antigravity-test-project`)

A zero-gravity grid puzzle game written in pure standard-library Python—complete with 5 escalating sectors, magnetic clamps, plasma hazards, star ratings, undo/restart history, and a built-in Breadth-First Search (BFS) optimal-path solver for live hints and auto-demo mode.

## How to Play

In zero gravity, firing your thrusters (`W` / `A` / `S` / `D`) sends your drift-bot (`@`) gliding in a straight line until you hit a hull wall (`#`) or engage a magnetic clamp (`+`).

- **Collect every energy core (`*`)** to unlock the airlock (`E`).
- **Avoid plasma vents (`X`)**—gliding into one zaps your ship (press `U` to undo or `R` to restart).
- **Beat or match Par** for a 3-star rating (`***`).
- **Stuck?** Press `H` to ask the built-in BFS nav computer for the exact next optimal move.

### Tile Legend

| Tile | Meaning |
| --- | --- |
| `@` | Drift-Bot (you) |
| `*` | Energy Core (collect all to unlock `E`) |
| `+` | Magnetic Clamp (stops your glide mid-corridor) |
| `X` | Plasma Vent (hazard) |
| `E` | Airlock Exit (dock here once unlocked) |
| `#` | Hull Wall |

## Quick Start

Play interactively in your terminal (zero external dependencies):

```bash
PYTHONPATH=src python3 -m antigravity_test_project
```

List all 5 sectors:

```bash
PYTHONPATH=src python3 -m antigravity_test_project --list-levels
```

Watch the BFS solver auto-play a sector:

```bash
PYTHONPATH=src python3 -m antigravity_test_project --demo --level 3
```

Start on a specific sector:

```bash
PYTHONPATH=src python3 -m antigravity_test_project --level 4
```

## Project Structure

```text
antigravity-test-project/
├── pyproject.toml
├── src/
│   └── antigravity_test_project/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py        # ANSI renderer, interactive loop, auto-demo
│       ├── game.py       # Zero-G physics engine and BFS optimal solver
│       ├── levels.py     # 5 BFS-verified puzzle sectors
│       └── main.py       # CLI argument parser and entry point
└── tests/
    ├── test_game.py      # Engine, physics, CLI, and level solvability tests
    └── test_main.py      # CLI flag tests
```

## Running Tests

```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
```
