import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);

export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeDisplayName(raw) {
  const cleaned = String(raw || "Pilot").trim().slice(0, 60);
  return cleaned || "Pilot";
}

function clampInt(val, min, max) {
  const n = Math.trunc(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function sanitizeSectorStars(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    const num = Number(k);
    if (Number.isInteger(num) && num >= 1 && num <= 100) {
      out[String(num)] = clampInt(v, 1, 3);
    }
  }
  return out;
}

function sanitizeSectorTimes(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    const num = Number(k);
    if (Number.isInteger(num) && num >= 1 && num <= 100) {
      out[String(num)] = clampInt(v, 10, 3600000);
    }
  }
  return out;
}

function sanitizeDailyRecords(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  const isoRe = /^\d{4}-\d{2}-\d{2}$/;
  const entries = Object.entries(raw).filter(([k]) => isoRe.test(k)).slice(-60);
  for (const [k, v] of entries) {
    if (v && typeof v === "object") {
      out[k] = {
        moves: clampInt(v.moves, 1, 999),
        stars: clampInt(v.stars, 1, 3),
        timeMs: clampInt(v.timeMs, 10, 3600000),
      };
    }
  }
  return out;
}

function computeStarsFromMoves(moves, par) {
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}

export function isEmbeddedIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === "127.0.0.1") {
    url.hostname = "localhost";
  }
  return url.toString();
}

export async function signInWithGoogle() {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === "127.0.0.1") {
    standaloneUrl.hostname = "localhost";
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err) {
    const code = err && typeof err === "object" ? err.code : "";
    const wrapped = new Error(err instanceof Error ? err.message : String(err));
    wrapped.code = code;
    wrapped.needsBrowserOpen =
      isEmbeddedIframe() ||
      code === "auth/popup-blocked" ||
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request" ||
      code === "auth/unauthorized-domain";
    wrapped.standaloneUrl = standaloneUrl.toString();
    throw wrapped;
  }
}

export async function signOutPlayer() {
  await signOut(auth);
}

export function getCurrentUser() {
  return auth.currentUser;
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function fetchMyProfile(uid) {
  const profilePath = `players/${uid}`;
  const progressPath = `players/${uid}/private/progress`;
  let summary = null;
  let progress = null;

  try {
    const snap = await getDoc(doc(db, "players", uid));
    summary = snap.exists() ? snap.data() : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  try {
    const progSnap = await getDoc(doc(db, "players", uid, "private", "progress"));
    progress = progSnap.exists() ? progSnap.data() : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, progressPath);
  }

  if (!summary && !progress) return null;
  return {
    ...(summary || {}),
    sectorStars: (progress && progress.sectorStars) || {},
    sectorTimes: (progress && progress.sectorTimes) || {},
    dailyRecords: (progress && progress.dailyRecords) || {},
  };
}

export async function savePlayerProfile(stats) {
  let user = auth.currentUser;
  if (!user) {
    user = await signInWithGoogle();
    if (!user) return null;
  }

  const uid = user.uid;
  const profilePath = `players/${uid}`;
  const progressPath = `players/${uid}/private/progress`;

  const sectorStars = sanitizeSectorStars(stats.sectorStars);
  const sectorTimes = sanitizeSectorTimes(stats.sectorTimes);
  const dailyRecords = sanitizeDailyRecords(stats.dailyRecords);

  const starValues = Object.values(sectorStars);
  const totalStars = clampInt(
    starValues.reduce((sum, s) => sum + s, 0),
    0,
    300
  );
  const sectorsCleared = clampInt(starValues.length, 0, 100);
  const timeValues = Object.values(sectorTimes);
  const fastestClearMs =
    timeValues.length > 0 ? clampInt(Math.min(...timeValues), 10, 3600000) : 0;

  const totalClears = clampInt(stats.totalClears, 0, 1000000);
  const totalRuns = Math.max(totalClears, clampInt(stats.totalRuns, 0, 1000000));
  const currentStreak = clampInt(stats.currentStreak, 0, 10000);
  const bestStreak = Math.max(currentStreak, clampInt(stats.bestStreak, 0, 10000));

  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(stats.lastCompletedDaily || "")
    ? stats.lastCompletedDaily
    : "";

  const summaryPayload = {
    ownerId: uid,
    displayName: sanitizeDisplayName(user.displayName || "Pilot"),
    totalRuns,
    totalClears,
    totalCrashes: clampInt(stats.totalCrashes, 0, 1000000),
    totalStars,
    sectorsCleared,
    totalMovesOnClears: clampInt(stats.totalMovesOnClears, 0, 10000000),
    totalParOnClears: clampInt(stats.totalParOnClears, 0, 10000000),
    currentStreak,
    bestStreak,
    lastCompletedDaily: isoDate,
    fastestClearMs,
    updatedAt: serverTimestamp(),
  };

  const progressPayload = {
    ownerId: uid,
    sectorStars,
    sectorTimes,
    dailyRecords,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "players", uid), summaryPayload, { merge: false });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }

  try {
    await setDoc(doc(db, "players", uid, "private", "progress"), progressPayload, {
      merge: false,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, progressPath);
  }

  return { ...summaryPayload, sectorStars, sectorTimes, dailyRecords };
}

export async function recordCompletedRun(run) {
  let user = auth.currentUser;
  if (!user) {
    user = await signInWithGoogle();
    if (!user) return null;
  }

  const uid = user.uid;
  const mode = run.mode === "daily" ? "daily" : "campaign";
  const sectorNumber = mode === "daily" ? 0 : clampInt(run.sectorNumber, 1, 100);
  const moves = clampInt(run.moves, 1, 999);
  const par = clampInt(run.par, 1, 100);
  const stars = computeStarsFromMoves(moves, par);

  const payload = {
    ownerId: uid,
    playerName: sanitizeDisplayName(user.displayName || "Pilot"),
    mode,
    sectorNumber,
    sectorName: String(run.sectorName || "Sector").trim().slice(0, 80) || "Sector",
    moves,
    par,
    stars,
    timeMs: clampInt(run.timeMs, 10, 3600000),
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, "runs"), payload);
    return { id: ref.id, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, "runs");
  }
}

export function subscribeGlobalTelemetry({ onPlayers, onRuns, onError }) {
  if (!auth.currentUser) {
    return () => {};
  }

  const playersQuery = query(
    collection(db, "players"),
    orderBy("totalStars", "desc"),
    limit(100)
  );
  const runsQuery = query(
    collection(db, "runs"),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const unsubPlayers = onSnapshot(
    playersQuery,
    (snap) => {
      const players = [];
      snap.forEach((d) => players.push({ id: d.id, ...d.data() }));
      onPlayers(players);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, "players");
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );

  const unsubRuns = onSnapshot(
    runsQuery,
    (snap) => {
      const runs = [];
      snap.forEach((d) => runs.push({ id: d.id, ...d.data() }));
      onRuns(runs);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, "runs");
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );

  return () => {
    unsubPlayers();
    unsubRuns();
  };
}
