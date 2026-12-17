# Antigravity Drift

[![Play Now](https://img.shields.io/badge/▶_Play_Now-Antigravity_Drift-22d3ee?style=for-the-badge)](https://ratnakumar-jv.github.io/antigravity-drift/)

**[▶ Play Antigravity Drift directly in your browser](https://ratnakumar-jv.github.io/antigravity-drift/)** — no installation required!

A zero-gravity grid puzzle game playable both **in the browser** and as a **pure standard-library Python CLI**—complete with **15 escalating sectors**, magnetic clamps, momentum-preserving quantum wormholes, plasma hazards, star ratings, undo/restart history, and a built-in Breadth-First Search (BFS) optimal-path solver for live hints and auto-demo mode.

## How to Play

In zero gravity, firing your thrusters (`W` / `A` / `S` / `D` or Arrow keys) sends your drift-bot (`@`) gliding in a straight line until you hit a hull wall (`#`) or engage a magnetic clamp (`+`).

- **Collect every energy core (`*`)** to unlock the airlock (`E`).
- **Warp through linked wormholes (`O`)** to teleport across sealed bulkheads while preserving your drift direction.
- **Avoid plasma vents (`X`)**—gliding into one zaps your ship (press `U` to undo or `R` to restart).
- **Beat or match Par** for a 3-star rating (`***`).
- **Stuck?** Press `H` to ask the built-in BFS nav computer for the exact next optimal move.

### Tile Legend

| Tile | Meaning |
| --- | --- |
| `@` | Drift-Bot (you) |
| `*` | Energy Core (collect all to unlock `E`) |
| `+` | Magnetic Clamp (stops your glide mid-corridor) |
| `O` | Wormhole (warps to its paired `O` while keeping momentum) |
| `X` | Plasma Vent (hazard) |
| `E` | Airlock Exit (dock here once unlocked) |
| `#` | Hull Wall |

## Play in Terminal (Python CLI)

Run interactively with zero external dependencies:

```bash
PYTHONPATH=src python3 -m antigravity_drift
```

List all 15 sectors:

```bash
PYTHONPATH=src python3 -m antigravity_drift --list-levels
```

Watch the BFS solver auto-play any sector (1–15):

```bash
PYTHONPATH=src python3 -m antigravity_drift --demo --level 10
```

Start on a specific sector:

```bash
PYTHONPATH=src python3 -m antigravity_drift --level 6
```

## Project Structure

```text
antigravity-drift/
├── docs/
│   ├── index.html        # Standalone browser version (GitHub Pages)
│   ├── styles.css
│   └── game.js
├── pyproject.toml
├── src/
│   └── antigravity_drift/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py        # ANSI renderer, interactive loop, auto-demo
│       ├── game.py       # Zero-G physics, wormholes, and BFS optimal solver
│       ├── levels.py     # 15 BFS-verified puzzle sectors
│       └── main.py       # CLI argument parser and entry point
└── tests/
    ├── test_game.py      # Engine, wormhole, parity, and level solvability tests
    └── test_main.py      # CLI flag tests
```

## Running Tests

```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
```
