(() => {
  "use strict";

  const DAILY_ROWS = 9;
  const DAILY_COLS = 12;

  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  function fnv1a32(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function createMulberry32(seed) {
    let state = seed >>> 0;
    return {
      nextUint32() {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
        t = (t ^ ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) >>> 0)) >>> 0;
        return (t ^ (t >>> 14)) >>> 0;
      },
      randInt(bound) {
        return this.nextUint32() % bound;
      },
    };
  }

  function getLocalDateStr(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function prevDateStr(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d - 1));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  }

  function solveGridBFS(grid) {
    const rows = grid.length;
    const cols = grid[0].length;
    const walls = new Set();
    const hazards = new Set();
    const clamps = new Set();
    const cores = new Map();
    const whCoords = [];
    let start = [1, 1];
    let exitKey = "";

    let coreBit = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        const k = r * cols + c;
        if (ch === "#") walls.add(k);
        else if (ch === "@") start = [r, c];
        else if (ch === "*") cores.set(k, 1 << coreBit++);
        else if (ch === "X") hazards.add(k);
        else if (ch === "+") clamps.add(k);
        else if (ch === "O") whCoords.push([r, c]);
        else if (ch === "E") exitKey = k;
      }
    }

    const allCoresMask = (1 << coreBit) - 1;
    const wormholes = new Map();
    if (whCoords.length === 2) {
      const [w1, w2] = whCoords;
      wormholes.set(w1[0] * cols + w1[1], w2);
      wormholes.set(w2[0] * cols + w2[1], w1);
    }

    function sim(r0, c0, mask0, dirIdx) {
      const [dr, dc] = DIRS[dirIdx];
      let r = r0;
      let c = c0;
      let mask = mask0;
      let warped = false;

      while (true) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) break;
        const nk = nr * cols + nc;
        if (walls.has(nk)) break;
        r = nr;
        c = nc;

        if (hazards.has(nk)) return { status: "crashed" };
        const bit = cores.get(nk);
        if (bit !== undefined) mask |= bit;
        if (nk === exitKey && mask === allCoresMask) {
          return { status: "won", r, c, mask, warped };
        }
        if (clamps.has(nk)) break;
        if (wormholes.has(nk) && !warped) {
          warped = true;
          const dest = wormholes.get(nk);
          r = dest[0];
          c = dest[1];
        }
      }
      return { status: "playing", r, c, mask, warped };
    }

    const startState = (start[0] * cols + start[1]) * 32 + 0;
    const visited = new Set([startState]);
    const queue = [{ r: start[0], c: start[1], mask: 0, steps: 0, usedWarp: false }];
    let head = 0;

    while (head < queue.length) {
      const cur = queue[head++];
      for (let d = 0; d < 4; d++) {
        const res = sim(cur.r, cur.c, cur.mask, d);
        if (res.status === "crashed") continue;
        const usedWarp = cur.usedWarp || res.warped;
        if (res.status === "won") {
          return { par: cur.steps + 1, usedWarp };
        }
        const key = (res.r * cols + res.c) * 32 + res.mask;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ r: res.r, c: res.c, mask: res.mask, steps: cur.steps + 1, usedWarp });
        }
      }
    }
    return null;
  }

  function generateDailyLevel(dateStr) {
    const isoDate = dateStr || getLocalDateStr();
    const seed = fnv1a32(`antigravity-daily:${isoDate}`);
    const rng = createMulberry32(seed);

    const rows = DAILY_ROWS;
    const cols = DAILY_COLS;
    const cornerVariant = seed % 4;
    let startPos;
    let exitPos;
    if (cornerVariant === 0) {
      startPos = [1, 1];
      exitPos = [rows - 2, cols - 2];
    } else if (cornerVariant === 1) {
      startPos = [1, cols - 2];
      exitPos = [rows - 2, 1];
    } else if (cornerVariant === 2) {
      startPos = [rows - 2, 1];
      exitPos = [1, cols - 2];
    } else {
      startPos = [rows - 2, cols - 2];
      exitPos = [1, 1];
    }

    const baseInner = [];
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (
          !(r === startPos[0] && c === startPos[1]) &&
          !(r === exitPos[0] && c === exitPos[1])
        ) {
          baseInner.push([r, c]);
        }
      }
    }

    const tilePlan = [
      ["O", 2],
      ["#", 14],
      ["X", 5],
      ["+", 4],
      ["*", 3],
    ];
    const need = tilePlan.reduce((acc, [, cnt]) => acc + cnt, 0);

    for (let attempt = 0; attempt < 2000; attempt++) {
      const pool = baseInner.slice();
      const chosen = [];
      for (let i = 0; i < need; i++) {
        const idx = rng.randInt(pool.length);
        chosen.push(pool[idx]);
        pool[idx] = pool[pool.length - 1];
        pool.pop();
      }

      const grid = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push(r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? "#" : ".");
        }
        grid.push(row);
      }
      grid[startPos[0]][startPos[1]] = "@";
      grid[exitPos[0]][exitPos[1]] = "E";

      let cursor = 0;
      for (const [ch, cnt] of tilePlan) {
        for (let k = 0; k < cnt; k++) {
          const [r, c] = chosen[cursor++];
          grid[r][c] = ch;
        }
      }

      const gridStrings = grid.map((row) => row.join(""));
      const solved = solveGridBFS(gridStrings);
      if (!solved) continue;

      const minPar = attempt < 1200 ? 9 : 6;
      const maxPar = attempt < 1200 ? 17 : 22;
      if (solved.par < minPar || solved.par > maxPar) continue;
      if (!solved.usedWarp && attempt < 1200) continue;

      return {
        number: 0,
        isDaily: true,
        date: isoDate,
        name: `Daily Drift · ${isoDate}`,
        subtitle: "Daily procedural orbital sector — solve at Par to build your streak.",
        par: solved.par,
        grid: gridStrings,
      };
    }

    throw new Error(`Could not generate daily challenge for ${isoDate}`);
  }

  function effectiveStreak(streakObj, todayStr) {
    if (!streakObj || !streakObj.lastCompletedDate) return 0;
    const last = streakObj.lastCompletedDate;
    if (last === todayStr || last === prevDateStr(todayStr)) {
      return streakObj.streak || 0;
    }
    return 0;
  }

  function recordDailyCompletion(streakObj, completedDate) {
    const cur = {
      streak: (streakObj && streakObj.streak) || 0,
      bestStreak: (streakObj && streakObj.bestStreak) || 0,
      lastCompletedDate: (streakObj && streakObj.lastCompletedDate) || null,
    };
    if (cur.lastCompletedDate === completedDate) return cur;

    let nextStreak = 1;
    if (cur.lastCompletedDate === prevDateStr(completedDate)) {
      nextStreak = cur.streak + 1;
    } else if (cur.lastCompletedDate && cur.lastCompletedDate > completedDate) {
      return cur;
    }

    return {
      streak: nextStreak,
      bestStreak: Math.max(cur.bestStreak, nextStreak),
      lastCompletedDate: completedDate,
    };
  }

  const api = {
    generateDailyLevel,
    getLocalDateStr,
    effectiveStreak,
    recordDailyCompletion,
  };

  if (typeof window !== "undefined") {
    window.AntigravityDaily = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
