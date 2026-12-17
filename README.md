# Antigravity Drift

[![Play Now](https://img.shields.io/badge/▶_Play_Now-Antigravity_Drift-22d3ee?style=for-the-badge)](https://ratnakumar-jv.github.io/antigravity-drift/)

**[▶ Play Antigravity Drift directly in your browser](https://ratnakumar-jv.github.io/antigravity-drift/)** — no installation required!

A zero-gravity grid puzzle game playable both **in the browser** and as a **pure standard-library Python CLI**—featuring **100 BFS-verified sectors across 5 themed zones** (300 total stars), a **procedural Daily Challenge with streak tracking**, **speedrun timers with saved best times**, **Ghost Replay** of optimal BFS Par paths, thruster particle FX, plasma screen shake, and glowing core pickup bursts.

## Highlights

- **Daily Challenge & Streak:** A new deterministic, BFS-verified orbital sector generated from today's date (identical across web and Python CLI) with consecutive-day streak tracking.
- **Speedrun Timer & Best Times:** Live precision timer (`0.00s`) per sector with saved personal best times displayed alongside star ratings.
- **Ghost Replay (`G`):** Watch a translucent ghost bot animate the optimal BFS Par path right on the board to learn tricky rebounds and wormhole warps without losing your progress.
- **Visual Polish:** Canvas thruster particle trails, glowing amber core pickup bursts, teal wormhole warp rings, and screen shake on plasma hits.

## Campaign Zones (100 Sectors)

- **Zone I (1–20): Orbital Dockyard** — Zero-G rebounds, magnetic clamps, plasma lanes, and first wormholes
- **Zone II (21–40): Asteroid Belt** — Dense hull corridors and split-chamber warps
- **Zone III (41–60): Plasma Foundry** — High-hazard plasma gauntlets and precision clamp pivots
- **Zone IV (61–80): Quantum Relay** — Multi-warp momentum loops and four-core vaults
- **Zone V (81–100): Singularity Horizon** — Master endgame sectors culminating in **Sector 100: Singularity Apex**

## How to Play

In zero gravity, firing your thrusters (`W` / `A` / `S` / `D` or Arrow keys) sends your drift-bot (`@`) gliding in a straight line until you hit a hull wall (`#`) or engage a magnetic clamp (`+`).

- **Collect every energy core (`*`)** to unlock the airlock (`E`).
- **Warp through linked wormholes (`O`)** to teleport across sealed bulkheads while preserving your drift direction.
- **Avoid plasma vents (`X`)**—gliding into one zaps your ship (press `U` to undo or `R` to restart).
- **Beat or match Par** for a 3-star rating (`***`) and set a personal best time.
- **Stuck?** Press `H` for a single optimal move hint, or `G` to watch the full **Ghost Replay**.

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

Play today's **Daily Challenge** in your terminal:

```bash
PYTHONPATH=src python3 -m antigravity_drift --daily
```

Auto-play today's Daily Challenge (or a specific date):

```bash
PYTHONPATH=src python3 -m antigravity_drift --daily-date 2026-12-17 --demo
```

List all 100 campaign sectors or auto-play any sector (1–100):

```bash
PYTHONPATH=src python3 -m antigravity_drift --list-levels
PYTHONPATH=src python3 -m antigravity_drift --demo --level 100
```

## Project Structure

```text
antigravity-drift/
├── docs/
│   ├── index.html          # Standalone browser version (GitHub Pages)
│   ├── styles.css          # Right-side 100-sector panel, FX & shake animations
│   ├── levels.js           # 100 BFS-verified sectors
│   ├── daily.js            # Date-seeded procedural Daily Challenge & streak logic
│   └── game.js             # Zero-G engine, canvas particles, timer, Ghost Replay
├── pyproject.toml
├── src/
│   └── antigravity_drift/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py          # ANSI renderer, interactive loop, auto-demo
│       ├── daily.py        # Deterministic Daily Challenge generator & streak helpers
│       ├── game.py         # Zero-G physics, wormholes, and BFS solver
│       ├── levels.py       # Level loader
│       ├── levels_data.json# 100 BFS-verified puzzle sectors
│       └── main.py         # CLI argument parser and entry point
└── tests/
    ├── test_daily.py       # Daily Challenge, streak, and Python/JS parity tests
    ├── test_game.py        # Engine, wormhole, parity, and 100-level tests
    └── test_main.py        # CLI flag tests (campaign + --daily)
```

## Running Tests

```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
```
