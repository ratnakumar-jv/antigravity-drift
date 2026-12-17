(() => {
  "use strict";

  const LEVELS = window.ANTIGRAVITY_LEVELS || [];
  const Daily = window.AntigravityDaily;
  const Cloud = window.AntigravityCloud || null;

  const ZONES = [
    { id: 0, range: "1–20", name: "Zone I · Orbital Dockyard", start: 0, end: 20 },
    { id: 1, range: "21–40", name: "Zone II · Asteroid Belt", start: 20, end: 40 },
    { id: 2, range: "41–60", name: "Zone III · Plasma Foundry", start: 40, end: 60 },
    { id: 3, range: "61–80", name: "Zone IV · Quantum Relay", start: 60, end: 80 },
    { id: 4, range: "81–100", name: "Zone V · Singularity Horizon", start: 80, end: 100 },
  ];

  const DIRS = {
    UP: { dr: -1, dc: 0, label: "UP", key: "W" },
    DOWN: { dr: 1, dc: 0, label: "DOWN", key: "S" },
    LEFT: { dr: 0, dc: -1, label: "LEFT", key: "A" },
    RIGHT: { dr: 0, dc: 1, label: "RIGHT", key: "D" },
  };

  let currentIdx = 0;
  let activeZone = 0;
  let isDailyMode = false;
  let dailyLevel = null;
  let todayStr = Daily ? Daily.getLocalDateStr() : "2026-12-17";

  let state = null;
  let animating = false;
  let soundEnabled = true;
  let audioCtx = null;

  // Player stats state (in-memory for current session; persisted to Firestore when signed in)
  let currentUser = null;
  let unsubGlobal = null;
  let globalPlayers = [];
  let globalRuns = [];
  let pendingUnsavedRun = null;

  const myStats = {
    totalRuns: 0,
    totalClears: 0,
    totalCrashes: 0,
    totalMovesOnClears: 0,
    totalParOnClears: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDaily: "",
    sectorStars: {},
    sectorTimes: {},
    dailyRecords: {},
  };

  // Speedrun timer state
  let timerStartMs = null;
  let elapsedMs = 0;
  let timerInterval = null;
  let attemptCounted = false;

  // Ghost Replay overlay state
  let ghostActive = false;
  let ghostTimer = null;
  let ghostPos = null;
  let ghostTrail = new Set();

  // Particle & shockwave FX engine
  const particles = [];
  const rings = [];
  let fxFrameId = null;

  const els = {
    boardPanel: document.getElementById("boardPanel"),
    boardWrap: document.getElementById("boardWrap"),
    fxCanvas: document.getElementById("fxCanvas"),
    streakBadge: document.getElementById("streakBadge"),
    btnStats: document.getElementById("btnStats"),
    btnAuth: document.getElementById("btnAuth"),
    btnDaily: document.getElementById("btnDaily"),
    dailyStatus: document.getElementById("dailyStatus"),
    dailyTitle: document.getElementById("dailyTitle"),
    dailyPar: document.getElementById("dailyPar"),
    dailyStreakMeta: document.getElementById("dailyStreakMeta"),
    zoneTabs: document.getElementById("zoneTabs"),
    zoneLabel: document.getElementById("zoneLabel"),
    zoneStars: document.getElementById("zoneStars"),
    sectorList: document.getElementById("sectorList"),
    jumpInput: document.getElementById("jumpInput"),
    btnPrevSector: document.getElementById("btnPrevSector"),
    btnNextSector: document.getElementById("btnNextSector"),
    sectorHeading: document.getElementById("sectorHeading"),
    sectorSubtitle: document.getElementById("sectorSubtitle"),
    metricMoves: document.getElementById("metricMoves"),
    metricCores: document.getElementById("metricCores"),
    metricTimer: document.getElementById("metricTimer"),
    metricBestTime: document.getElementById("metricBestTime"),
    metricAirlock: document.getElementById("metricAirlock"),
    campaignScore: document.getElementById("campaignScore"),
    boardGrid: document.getElementById("boardGrid"),
    boardStage: document.getElementById("boardStage"),
    statusText: document.getElementById("statusText"),
    btnSaveScore: document.getElementById("btnSaveScore"),
    btnNext: document.getElementById("btnNext"),
    btnHint: document.getElementById("btnHint"),
    btnGhost: document.getElementById("btnGhost"),
    btnUndo: document.getElementById("btnUndo"),
    btnRestart: document.getElementById("btnRestart"),
    btnSound: document.getElementById("btnSound"),
    // Stats modal elements
    statsModal: document.getElementById("statsModal"),
    btnCloseStats: document.getElementById("btnCloseStats"),
    statsAccountLine: document.getElementById("statsAccountLine"),
    authNotice: document.getElementById("authNotice"),
    tabPersonal: document.getElementById("tabPersonal"),
    tabGlobal: document.getElementById("tabGlobal"),
    panePersonal: document.getElementById("panePersonal"),
    paneGlobal: document.getElementById("paneGlobal"),
    kpiMyRuns: document.getElementById("kpiMyRuns"),
    kpiMyClears: document.getElementById("kpiMyClears"),
    kpiMyWinRate: document.getElementById("kpiMyWinRate"),
    kpiMyCrashes: document.getElementById("kpiMyCrashes"),
    kpiMyAvgPar: document.getElementById("kpiMyAvgPar"),
    kpiMyFastest: document.getElementById("kpiMyFastest"),
    personalSyncRow: document.getElementById("personalSyncRow"),
    personalSyncText: document.getElementById("personalSyncText"),
    btnSyncSignIn: document.getElementById("btnSyncSignIn"),
    personalBestList: document.getElementById("personalBestList"),
    globalSignedOut: document.getElementById("globalSignedOut"),
    globalSignedIn: document.getElementById("globalSignedIn"),
    btnGlobalSignIn: document.getElementById("btnGlobalSignIn"),
    kpiGlobalPlayers: document.getElementById("kpiGlobalPlayers"),
    kpiGlobalRuns: document.getElementById("kpiGlobalRuns"),
    kpiGlobalClears: document.getElementById("kpiGlobalClears"),
    globalPlayersList: document.getElementById("globalPlayersList"),
    globalRunsList: document.getElementById("globalRunsList"),
  };

  function keyOf(r, c) {
    return `${r},${c}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTime(ms) {
    if (ms == null || Number.isNaN(ms) || ms <= 0) return "--";
    const sec = ms / 1000;
    if (sec < 60) return `${sec.toFixed(2)}s`;
    const mins = Math.floor(sec / 60);
    const rem = (sec - mins * 60).toFixed(2).padStart(5, "0");
    return `${mins}:${rem}`;
  }

  function formatRelativeTime(ts) {
    if (!ts) return "";
    let ms = NaN;
    if (typeof ts === "object" && typeof ts.toMillis === "function") {
      ms = ts.toMillis();
    } else if (typeof ts === "object" && typeof ts.seconds === "number") {
      ms = ts.seconds * 1000;
    } else {
      ms = Date.parse(String(ts));
    }
    if (Number.isNaN(ms)) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  // Merge cloud profile with any in-session progress (keeps best stars, fastest times, max totals)
  function mergeCloudProfile(profile) {
    if (!profile) return;
    myStats.totalRuns = Math.max(myStats.totalRuns, Number(profile.totalRuns) || 0);
    myStats.totalClears = Math.max(myStats.totalClears, Number(profile.totalClears) || 0);
    myStats.totalCrashes = Math.max(myStats.totalCrashes, Number(profile.totalCrashes) || 0);
    myStats.totalMovesOnClears = Math.max(myStats.totalMovesOnClears, Number(profile.totalMovesOnClears) || 0);
    myStats.totalParOnClears = Math.max(myStats.totalParOnClears, Number(profile.totalParOnClears) || 0);
    myStats.bestStreak = Math.max(myStats.bestStreak, Number(profile.bestStreak) || 0);

    if (profile.lastCompletedDaily && (!myStats.lastCompletedDaily || profile.lastCompletedDaily >= myStats.lastCompletedDaily)) {
      myStats.lastCompletedDaily = profile.lastCompletedDaily;
      myStats.currentStreak = Math.max(myStats.currentStreak, Number(profile.currentStreak) || 0);
    }

    if (profile.sectorStars && typeof profile.sectorStars === "object") {
      for (const [k, v] of Object.entries(profile.sectorStars)) {
        myStats.sectorStars[k] = Math.max(myStats.sectorStars[k] || 0, Number(v) || 0);
      }
    }
    if (profile.sectorTimes && typeof profile.sectorTimes === "object") {
      for (const [k, v] of Object.entries(profile.sectorTimes)) {
        const ms = Number(v);
        if (ms > 0 && (!myStats.sectorTimes[k] || ms < myStats.sectorTimes[k])) {
          myStats.sectorTimes[k] = ms;
        }
      }
    }
    if (profile.dailyRecords && typeof profile.dailyRecords === "object") {
      for (const [d, rec] of Object.entries(profile.dailyRecords)) {
        const prev = myStats.dailyRecords[d];
        if (!prev) {
          myStats.dailyRecords[d] = { ...rec };
        } else {
          myStats.dailyRecords[d] = {
            moves: Math.min(prev.moves, rec.moves),
            stars: Math.max(prev.stars, rec.stars),
            timeMs: Math.min(prev.timeMs, rec.timeMs),
          };
        }
      }
    }
  }

  function showAuthNotice(message, browserUrl = null) {
    els.authNotice.innerHTML = escapeHtml(message);
    if (browserUrl) {
      const link = document.createElement("a");
      link.href = browserUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open in Browser to Sign In";
      els.authNotice.appendChild(link);
    }
    els.authNotice.classList.remove("hidden");
  }

  function clearAuthNotice() {
    els.authNotice.classList.add("hidden");
    els.authNotice.textContent = "";
  }

  async function triggerGoogleSignInAndSync() {
    if (!Cloud) return;
    clearAuthNotice();
    try {
      const user = await Cloud.signInWithGoogle();
      if (!user) return;
      const existing = await Cloud.fetchMyProfile(user.uid);
      if (existing) mergeCloudProfile(existing);
      await Cloud.savePlayerProfile(myStats);
      if (pendingUnsavedRun) {
        const runToSave = pendingUnsavedRun;
        pendingUnsavedRun = null;
        await Cloud.recordCompletedRun(runToSave);
      }
      els.btnSaveScore.classList.add("hidden");
      renderSectorPanel(false);
      renderBoard();
      renderStatsModal();
    } catch (err) {
      if (err && err.needsBrowserOpen) {
        showAuthNotice(
          "Sign-in popup was blocked or opened in an embedded frame.",
          err.standaloneUrl || Cloud.getStandaloneUrl()
        );
      } else {
        showAuthNotice(err instanceof Error ? err.message : "Could not complete sign-in.");
      }
      openStatsModal("personal");
    }
  }

  async function syncStatsIfSignedIn(completedRun = null) {
    if (!Cloud || !currentUser) return;
    try {
      await Cloud.savePlayerProfile(myStats);
      if (completedRun) {
        await Cloud.recordCompletedRun(completedRun);
      }
    } catch (err) {
      console.error("Sync failed:", err);
    }
  }

  // Audio synth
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
      // Optional audio.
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

  // Particle & shockwave canvas FX
  function syncFxCanvasSize() {
    const rect = els.boardGrid.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (els.fxCanvas.width !== w || els.fxCanvas.height !== h) {
      els.fxCanvas.width = w;
      els.fxCanvas.height = h;
    }
  }

  function getCellCenter(r, c) {
    const idx = r * state.cols + c;
    const cellEl = els.boardGrid.children[idx];
    if (!cellEl) return null;
    const gridRect = els.boardGrid.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();
    return {
      x: cellRect.left - gridRect.left + cellRect.width / 2,
      y: cellRect.top - gridRect.top + cellRect.height / 2,
      size: cellRect.width,
    };
  }

  function ensureFxLoop() {
    if (fxFrameId !== null) return;
    syncFxCanvasSize();
    const ctx = els.fxCanvas.getContext("2d");
    if (!ctx) return;

    function tick() {
      syncFxCanvasSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, els.fxCanvas.width / dpr, els.fxCanvas.height / dpr);

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.age += 1;
        const t = ring.age / ring.maxAge;
        if (t >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const radius = ring.startR + (ring.endR - ring.startR) * (1 - Math.pow(1 - t, 3));
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += 1;
        if (p.age >= p.maxAge) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= p.drag;
        p.vy *= p.drag;
        const alpha = 1 - p.age / p.maxAge;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (particles.length > 0 || rings.length > 0) {
        fxFrameId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, els.fxCanvas.width / dpr, els.fxCanvas.height / dpr);
        fxFrameId = null;
      }
    }

    fxFrameId = requestAnimationFrame(tick);
  }

  function spawnThrusterParticles(r, c, dr, dc, isGhost = false) {
    const pt = getCellCenter(r, c);
    if (!pt) return;
    const count = isGhost ? 3 : 6;
    const color = isGhost ? "rgba(125, 226, 255, 0.7)" : "#38d9f5";
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.9;
      const speed = 1.1 + Math.random() * 1.9;
      particles.push({
        x: pt.x + (Math.random() - 0.5) * 6,
        y: pt.y + (Math.random() - 0.5) * 6,
        vx: -dc * speed + (dc === 0 ? spread : (Math.random() - 0.5) * 0.8),
        vy: -dr * speed + (dr === 0 ? spread : (Math.random() - 0.5) * 0.8),
        size: isGhost ? 2.2 : 2.6 + Math.random() * 1.5,
        color,
        glow: isGhost ? 6 : 10,
        drag: 0.92,
        age: 0,
        maxAge: 18 + Math.floor(Math.random() * 10),
      });
    }
    ensureFxLoop();
  }

  function spawnRadialBurst(r, c, color, count, maxRadius) {
    const pt = getCellCenter(r, c);
    if (!pt) return;
    rings.push({
      x: pt.x,
      y: pt.y,
      startR: 4,
      endR: maxRadius,
      color,
      lineWidth: 3,
      age: 0,
      maxAge: 24,
    });
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 1.6 + Math.random() * 3.1;
      particles.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 2.2,
        color,
        glow: 14,
        drag: 0.91,
        age: 0,
        maxAge: 24 + Math.floor(Math.random() * 12),
      });
    }
    ensureFxLoop();
  }

  function triggerPlasmaShake(r, c) {
    els.boardPanel.classList.remove("screen-shake");
    els.boardWrap.classList.remove("plasma-flash");
    void els.boardPanel.offsetWidth;
    els.boardPanel.classList.add("screen-shake");
    els.boardWrap.classList.add("plasma-flash");
    spawnRadialBurst(r, c, "#f4475b", 22, 36);
  }

  // Speedrun timer helpers
  function resetTimer() {
    stopTimer();
    timerStartMs = null;
    elapsedMs = 0;
    attemptCounted = false;
    els.metricTimer.textContent = "0.00s";
  }

  function startTimerIfNeeded() {
    if (!attemptCounted) {
      attemptCounted = true;
      myStats.totalRuns += 1;
    }
    if (timerStartMs !== null) return;
    timerStartMs = performance.now() - elapsedMs;
    timerInterval = setInterval(() => {
      if (timerStartMs === null) return;
      elapsedMs = performance.now() - timerStartMs;
      els.metricTimer.textContent = formatTime(elapsedMs);
    }, 45);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (timerStartMs !== null) {
      elapsedMs = performance.now() - timerStartMs;
      timerStartMs = null;
      els.metricTimer.textContent = formatTime(elapsedMs);
    }
  }

  // Ghost Replay helpers
  function stopGhost(clearMsg = false) {
    if (ghostTimer !== null) {
      clearTimeout(ghostTimer);
      ghostTimer = null;
    }
    if (ghostActive) {
      ghostActive = false;
      ghostPos = null;
      ghostTrail = new Set();
      els.btnGhost.textContent = "Ghost Replay (G)";
      els.btnGhost.classList.remove("ghost-active");
      renderBoard();
      if (clearMsg) {
        setStatus("Ghost Replay stopped. Your turn!");
      }
    }
  }

  // Physics & BFS solver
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

  function solveBFS(fromPos = state.pos, fromCollected = state.collected) {
    const encode = (p, col) => `${p[0]},${p[1]}|${[...col].sort().join(";")}`;
    const queue = [{ pos: fromPos, col: fromCollected, path: [] }];
    const visited = new Set([encode(fromPos, fromCollected)]);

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

  function levelHasWormhole(lvl) {
    return lvl.grid.some((row) => row.includes("O"));
  }

  function renderDailyCard() {
    if (!dailyLevel) return;
    const streakObj = {
      streak: myStats.currentStreak,
      bestStreak: myStats.bestStreak,
      lastCompletedDate: myStats.lastCompletedDaily || null,
    };
    const curStreak = Daily ? Daily.effectiveStreak(streakObj, todayStr) : 0;
    const rec = myStats.dailyRecords[todayStr];

    els.streakBadge.textContent = `Streak: ${curStreak}d`;
    els.dailyTitle.textContent = dailyLevel.name;
    els.dailyPar.textContent = rec
      ? `Par ${dailyLevel.par} · ${"★".repeat(rec.stars)} · ${formatTime(rec.timeMs)}`
      : `Par ${dailyLevel.par} · Wormhole Sector`;
    els.dailyStreakMeta.textContent = `Streak ${curStreak}d · Best ${myStats.bestStreak}d`;

    if (rec) {
      els.dailyStatus.textContent = "Cleared ✓";
      els.dailyStatus.className = "daily-status done";
    } else {
      els.dailyStatus.textContent = "Play Today";
      els.dailyStatus.className = "daily-status";
    }
    els.btnDaily.setAttribute("aria-pressed", String(isDailyMode));
  }

  function renderSectorPanel(scrollActive = false) {
    renderDailyCard();

    let totalStars = 0;
    for (const lvl of LEVELS) {
      totalStars += myStats.sectorStars[String(lvl.number)] || 0;
    }
    els.campaignScore.textContent = `★ ${totalStars} / ${LEVELS.length * 3}`;

    els.zoneTabs.innerHTML = "";
    ZONES.forEach((zone) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zone-tab";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(zone.id === activeZone));
      btn.textContent = zone.range;
      btn.addEventListener("click", () => {
        activeZone = zone.id;
        renderSectorPanel(false);
      });
      els.zoneTabs.appendChild(btn);
    });

    const zone = ZONES[activeZone];
    const slice = LEVELS.slice(zone.start, zone.end);
    let zoneStarSum = 0;
    for (const lvl of slice) {
      zoneStarSum += myStats.sectorStars[String(lvl.number)] || 0;
    }
    els.zoneLabel.textContent = zone.name;
    els.zoneStars.textContent = `★ ${zoneStarSum} / ${slice.length * 3}`;

    els.sectorList.innerHTML = "";
    let activeRow = null;

    slice.forEach((lvl) => {
      const idx = lvl.number - 1;
      const earned = myStats.sectorStars[String(lvl.number)] || 0;
      const bestMs = myStats.sectorTimes[String(lvl.number)];
      const row = document.createElement("button");
      row.type = "button";
      row.className = "sector-row";
      row.id = `sectorRow${lvl.number}`;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(!isDailyMode && idx === currentIdx));

      const numStr = String(lvl.number).padStart(2, "0");
      const whHtml = levelHasWormhole(lvl) ? `<span class="wh-badge" title="Wormhole sector">◎</span>` : "";
      let rightStat;
      if (earned > 0) {
        const timePart = bestMs != null ? `<span class="row-time">${formatTime(bestMs)}</span>` : "";
        rightStat = `<span class="row-stars">${"★".repeat(earned)}</span>${timePart}`;
      } else {
        rightStat = `<span class="row-par">P${lvl.par}</span>`;
      }

      row.innerHTML = `
        <span class="sector-num">#${numStr}</span>
        <span class="sector-row-name">${escapeHtml(lvl.name)}</span>
        <span class="sector-row-right">${whHtml}${rightStat}</span>
      `;
      row.addEventListener("click", () => initCampaignLevel(idx));
      els.sectorList.appendChild(row);
      if (!isDailyMode && idx === currentIdx) activeRow = row;
    });

    els.btnPrevSector.disabled = isDailyMode || currentIdx <= 0;
    els.btnNextSector.disabled = isDailyMode || currentIdx >= LEVELS.length - 1;
    els.jumpInput.value = isDailyMode ? "" : String(currentIdx + 1);

    if (scrollActive && activeRow && typeof activeRow.scrollIntoView === "function") {
      activeRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function updateBestTimeDisplay() {
    if (isDailyMode) {
      const rec = myStats.dailyRecords[todayStr];
      els.metricBestTime.textContent = rec ? formatTime(rec.timeMs) : "--";
    } else {
      const bestMs = myStats.sectorTimes[String(state.lvl.number)];
      els.metricBestTime.textContent = bestMs != null ? formatTime(bestMs) : "--";
    }
  }

  function renderBoard() {
    if (isDailyMode) {
      els.sectorHeading.textContent = `Daily Challenge: ${state.lvl.name}`;
    } else {
      els.sectorHeading.textContent = `Sector ${state.lvl.number}/${LEVELS.length}: ${state.lvl.name}`;
    }
    els.sectorSubtitle.textContent = state.lvl.subtitle;

    const unlocked = state.collected.size === state.cores.size;
    els.metricMoves.textContent = `${state.moves} / Par ${state.lvl.par}`;
    els.metricCores.textContent = `${state.collected.size} / ${state.cores.size}`;
    els.metricAirlock.textContent = unlocked ? "UNLOCKED" : "LOCKED";
    els.metricAirlock.className = unlocked ? "metric-value unlocked" : "metric-value";
    updateBestTimeDisplay();

    els.boardGrid.style.gridTemplateColumns = `repeat(${state.cols}, minmax(0, 1fr))`;
    els.boardGrid.innerHTML = "";

    const botKey = keyOf(state.pos[0], state.pos[1]);
    const exitKey = keyOf(state.exit[0], state.exit[1]);
    const ghostKey = ghostActive && ghostPos ? keyOf(ghostPos[0], ghostPos[1]) : null;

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

        if (ghostActive) {
          if (ghostTrail.has(k)) cell.classList.add("ghost-trail");
          if (k === ghostKey) cell.classList.add("ghost-bot");
        }

        els.boardGrid.appendChild(cell);
      }
    }

    if (state.status === "won" && !isDailyMode && currentIdx < LEVELS.length - 1) {
      els.btnNext.classList.remove("hidden");
    } else {
      els.btnNext.classList.add("hidden");
    }
  }

  // Stats & Global Players modal rendering
  function renderStatsModal() {
    const clearedKeys = Object.keys(myStats.sectorStars);
    const timeValues = Object.values(myStats.sectorTimes).filter((t) => t > 0);
    const fastestMs = timeValues.length > 0 ? Math.min(...timeValues) : 0;

    els.kpiMyRuns.textContent = String(myStats.totalRuns);
    els.kpiMyClears.textContent = `${clearedKeys.length} / ${LEVELS.length}`;
    els.kpiMyCrashes.textContent = String(myStats.totalCrashes);
    els.kpiMyWinRate.textContent =
      myStats.totalRuns > 0
        ? `${Math.round((myStats.totalClears / myStats.totalRuns) * 100)}%`
        : "--";
    if (myStats.totalClears > 0) {
      const diff = (myStats.totalMovesOnClears - myStats.totalParOnClears) / myStats.totalClears;
      els.kpiMyAvgPar.textContent = diff <= 0.05 ? "Par" : `+${diff.toFixed(1)}`;
    } else {
      els.kpiMyAvgPar.textContent = "--";
    }
    els.kpiMyFastest.textContent = formatTime(fastestMs);

    if (currentUser) {
      els.statsAccountLine.textContent = `Signed in as ${currentUser.displayName || "Pilot"} — stats synced live.`;
      els.personalSyncText.textContent = `Signed in as ${currentUser.displayName || "Pilot"}. Your stars, best times, and runs are synced.`;
      els.btnSyncSignIn.textContent = "Sign Out";
      els.globalSignedOut.classList.add("hidden");
      els.globalSignedIn.classList.remove("hidden");
    } else {
      els.statsAccountLine.textContent = "Sign in with Google to save your progress and view live global player stats.";
      els.personalSyncText.textContent = "Sign in with Google to save your progress and appear on the global pilot roster.";
      els.btnSyncSignIn.textContent = "Sign in with Google";
      els.globalSignedOut.classList.remove("hidden");
      els.globalSignedIn.classList.add("hidden");
    }

    // Personal top fastest cleared sectors
    const personalRows = Object.entries(myStats.sectorTimes)
      .map(([num, ms]) => ({
        num: Number(num),
        ms: Number(ms),
        stars: myStats.sectorStars[num] || 1,
        lvl: LEVELS[Number(num) - 1],
      }))
      .filter((x) => x.lvl && x.ms > 0)
      .sort((a, b) => a.ms - b.ms)
      .slice(0, 10);

    if (personalRows.length === 0) {
      els.personalBestList.innerHTML = `<div class="record-empty">Clear any sector to record your personal speedrun times here.</div>`;
    } else {
      els.personalBestList.innerHTML = personalRows
        .map(
          (r, i) => `
          <div class="record-row">
            <span class="record-rank">#${i + 1}</span>
            <div class="record-main">
              <div class="record-name">Sector ${r.num}: ${escapeHtml(r.lvl.name)}</div>
              <div class="record-sub">Par ${r.lvl.par}</div>
            </div>
            <div class="record-right">
              <span class="row-stars">${"★".repeat(r.stars)}</span> &middot; <span class="row-time">${formatTime(r.ms)}</span>
            </div>
          </div>`
        )
        .join("");
    }

    // Global Players KPIs & roster
    const totalPlayers = globalPlayers.length;
    const totalGlobalRuns = globalPlayers.reduce((s, p) => s + (Number(p.totalRuns) || 0), 0);
    const totalGlobalClears = globalPlayers.reduce((s, p) => s + (Number(p.totalClears) || 0), 0);
    els.kpiGlobalPlayers.textContent = String(totalPlayers);
    els.kpiGlobalRuns.textContent = String(totalGlobalRuns);
    els.kpiGlobalClears.textContent = String(totalGlobalClears);

    if (globalPlayers.length === 0) {
      els.globalPlayersList.innerHTML = `<div class="record-empty">No pilots recorded yet—clear a sector to claim #1!</div>`;
    } else {
      els.globalPlayersList.innerHTML = globalPlayers
        .slice(0, 25)
        .map((p, idx) => {
          const isMe = currentUser && p.ownerId === currentUser.uid;
          const label = isMe ? `${p.displayName} (You)` : p.displayName;
          return `
            <div class="record-row">
              <span class="record-rank">#${idx + 1}</span>
              <div class="record-main">
                <div class="record-name">${escapeHtml(label)}</div>
                <div class="record-sub">${p.sectorsCleared || 0}/100 sectors &middot; ${p.totalRuns || 0} runs &middot; Best streak ${p.bestStreak || 0}d</div>
              </div>
              <div class="record-right">
                <span class="row-stars">★ ${p.totalStars || 0}</span>${p.fastestClearMs ? ` &middot; <span class="row-time">${formatTime(p.fastestClearMs)}</span>` : ""}
              </div>
            </div>`;
        })
        .join("");
    }

    if (globalRuns.length === 0) {
      els.globalRunsList.innerHTML = `<div class="record-empty">No completed runs logged yet.</div>`;
    } else {
      els.globalRunsList.innerHTML = globalRuns
        .slice(0, 20)
        .map((run, idx) => {
          const tag = run.mode === "daily" ? "Daily" : `S${run.sectorNumber}`;
          return `
            <div class="record-row">
              <span class="record-rank">${tag}</span>
              <div class="record-main">
                <div class="record-name">${escapeHtml(run.playerName)} &mdash; ${escapeHtml(run.sectorName)}</div>
                <div class="record-sub">${run.moves} moves (Par ${run.par}) &middot; ${formatRelativeTime(run.createdAt)}</div>
              </div>
              <div class="record-right">
                <span class="row-stars">${"★".repeat(run.stars || 1)}</span> &middot; <span class="row-time">${formatTime(run.timeMs)}</span>
              </div>
            </div>`;
        })
        .join("");
    }
  }

  function switchStatsTab(tab) {
    const isPersonal = tab === "personal";
    els.tabPersonal.setAttribute("aria-selected", String(isPersonal));
    els.tabGlobal.setAttribute("aria-selected", String(!isPersonal));
    els.panePersonal.classList.toggle("hidden", !isPersonal);
    els.paneGlobal.classList.toggle("hidden", isPersonal);
  }

  function openStatsModal(tab = "personal") {
    switchStatsTab(tab);
    renderStatsModal();
    els.statsModal.classList.remove("hidden");
  }

  function closeStatsModal() {
    els.statsModal.classList.add("hidden");
  }

  function initCampaignLevel(idx) {
    if (idx < 0 || idx >= LEVELS.length) return;
    stopGhost();
    resetTimer();
    animating = false;
    isDailyMode = false;
    currentIdx = idx;
    activeZone = Math.min(ZONES.length - 1, Math.floor(idx / 20));
    state = parseLevel(LEVELS[idx]);
    els.btnSaveScore.classList.add("hidden");
    setStatus("Fire thrusters with WASD, Arrow keys, or swipe. Timer starts on first move!");
    renderSectorPanel(true);
    renderBoard();
  }

  function initDailyChallenge() {
    if (!Daily) return;
    todayStr = Daily.getLocalDateStr();
    dailyLevel = Daily.generateDailyLevel(todayStr);
    stopGhost();
    resetTimer();
    animating = false;
    isDailyMode = true;
    state = parseLevel(dailyLevel);
    els.btnSaveScore.classList.add("hidden");
    setStatus(`Daily Challenge (${todayStr}) — Par ${dailyLevel.par}. Solve to grow your streak!`);
    renderSectorPanel(false);
    renderBoard();
  }

  function executeMove(dirKey) {
    stopGhost();
    if (animating || state.status !== "playing") return;

    const res = simulateGlide(state.pos, state.collected, dirKey);
    if (
      res.pos[0] === state.pos[0] &&
      res.pos[1] === state.pos[1] &&
      res.status === "playing" &&
      !res.warped
    ) {
      playSound("blocked");
      setStatus(`Blocked by hull to the ${DIRS[dirKey].label.toLowerCase()}.`);
      return;
    }

    startTimerIfNeeded();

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

    const { dr, dc } = DIRS[dirKey];
    let stepIdx = 1;
    const stepDelay = Math.max(20, Math.min(44, Math.floor(170 / Math.max(1, res.path.length - 1))));

    function advance() {
      const prev = res.path[stepIdx - 1];
      const cur = res.path[stepIdx];
      state.trail.add(keyOf(prev[0], prev[1]));
      state.pos = [...cur];
      const curKey = keyOf(cur[0], cur[1]);

      const jumped = Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]) > 1;
      if (jumped) {
        playSound("warp");
        spawnRadialBurst(prev[0], prev[1], "#24e0b8", 10, 22);
        spawnRadialBurst(cur[0], cur[1], "#24e0b8", 14, 28);
      } else {
        spawnThrusterParticles(prev[0], prev[1], dr, dc, false);
      }

      if (state.cores.has(curKey) && !state.collected.has(curKey)) {
        state.collected.add(curKey);
        playSound("core");
        spawnRadialBurst(cur[0], cur[1], "#f7b538", 18, 32);
      }

      if (stepIdx < res.path.length - 1) {
        renderBoard();
        stepIdx += 1;
        setTimeout(advance, jumped ? stepDelay + 55 : stepDelay);
        return;
      }

      animating = false;
      state.status = res.status;

      if (res.status === "crashed") {
        stopTimer();
        myStats.totalCrashes += 1;
        playSound("crash");
        renderBoard();
        triggerPlasmaShake(cur[0], cur[1]);
        setStatus("Zapped by a plasma vent! Press U to undo or R to restart.", "crashed");
        syncStatsIfSignedIn(null);
        return;
      }

      if (res.status === "won") {
        stopTimer();
        const finalMs = Math.max(10, Math.round(elapsedMs));
        const stars = computeStars(state.moves, state.lvl.par);
        myStats.totalClears += 1;
        myStats.totalMovesOnClears += state.moves;
        myStats.totalParOnClears += state.lvl.par;
        playSound("win");
        renderBoard();
        spawnRadialBurst(cur[0], cur[1], "#31c48d", 24, 42);

        let isNewPb = false;
        const completedRun = {
          mode: isDailyMode ? "daily" : "campaign",
          sectorNumber: isDailyMode ? 0 : state.lvl.number,
          sectorName: state.lvl.name,
          moves: state.moves,
          par: state.lvl.par,
          stars,
          timeMs: finalMs,
        };

        if (isDailyMode) {
          const streakObj = {
            streak: myStats.currentStreak,
            bestStreak: myStats.bestStreak,
            lastCompletedDate: myStats.lastCompletedDaily || null,
          };
          const updated = Daily ? Daily.recordDailyCompletion(streakObj, todayStr) : streakObj;
          myStats.currentStreak = updated.streak;
          myStats.bestStreak = updated.bestStreak;
          myStats.lastCompletedDaily = updated.lastCompletedDate || todayStr;
          const prevRec = myStats.dailyRecords[todayStr];
          isNewPb = !prevRec || finalMs < prevRec.timeMs;
          myStats.dailyRecords[todayStr] = {
            moves: prevRec ? Math.min(prevRec.moves, state.moves) : state.moves,
            stars: prevRec ? Math.max(prevRec.stars, stars) : stars,
            timeMs: prevRec ? Math.min(prevRec.timeMs, finalMs) : finalMs,
          };
          const pbTag = isNewPb ? " · NEW PB!" : "";
          setStatus(
            `Daily cleared in ${state.moves} moves (${formatTime(finalMs)})${pbTag} · ${"★".repeat(stars)} · Streak ${myStats.currentStreak}d!`,
            "won"
          );
        } else {
          const key = String(state.lvl.number);
          myStats.sectorStars[key] = Math.max(myStats.sectorStars[key] || 0, stars);
          const prevMs = myStats.sectorTimes[key];
          if (prevMs == null || finalMs < prevMs) {
            myStats.sectorTimes[key] = finalMs;
            isNewPb = true;
          }
          const pbTag = isNewPb ? " · NEW PB!" : "";
          const suffix = currentIdx === LEVELS.length - 1 ? " All 100 sectors conquered!" : "";
          setStatus(
            `Docked in ${state.moves} moves (${formatTime(finalMs)})${pbTag} · ${"★".repeat(stars)}${"☆".repeat(3 - stars)}${suffix}`,
            "won"
          );
        }

        if (currentUser) {
          els.btnSaveScore.classList.add("hidden");
          syncStatsIfSignedIn(completedRun);
        } else if (Cloud) {
          pendingUnsavedRun = completedRun;
          els.btnSaveScore.classList.remove("hidden");
        }

        renderSectorPanel(false);
        renderBoard();
        return;
      }

      if (res.newlyCollected.length > 0 && state.collected.size === state.cores.size) {
        setStatus(
          res.warped
            ? "Warped and collected final core — Airlock E unlocked!"
            : "All energy cores online — Airlock E unlocked!"
        );
      } else if (state.clamps.has(curKey)) {
        playSound("clamp");
        spawnRadialBurst(cur[0], cur[1], "#58a6ff", 10, 20);
        setStatus(res.warped ? "Warped and engaged magnetic clamp." : "Magnetic clamp engaged.");
      } else if (res.warped) {
        setStatus(`Warped through wormhole drifting ${DIRS[dirKey].label.toLowerCase()}!`);
      } else {
        setStatus(`Drifted ${res.path.length - 1} cells ${DIRS[dirKey].label.toLowerCase()}.`);
      }

      renderBoard();
    }

    advance();
  }

  function undoMove() {
    stopGhost();
    if (animating) return;
    if (state.status === "won") {
      setStatus("Sector already cleared! Press R to replay for a faster time.");
      return;
    }
    if (state.history.length === 0) {
      setStatus("Nothing to undo.");
      return;
    }
    const prev = state.history.pop();
    const wasStopped = state.status !== "playing";
    state.pos = prev.pos;
    state.collected = prev.collected;
    state.moves = prev.moves;
    state.status = prev.status;
    state.trail = new Set();
    if (wasStopped && state.status === "playing" && state.moves > 0) {
      startTimerIfNeeded();
    } else if (state.moves === 0) {
      resetTimer();
    }
    setStatus("Reverted last thrust.");
    renderBoard();
  }

  function showHint() {
    stopGhost();
    if (animating || state.status !== "playing") return;
    const plan = solveBFS(state.pos, state.collected);
    if (plan && plan.length > 0) {
      const nextDir = DIRS[plan[0]];
      const noun = plan.length === 1 ? "move" : "moves";
      setStatus(
        `Nav computer suggests: ${nextDir.label} (${nextDir.key}) — ${plan.length} optimal ${noun} remaining.`
      );
    } else {
      setStatus("No winning path from here — press Undo (U) or Restart (R).", "crashed");
    }
  }

  function toggleGhostReplay() {
    if (ghostActive) {
      stopGhost(true);
      return;
    }
    if (animating) return;

    const optimalPlan = solveBFS(state.start, new Set());
    if (!optimalPlan || optimalPlan.length === 0) {
      setStatus("No optimal route available for Ghost Replay.");
      return;
    }

    ghostActive = true;
    ghostPos = [...state.start];
    ghostTrail = new Set([keyOf(state.start[0], state.start[1])]);
    els.btnGhost.textContent = "Stop Ghost (G)";
    els.btnGhost.classList.add("ghost-active");
    setStatus(`Ghost Replay: watching optimal ${optimalPlan.length}-move Par solution…`, "ghost");
    renderBoard();

    let moveIndex = 0;
    let gPos = [...state.start];
    let gCollected = new Set();

    function playNextMove() {
      if (!ghostActive) return;
      if (moveIndex >= optimalPlan.length) {
        setStatus(
          `Ghost Replay finished (${optimalPlan.length} moves, Par ${state.lvl.par}). Now try it yourself!`,
          "ghost"
        );
        ghostTimer = setTimeout(() => stopGhost(false), 1400);
        return;
      }

      const dk = optimalPlan[moveIndex];
      const dirInfo = DIRS[dk];
      const sim = simulateGlide(gPos, gCollected, dk);
      moveIndex += 1;
      setStatus(
        `Ghost [${moveIndex}/${optimalPlan.length}]: Thrust ${dirInfo.label} (${dirInfo.key})`,
        "ghost"
      );

      let stepIdx = 1;
      const stepDelay = Math.max(28, Math.min(55, Math.floor(220 / Math.max(1, sim.path.length - 1))));

      function stepCell() {
        if (!ghostActive) return;
        const prev = sim.path[stepIdx - 1];
        const cur = sim.path[stepIdx];
        ghostTrail.add(keyOf(prev[0], prev[1]));
        ghostPos = [...cur];
        renderBoard();

        const jumped = Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]) > 1;
        if (jumped) {
          spawnRadialBurst(cur[0], cur[1], "rgba(36, 224, 184, 0.7)", 10, 22);
        } else {
          spawnThrusterParticles(prev[0], prev[1], dirInfo.dr, dirInfo.dc, true);
        }

        if (stepIdx < sim.path.length - 1) {
          stepIdx += 1;
          ghostTimer = setTimeout(stepCell, jumped ? stepDelay + 60 : stepDelay);
          return;
        }

        gPos = sim.pos;
        gCollected = sim.collected;
        ghostTimer = setTimeout(playNextMove, 320);
      }

      stepCell();
    }

    ghostTimer = setTimeout(playNextMove, 300);
  }

  // Wire Firebase Auth state listener (gates all Firestore reads strictly inside onAuthStateChanged)
  if (Cloud) {
    Cloud.onAuthChange(async (user) => {
      if (unsubGlobal) {
        unsubGlobal();
        unsubGlobal = null;
      }
      currentUser = user;
      clearAuthNotice();

      if (!user) {
        globalPlayers = [];
        globalRuns = [];
        els.btnAuth.textContent = "Sign in with Google";
        renderSectorPanel(false);
        renderBoard();
        renderStatsModal();
        return;
      }

      els.btnAuth.textContent = `${(user.displayName || "Pilot").split(" ")[0]} · Sign Out`;
      try {
        const profile = await Cloud.fetchMyProfile(user.uid);
        if (profile) {
          mergeCloudProfile(profile);
        }
        await Cloud.savePlayerProfile(myStats);
      } catch (err) {
        console.error("Profile load/sync error:", err);
      }

      unsubGlobal = Cloud.subscribeGlobalTelemetry({
        onPlayers(players) {
          globalPlayers = players;
          if (!els.statsModal.classList.contains("hidden")) {
            renderStatsModal();
          }
        },
        onRuns(runs) {
          globalRuns = runs;
          if (!els.statsModal.classList.contains("hidden")) {
            renderStatsModal();
          }
        },
        onError(err) {
          showAuthNotice(err instanceof Error ? err.message : "Could not load live stats.");
        },
      });

      renderSectorPanel(false);
      renderBoard();
      renderStatsModal();
    });
  } else {
    els.btnAuth.classList.add("hidden");
  }

  // Event bindings
  document.querySelectorAll(".dpad-btn").forEach((btn) => {
    btn.addEventListener("click", () => executeMove(btn.dataset.dir));
  });

  els.btnStats.addEventListener("click", () => openStatsModal("personal"));
  els.btnCloseStats.addEventListener("click", closeStatsModal);
  els.statsModal.addEventListener("click", (e) => {
    if (e.target === els.statsModal) closeStatsModal();
  });
  els.tabPersonal.addEventListener("click", () => switchStatsTab("personal"));
  els.tabGlobal.addEventListener("click", () => switchStatsTab("global"));

  els.btnAuth.addEventListener("click", async () => {
    if (!Cloud) return;
    if (currentUser) {
      await Cloud.signOutPlayer();
    } else {
      await triggerGoogleSignInAndSync();
    }
  });
  els.btnSyncSignIn.addEventListener("click", async () => {
    if (!Cloud) return;
    if (currentUser) {
      await Cloud.signOutPlayer();
    } else {
      await triggerGoogleSignInAndSync();
    }
  });
  els.btnGlobalSignIn.addEventListener("click", triggerGoogleSignInAndSync);
  els.btnSaveScore.addEventListener("click", triggerGoogleSignInAndSync);

  els.btnDaily.addEventListener("click", () => initDailyChallenge());
  els.btnUndo.addEventListener("click", undoMove);
  els.btnRestart.addEventListener("click", () => {
    if (isDailyMode) initDailyChallenge();
    else initCampaignLevel(currentIdx);
  });
  els.btnHint.addEventListener("click", showHint);
  els.btnGhost.addEventListener("click", toggleGhostReplay);
  els.btnNext.addEventListener("click", () => {
    if (!isDailyMode && currentIdx < LEVELS.length - 1) initCampaignLevel(currentIdx + 1);
  });
  els.btnPrevSector.addEventListener("click", () => {
    if (!isDailyMode && currentIdx > 0) initCampaignLevel(currentIdx - 1);
  });
  els.btnNextSector.addEventListener("click", () => {
    if (!isDailyMode && currentIdx < LEVELS.length - 1) initCampaignLevel(currentIdx + 1);
  });
  els.jumpInput.addEventListener("change", () => {
    const val = parseInt(els.jumpInput.value, 10);
    if (!Number.isNaN(val) && val >= 1 && val <= LEVELS.length) {
      initCampaignLevel(val - 1);
    } else if (!isDailyMode) {
      els.jumpInput.value = String(currentIdx + 1);
    }
  });
  els.btnSound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    els.btnSound.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";
    els.btnSound.setAttribute("aria-pressed", String(soundEnabled));
  });

  window.addEventListener("keydown", (e) => {
    if (!els.statsModal.classList.contains("hidden")) {
      if (e.key === "Escape") closeStatsModal();
      return;
    }
    if (document.activeElement === els.jumpInput) return;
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
      executeMove(keyMap[e.key]);
    } else if (e.key === "u" || e.key === "U") {
      undoMove();
    } else if (e.key === "r" || e.key === "R") {
      if (isDailyMode) initDailyChallenge();
      else initCampaignLevel(currentIdx);
    } else if (e.key === "h" || e.key === "H") {
      showHint();
    } else if (e.key === "g" || e.key === "G") {
      toggleGhostReplay();
    } else if (e.key === "Enter" && state.status === "won" && !isDailyMode && currentIdx < LEVELS.length - 1) {
      initCampaignLevel(currentIdx + 1);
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
    if (Math.abs(dx) > Math.abs(dy)) {
      executeMove(dx > 0 ? "RIGHT" : "LEFT");
    } else {
      executeMove(dy > 0 ? "DOWN" : "UP");
    }
  });

  window.addEventListener("resize", syncFxCanvasSize);

  // Boot
  if (Daily) {
    todayStr = Daily.getLocalDateStr();
    dailyLevel = Daily.generateDailyLevel(todayStr);
  }
  if (LEVELS.length > 0) {
    initCampaignLevel(0);
  }
})();
