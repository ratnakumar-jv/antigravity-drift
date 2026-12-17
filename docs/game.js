(() => {
  "use strict";

  const LEVELS = [
    {
      number: 1,
      name: "Docking Bay Alpha",
      subtitle: "Learn zero-G inertia: you glide until you hit a hull wall.",
      par: 4,
      grid: [
        "#########",
        "#@....*.#",
        "#..#....#",
        "#.....#.#",
        "#.#.....#",
        "#*.....E#",
        "#########",
      ],
    },
    {
      number: 2,
      name: "Magnetic Clamps",
      subtitle: "Magnetic '+' clamps halt your drift mid-corridor.",
      par: 6,
      grid: [
        "##########",
        "#@..+....#",
        "#..#....*#",
        "#...X.#..#",
        "#*..+....#",
        "#..#...E.#",
        "##########",
      ],
    },
    {
      number: 3,
      name: "Plasma Corridor",
      subtitle: "Weave around 'X' plasma vents using hull rebounds and clamps.",
      par: 8,
      grid: [
        "###########",
        "#@X..X#XX*#",
        "#...#...#.#",
        "##......+.#",
        "#.###.....#",
        "##...+..*E#",
        "###########",
      ],
    },
    {
      number: 4,
      name: "Orbital Relay",
      subtitle: "Collect all three energy cores across a tight bulkhead maze.",
      par: 10,
      grid: [
        "###########",
        "#@.#X.##..#",
        "#X.....#X.#",
        "#..#..#...#",
        "#...X##X..#",
        "#**.+*.#..#",
        "#+...#.+.E#",
        "###########",
      ],
    },
    {
      number: 5,
      name: "Singularity Core",
      subtitle: "Master momentum, magnetic clamps, and plasma fields to escape.",
      par: 14,
      grid: [
        "############",
        "#@........+#",
        "#*##X.*.X#+#",
        "#..X.#.....#",
        "#.#.##..#..#",
        "#.X#X.X.*+.#",
        "##..#..#..E#",
        "############",
      ],
    },
    {
      number: 6,
      name: "Wormhole Gate",
      subtitle: "Enter an 'O' wormhole to warp across the station while keeping momentum.",
      par: 7,
      grid: [
        "##########",
        "#@...O...#",
        "#.X.X+..O#",
        "#.#*..#.*#",
        "##...###.#",
        "#..+..#.E#",
        "##########",
      ],
    },
    {
      number: 7,
      name: "Phase Shift",
      subtitle: "Use a wormhole jump to breach a sealed bulkhead lane.",
      par: 10,
      grid: [
        "###########",
        "#@O...#.#+#",
        "#....#.X#.#",
        "##..+..XX*#",
        "#.#*.#....#",
        "#..##O...E#",
        "###########",
      ],
    },
    {
      number: 8,
      name: "Gravity Well",
      subtitle: "Chain magnetic clamps and multi-warp rebounds around plasma vents.",
      par: 11,
      grid: [
        "###########",
        "#@..*X....#",
        "#.#X.##..X#",
        "#...+O.#..#",
        "#.*#O.+..+#",
        "##..X*#...#",
        "#.##.#...E#",
        "###########",
      ],
    },
    {
      number: 9,
      name: "Solar Flare",
      subtitle: "Thread narrow plasma shields using a precision wormhole drop.",
      par: 12,
      grid: [
        "###########",
        "#@.O......#",
        "##+.#X..+##",
        "#.#XO.#X*.#",
        "###.X..#.+#",
        "#..#X#..#.#",
        "#.**.....E#",
        "###########",
      ],
    },
    {
      number: 10,
      name: "Twin Bulkhead",
      subtitle: "Two sealed chambers linked only by a quantum wormhole conduit.",
      par: 13,
      grid: [
        "###########",
        "#@.O###.+*#",
        "#.*..#...O#",
        "#..*.#.#+.#",
        "#XX#.#....#",
        "#....#X..##",
        "#.+..##X.E#",
        "###########",
      ],
    },
    {
      number: 11,
      name: "Cryo Conduit",
      subtitle: "Loop through the wormhole four times to sweep every core.",
      par: 13,
      grid: [
        "############",
        "#@.#...#..X#",
        "#O....*....#",
        "#.#.#X#.+..#",
        "#..O#.+X..##",
        "#.#*#+.X...#",
        "#*##.X.##.E#",
        "############",
      ],
    },
    {
      number: 12,
      name: "Reactor Bypass",
      subtitle: "Navigate twin plasma corridors with surgical magnetic clamp stops.",
      par: 14,
      grid: [
        "############",
        "#@##X....#.#",
        "#.*OX.O.*..#",
        "#*...#++.###",
        "##....#..X.#",
        "##X#...X#.##",
        "#X.#.+....E#",
        "############",
      ],
    },
    {
      number: 13,
      name: "Event Horizon",
      subtitle: "Four energy cores guarded by dense plasma emitters.",
      par: 15,
      grid: [
        "############",
        "#@...*..O.##",
        "#.#+#.X.*###",
        "#..+.##...*#",
        "#.#...+##..#",
        "#....+..X.X#",
        "#.#.#.....O#",
        "#...X*X#X#E#",
        "############",
      ],
    },
    {
      number: 14,
      name: "Quantum Drift",
      subtitle: "High-velocity rebounds through an intricate four-core relay.",
      par: 17,
      grid: [
        "############",
        "#@..##.....#",
        "#+O..#...*##",
        "#.###X....X#",
        "##.X..*.++##",
        "#.#..X#X.O##",
        "#..+.*..#.##",
        "#.X..#...*E#",
        "############",
      ],
    },
    {
      number: 15,
      name: "Omega Station",
      subtitle: "The final zero-gravity gauntlet — master every system to dock.",
      par: 19,
      grid: [
        "#############",
        "#@..##.+..###",
        "##*.#.##....#",
        "#......O.**.#",
        "##..XX##X..##",
        "#..OX.....#+#",
        "#..X...#+...#",
        "#.+#X..#.*XE#",
        "#############",
      ],
    },
  ];

  const DIRS = {
    UP: { dr: -1, dc: 0, label: "UP", key: "W" },
    DOWN: { dr: 1, dc: 0, label: "DOWN", key: "S" },
    LEFT: { dr: 0, dc: -1, label: "LEFT", key: "A" },
    RIGHT: { dr: 0, dc: 1, label: "RIGHT", key: "D" },
  };

  const STORAGE_KEY = "antigravity_drift_stars_v1";

  let currentIdx = 0;
  let state = null;
  let animating = false;
  let demoTimer = null;
  let soundEnabled = true;
  let audioCtx = null;

  const els = {
    sectorStrip: document.getElementById("sectorStrip"),
    sectorHeading: document.getElementById("sectorHeading"),
    sectorSubtitle: document.getElementById("sectorSubtitle"),
    metricMoves: document.getElementById("metricMoves"),
    metricCores: document.getElementById("metricCores"),
    metricAirlock: document.getElementById("metricAirlock"),
    campaignScore: document.getElementById("campaignScore"),
    boardGrid: document.getElementById("boardGrid"),
    boardStage: document.getElementById("boardStage"),
    statusText: document.getElementById("statusText"),
    btnNext: document.getElementById("btnNext"),
    btnHint: document.getElementById("btnHint"),
    btnUndo: document.getElementById("btnUndo"),
    btnRestart: document.getElementById("btnRestart"),
    btnDemo: document.getElementById("btnDemo"),
    btnSound: document.getElementById("btnSound"),
  };

  function keyOf(r, c) {
    return `${r},${c}`;
  }

  function loadBestStars() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveBestStars(levelNumber, stars) {
    const map = loadBestStars();
    if (!map[levelNumber] || stars > map[levelNumber]) {
      map[levelNumber] = stars;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      } catch {
        // Ignore storage errors in private browsing modes.
      }
    }
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.06) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Audio playback is optional.
    }
  }

  function playSound(kind) {
    if (kind === "glide") playTone(210, 0.08, "triangle", 0.05);
    else if (kind === "warp") {
      playTone(330, 0.08, "sine", 0.06);
      setTimeout(() => playTone(660, 0.11, "triangle", 0.05), 55);
    } else if (kind === "core") {
      playTone(587, 0.09, "sine", 0.07);
      setTimeout(() => playTone(880, 0.14, "sine", 0.06), 65);
    } else if (kind === "clamp") playTone(320, 0.07, "square", 0.04);
    else if (kind === "blocked") playTone(120, 0.06, "sawtooth", 0.04);
    else if (kind === "crash") {
      playTone(170, 0.16, "sawtooth", 0.07);
      setTimeout(() => playTone(110, 0.22, "sawtooth", 0.06), 90);
    } else if (kind === "win") {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.15, "sine", 0.07), i * 85);
      });
    }
  }

  function stopDemo() {
    if (demoTimer !== null) {
      clearTimeout(demoTimer);
      demoTimer = null;
      els.btnDemo.textContent = "Auto Demo";
    }
  }

  function parseLevel(lvl) {
    const rows = lvl.grid.length;
    const cols = lvl.grid[0].length;
    const walls = new Set();
    const hazards = new Set();
    const clamps = new Set();
    const cores = new Set();
    const wormholeCoords = [];
    let start = [1, 1];
    let exit = [1, 1];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = lvl.grid[r][c];
        const k = keyOf(r, c);
        if (ch === "#") walls.add(k);
        else if (ch === "@") start = [r, c];
        else if (ch === "*") cores.add(k);
        else if (ch === "X") hazards.add(k);
        else if (ch === "+") clamps.add(k);
        else if (ch === "O") wormholeCoords.push([r, c]);
        else if (ch === "E") exit = [r, c];
      }
    }

    const wormholes = new Map();
    if (wormholeCoords.length === 2) {
      const [w1, w2] = wormholeCoords;
      wormholes.set(keyOf(w1[0], w1[1]), w2);
      wormholes.set(keyOf(w2[0], w2[1]), w1);
    }

    return {
      lvl,
      rows,
      cols,
      walls,
      hazards,
      clamps,
      cores,
      wormholes,
      start,
      exit,
      pos: [...start],
      collected: new Set(),
      moves: 0,
      status: "playing",
      trail: new Set(),
      history: [],
    };
  }

  function simulateGlide(pos, collected, dirKey) {
    const { dr, dc } = DIRS[dirKey];
    let [r, c] = pos;
    const path = [[r, c]];
    const curCol = new Set(collected);
    const newlyCollected = [];
    let status = "playing";
    let warped = false;
    const exitKey = keyOf(state.exit[0], state.exit[1]);

    while (true) {
      const nr = r + dr;
      const nc = c + dc;
      const nk = keyOf(nr, nc);
      if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols || state.walls.has(nk)) {
        break;
      }
      r = nr;
      c = nc;
      path.push([r, c]);

      if (state.hazards.has(nk)) {
        status = "crashed";
        break;
      }
      if (state.cores.has(nk) && !curCol.has(nk)) {
        curCol.add(nk);
        newlyCollected.push(nk);
      }
      if (nk === exitKey && curCol.size === state.cores.size) {
        status = "won";
        break;
      }
      if (state.clamps.has(nk)) {
        break;
      }
      if (state.wormholes.has(nk) && !warped) {
        warped = true;
        const dest = state.wormholes.get(nk);
        r = dest[0];
        c = dest[1];
        path.push([r, c]);
      }
    }

    return { pos: [r, c], collected: curCol, newlyCollected, status, warped, path };
  }

  function solveBFS() {
    if (state.status !== "playing") return null;
    const encode = (p, col) => `${p[0]},${p[1]}|${[...col].sort().join(";")}`;
    const queue = [{ pos: state.pos, col: state.collected, path: [] }];
    const visited = new Set([encode(state.pos, state.collected)]);

    while (queue.length > 0) {
      const cur = queue.shift();
      for (const dk of Object.keys(DIRS)) {
        const res = simulateGlide(cur.pos, cur.col, dk);
        if (res.status === "crashed") continue;
        const nextPath = [...cur.path, dk];
        if (res.status === "won") return nextPath;
        const encoded = encode(res.pos, res.collected);
        if (!visited.has(encoded)) {
          visited.add(encoded);
          queue.push({ pos: res.pos, col: res.collected, path: nextPath });
        }
      }
    }
    return null;
  }

  function setStatus(message, tone = "") {
    els.statusText.textContent = message;
    els.statusText.className = tone ? `status-text ${tone}` : "status-text";
  }

  function computeStars(moves, par) {
    if (moves <= par) return 3;
    if (moves <= par + 2) return 2;
    return 1;
  }

  function renderSectorTabs() {
    const best = loadBestStars();
    let totalStars = 0;
    els.sectorStrip.innerHTML = "";

    let activeBtn = null;
    LEVELS.forEach((lvl, idx) => {
      const earned = best[lvl.number] || 0;
      totalStars += earned;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sector-tab";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === currentIdx));
      btn.id = `sectorTab${lvl.number}`;

      const numLabel = String(lvl.number).padStart(2, "0");
      const starsText = earned > 0 ? "★".repeat(earned) + "☆".repeat(3 - earned) : `Par ${lvl.par}`;
      btn.innerHTML = `
        <div class="sector-tab-top">
          <span>SECTOR ${numLabel}</span>
          <span class="${earned > 0 ? "sector-stars" : ""}">${starsText}</span>
        </div>
        <div class="sector-tab-name">${lvl.name}</div>
      `;
      btn.addEventListener("click", () => initLevel(idx));
      els.sectorStrip.appendChild(btn);
      if (idx === currentIdx) activeBtn = btn;
    });

    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }

    els.campaignScore.textContent = `★ ${totalStars} / ${LEVELS.length * 3}`;
  }

  function renderBoard() {
    els.sectorHeading.textContent = `Sector ${state.lvl.number}/${LEVELS.length}: ${state.lvl.name}`;
    els.sectorSubtitle.textContent = state.lvl.subtitle;

    const unlocked = state.collected.size === state.cores.size;
    els.metricMoves.textContent = `${state.moves} / Par ${state.lvl.par}`;
    els.metricCores.textContent = `${state.collected.size} / ${state.cores.size}`;
    els.metricAirlock.textContent = unlocked ? "UNLOCKED" : "LOCKED";
    els.metricAirlock.className = unlocked ? "metric-value unlocked" : "metric-value";

    els.boardGrid.style.gridTemplateColumns = `repeat(${state.cols}, minmax(0, 1fr))`;
    els.boardGrid.innerHTML = "";

    const botKey = keyOf(state.pos[0], state.pos[1]);
    const exitKey = keyOf(state.exit[0], state.exit[1]);

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const k = keyOf(r, c);
        const cell = document.createElement("div");
        cell.className = "cell";

        if (k === botKey) {
          if (state.status === "crashed") {
            cell.classList.add("bot-crashed");
            cell.textContent = "!";
          } else {
            cell.classList.add("bot");
            cell.textContent = "●";
          }
        } else if (state.walls.has(k)) {
          cell.classList.add("wall");
        } else if (state.hazards.has(k)) {
          cell.classList.add("hazard");
          cell.textContent = "✕";
        } else if (state.cores.has(k) && !state.collected.has(k)) {
          cell.classList.add("core");
          cell.textContent = "★";
        } else if (k === exitKey) {
          cell.classList.add(unlocked ? "exit-open" : "exit-locked");
          cell.textContent = "E";
        } else if (state.clamps.has(k)) {
          cell.classList.add("clamp");
          cell.textContent = "+";
        } else if (state.wormholes.has(k)) {
          cell.classList.add("wormhole");
          cell.textContent = "◎";
        } else if (state.trail.has(k)) {
          cell.classList.add("trail");
          cell.textContent = "·";
        }

        els.boardGrid.appendChild(cell);
      }
    }

    if (state.status === "won" && currentIdx < LEVELS.length - 1) {
      els.btnNext.classList.remove("hidden");
    } else {
      els.btnNext.classList.add("hidden");
    }
  }

  function initLevel(idx) {
    stopDemo();
    animating = false;
    currentIdx = idx;
    state = parseLevel(LEVELS[idx]);
    setStatus("Fire thrusters with WASD, Arrow keys, or swipe. Collect all ★ cores to unlock E.");
    renderSectorTabs();
    renderBoard();
  }

  function executeMove(dirKey, onComplete) {
    if (animating || state.status !== "playing") return;
    const res = simulateGlide(state.pos, state.collected, dirKey);

    if (res.pos[0] === state.pos[0] && res.pos[1] === state.pos[1] && res.status === "playing" && !res.warped) {
      playSound("blocked");
      setStatus(`Blocked by hull to the ${DIRS[dirKey].label.toLowerCase()}.`);
      if (onComplete) onComplete();
      return;
    }

    state.history.push({
      pos: [...state.pos],
      collected: new Set(state.collected),
      moves: state.moves,
      status: state.status,
    });

    state.moves += 1;
    state.trail = new Set();
    animating = true;
    playSound("glide");

    let stepIdx = 1;
    const stepDelay = Math.max(22, Math.min(46, Math.floor(180 / Math.max(1, res.path.length - 1))));

    function advance() {
      const prev = res.path[stepIdx - 1];
      const cur = res.path[stepIdx];
      state.trail.add(keyOf(prev[0], prev[1]));
      state.pos = [...cur];
      const curKey = keyOf(cur[0], cur[1]);

      const jumped = Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]) > 1;
      if (jumped) {
        playSound("warp");
      }

      if (state.cores.has(curKey) && !state.collected.has(curKey)) {
        state.collected.add(curKey);
        playSound("core");
      }

      if (stepIdx < res.path.length - 1) {
        renderBoard();
        stepIdx += 1;
        setTimeout(advance, jumped ? stepDelay + 60 : stepDelay);
        return;
      }

      animating = false;
      state.status = res.status;

      if (res.status === "crashed") {
        playSound("crash");
        setStatus("Zapped by a plasma vent! Press U to undo or R to restart.", "crashed");
      } else if (res.status === "won") {
        const stars = computeStars(state.moves, state.lvl.par);
        saveBestStars(state.lvl.number, stars);
        playSound("win");
        const suffix = currentIdx === LEVELS.length - 1 ? " All 15 sectors complete!" : "";
        setStatus(`Airlock docked in ${state.moves} moves! ${"★".repeat(stars)}${"☆".repeat(3 - stars)}${suffix}`, "won");
        renderSectorTabs();
      } else if (res.newlyCollected.length > 0 && state.collected.size === state.cores.size) {
        setStatus(res.warped ? "Warped and collected final core — Airlock E unlocked!" : "All energy cores online — Airlock E unlocked!");
      } else if (state.clamps.has(curKey)) {
        playSound("clamp");
        setStatus(res.warped ? "Warped and engaged magnetic clamp." : "Magnetic clamp engaged.");
      } else if (res.warped) {
        setStatus(`Warped through wormhole drifting ${DIRS[dirKey].label.toLowerCase()}!`);
      } else {
        setStatus(`Drifted ${res.path.length - 1} cells ${DIRS[dirKey].label.toLowerCase()}.`);
      }

      renderBoard();
      if (onComplete) onComplete();
    }

    advance();
  }

  function undoMove() {
    stopDemo();
    if (animating) return;
    if (state.history.length === 0) {
      setStatus("Nothing to undo.");
      return;
    }
    const prev = state.history.pop();
    state.pos = prev.pos;
    state.collected = prev.collected;
    state.moves = prev.moves;
    state.status = prev.status;
    state.trail = new Set();
    setStatus("Reverted last thrust.");
    renderBoard();
  }

  function showHint() {
    stopDemo();
    if (animating) return;
    const plan = solveBFS();
    if (plan && plan.length > 0) {
      const nextDir = DIRS[plan[0]];
      const noun = plan.length === 1 ? "move" : "moves";
      setStatus(`Nav computer suggests: ${nextDir.label} (${nextDir.key}) — ${plan.length} optimal ${noun} remaining.`);
    } else {
      setStatus("No winning path from here — press Undo (U) or Restart (R).", "crashed");
    }
  }

  function runDemo() {
    if (demoTimer !== null) {
      stopDemo();
      setStatus("Auto-demo stopped.");
      return;
    }
    initLevel(currentIdx);
    const plan = solveBFS();
    if (!plan || plan.length === 0) return;

    els.btnDemo.textContent = "Stop Demo";
    setStatus(`Auto-playing optimal ${plan.length}-move route…`);

    let i = 0;
    function step() {
      if (i >= plan.length) {
        demoTimer = null;
        els.btnDemo.textContent = "Auto Demo";
        return;
      }
      const dk = plan[i++];
      executeMove(dk, () => {
        if (i < plan.length && els.btnDemo.textContent === "Stop Demo") {
          demoTimer = setTimeout(step, 260);
        } else {
          demoTimer = null;
          els.btnDemo.textContent = "Auto Demo";
        }
      });
    }

    demoTimer = setTimeout(step, 260);
  }

  // Event bindings
  document.querySelectorAll(".dpad-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopDemo();
      executeMove(btn.dataset.dir);
    });
  });

  els.btnUndo.addEventListener("click", undoMove);
  els.btnRestart.addEventListener("click", () => initLevel(currentIdx));
  els.btnHint.addEventListener("click", showHint);
  els.btnDemo.addEventListener("click", runDemo);
  els.btnNext.addEventListener("click", () => {
    if (currentIdx < LEVELS.length - 1) initLevel(currentIdx + 1);
  });
  els.btnSound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    els.btnSound.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";
    els.btnSound.setAttribute("aria-pressed", String(soundEnabled));
  });

  window.addEventListener("keydown", (e) => {
    const keyMap = {
      ArrowUp: "UP",
      w: "UP",
      W: "UP",
      ArrowDown: "DOWN",
      s: "DOWN",
      S: "DOWN",
      ArrowLeft: "LEFT",
      a: "LEFT",
      A: "LEFT",
      ArrowRight: "RIGHT",
      d: "RIGHT",
      D: "RIGHT",
    };
    if (keyMap[e.key]) {
      e.preventDefault();
      stopDemo();
      executeMove(keyMap[e.key]);
    } else if (e.key === "u" || e.key === "U") {
      undoMove();
    } else if (e.key === "r" || e.key === "R") {
      initLevel(currentIdx);
    } else if (e.key === "h" || e.key === "H") {
      showHint();
    } else if (e.key === "Enter" && state.status === "won" && currentIdx < LEVELS.length - 1) {
      initLevel(currentIdx + 1);
    }
  });

  // Touch swipe support on the board
  let touchStart = null;
  els.boardStage.addEventListener("pointerdown", (e) => {
    touchStart = { x: e.clientX, y: e.clientY };
  });
  els.boardStage.addEventListener("pointerup", (e) => {
    if (!touchStart) return;
    const dx = e.clientX - touchStart.x;
    const dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 24) return;
    stopDemo();
    if (Math.abs(dx) > Math.abs(dy)) {
      executeMove(dx > 0 ? "RIGHT" : "LEFT");
    } else {
      executeMove(dy > 0 ? "DOWN" : "UP");
    }
  });

  initLevel(0);
})();
