/**
 * SunTrace Calendar Challenge — game logic (pure functions, no UI).
 *
 * Each round shows a date. The player guesses which tower the Sun rises behind, as seen from the
 * Western Observing Point (INFERRED), or says the sunrise falls outside the tower span. The answer
 * comes from the SAME pipeline as the main result (modern sky model + all-distance terrain horizon
 * + observer-uncertainty corridor), so every answer is SIMULATED and PRELIMINARY.
 *
 * Scoring:
 * - exact (3):     the nearest tower by azimuth (or "outside" when the Sun is beyond both ends)
 * - plausible (1): a tower touched by the observer-uncertainty corridor (ASSUMPTION, user-set ± m)
 * - miss (0)
 * "Exact" is an agreement with a modern simulation, not evidence of ancient intent.
 */

export const ROUNDS = 5;
export const POINTS = { exact: 3, plausible: 1, miss: 0, unscored: 0 };
export const OUTSIDE = "outside";
const MIN_GAP_DAYS = 7;
const DAY_MS = 86400000;

export const INITIAL_CHALLENGE = {
  phase: "idle", // "idle" | "guess" | "reveal" | "finished"
  dates: [],
  round: 0,
  guess: null,
  results: [],
  savedSettings: null,
};

export function challengeReducer(state, action) {
  switch (action.type) {
    case "START":
      return {
        phase: "guess",
        dates: action.dates,
        round: 0,
        guess: null,
        results: [],
        savedSettings: action.savedSettings ?? null,
      };
    case "GUESS":
      if (state.phase !== "guess" || action.id === null || action.id === undefined) return state;
      return { ...state, guess: action.id };
    case "REVEAL":
      if (state.phase !== "guess" || state.guess === null) return state;
      return { ...state, phase: "reveal" };
    case "NEXT": {
      if (state.phase !== "reveal" || !action.key || !action.score) return state;
      const results = [
        ...state.results,
        { date: state.dates[state.round], guess: state.guess, key: action.key, score: action.score },
      ];
      const round = state.round + 1;
      if (round >= state.dates.length) return { ...state, results, phase: "finished" };
      return { ...state, results, round, guess: null, phase: "guess" };
    }
    case "EXIT":
      return INITIAL_CHALLENGE;
    default:
      return state;
  }
}

/** n distinct random dates in the given year, at least MIN_GAP_DAYS apart (call from an event handler, not render). */
export function pickDates(year, n = ROUNDS, rng = Math.random) {
  const y = Number.isFinite(year) ? year : new Date().getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  const days = Math.round((Date.UTC(y + 1, 0, 1) - start) / DAY_MS);
  const picked = [];
  let attempts = 0;
  while (picked.length < n && attempts < 1000) {
    attempts += 1;
    const doy = Math.floor(rng() * days);
    if (picked.every((p) => Math.abs(p - doy) >= MIN_GAP_DAYS)) picked.push(doy);
  }
  return picked.map((doy) => new Date(start + doy * DAY_MS).toISOString().slice(0, 10));
}

export function formatDay(date) {
  if (!date) return "—";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** True when the analysis was computed for this round's date with the challenge settings. */
export function analysisMatches(analysis, date) {
  const used = analysis?.settingsUsed;
  return Boolean(
    analysis &&
      !analysis.pending &&
      used &&
      used.date === date &&
      used.event === "sunrise" &&
      used.horizonMode === "terrain" &&
      !used.refraction
  );
}

/** Answer key from a runAnalysis() result (+ uncertainty). Everything here is SIMULATED. */
export function answerKey(analysis) {
  if (!analysis?.ok) return { ok: false, message: analysis?.message || "No result for this date." };
  if (!analysis.applicable) return { ok: false, message: analysis.summary };
  const per = analysis.comparison?.perTower ?? [];
  const diffs = per.map((t) => t.diffDeg).filter(Number.isFinite);
  // Sun beyond both ends of the tower row: every signed difference has the same sign.
  const outside = diffs.length > 0 && (diffs.every((d) => d > 0) || diffs.every((d) => d < 0));
  const un = analysis.uncertainty && !analysis.uncertainty.error ? analysis.uncertainty : null;
  return {
    ok: true,
    azimuthDeg: analysis.event.azimuthDeg,
    timeUTC: analysis.event.timeUTC,
    nearestId: analysis.comparison.nearest.id,
    nearestDiffDeg: analysis.comparison.nearest.diffDeg,
    outside,
    corridorIds: un ? un.inside.map((t) => t.id) : [],
    uncertaintyM: un ? un.uncertaintyM : null,
    summary: analysis.summary,
    horizonFallback: Boolean(analysis.horizon?.error),
  };
}

const same = (a, b) => a !== null && a !== undefined && String(a) === String(b);

export function scoreGuess(guess, key) {
  if (!key?.ok) return { verdict: "unscored", points: POINTS.unscored };
  const exact = key.outside ? guess === OUTSIDE : same(guess, key.nearestId);
  if (exact) return { verdict: "exact", points: POINTS.exact };
  if (guess !== OUTSIDE && key.corridorIds.some((id) => same(guess, id))) {
    return { verdict: "plausible", points: POINTS.plausible };
  }
  return { verdict: "miss", points: POINTS.miss };
}

export const VERDICT_TEXT = {
  exact: "Exact — matches the simulated answer",
  plausible: "Plausible — inside the observer-uncertainty corridor (ASSUMPTION)",
  miss: "Miss",
  unscored: "Not scored — no usable result for this date",
};

export function describeGuess(guess) {
  if (guess === null || guess === undefined) return "none yet";
  return guess === OUTSIDE ? "Outside the tower span" : `Tower ${guess}`;
}

export function describeAnswer(key) {
  if (!key?.ok) return "—";
  const d = Number.isFinite(key.nearestDiffDeg) ? key.nearestDiffDeg.toFixed(2) : "—";
  return key.outside
    ? `Outside the tower span (nearest: Tower ${key.nearestId}, Δ ${d}°)`
    : `Tower ${key.nearestId} (Δ ${d}°)`;
}

export function totalPoints(results) {
  return results.reduce((sum, r) => sum + (r.score?.points ?? 0), 0);
}

/** Tower ids from comparison.perTower, sorted numerically where possible. */
export function towerIdsFrom(analysis) {
  const per = analysis?.ok ? analysis.comparison?.perTower ?? [] : [];
  return per
    .map((t) => t.id)
    .filter((id) => id !== null && id !== undefined)
    .sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)));
}
