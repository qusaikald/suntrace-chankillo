import "@esri/calcite-components/components/calcite-block";
import "@esri/calcite-components/components/calcite-button";
import "@esri/calcite-components/components/calcite-notice";
import "@esri/calcite-components/components/calcite-chip";
import {
  ROUNDS,
  POINTS,
  OUTSIDE,
  VERDICT_TEXT,
  pickDates,
  formatDay,
  analysisMatches,
  answerKey,
  scoreGuess,
  describeGuess,
  describeAnswer,
  totalPoints,
  towerIdsFrom,
} from "../lib/challengeLogic.js";

const fmt = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : "—");
const peruTime = (d) =>
  d instanceof Date && !Number.isNaN(d.getTime())
    ? d.toLocaleTimeString("en-GB", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" })
    : "—";
const DIVIDER = "1px solid var(--calcite-color-border-3, #ccc)";
const TEXT = { fontSize: 13, lineHeight: 1.6 };

function TowerPicker({ ids, guess, onPick }) {
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 12 }}>Or pick here:</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
        {ids.map((id) => (
          <calcite-button
            key={id}
            scale="s"
            appearance={String(guess) === String(id) ? "solid" : "outline"}
            onClick={() => onPick(id)}
          >
            {id}
          </calcite-button>
        ))}
        <calcite-button scale="s" appearance={guess === OUTSIDE ? "solid" : "outline"} onClick={() => onPick(OUTSIDE)}>
          Outside the span
        </calcite-button>
      </div>
    </div>
  );
}

function CalendarChallenge({ challenge, dispatch, settings, onChange, analysis, status }) {
  const { phase, dates, round, guess, results } = challenge;
  const target = dates[round] ?? null;
  const year = Number(settings.date.slice(0, 4));
  const ids = towerIdsFrom(analysis);
  const score = totalPoints(results);
  const maxScore = ROUNDS * POINTS.exact;

  // Reveal: the answer is derived from the live analysis once it matches this round's date.
  const ready = phase === "reveal" && analysisMatches(analysis, target);
  const key = ready ? answerKey(analysis) : null;
  const roundScore = key ? scoreGuess(guess, key) : null;

  const start = () => dispatch({ type: "START", dates: pickDates(year, ROUNDS), savedSettings: challenge.savedSettings ?? settings });
  const pick = (id) => dispatch({ type: "GUESS", id });
  const reveal = () => {
    onChange({ date: target, event: "sunrise", horizonMode: "terrain", refraction: false });
    dispatch({ type: "REVEAL" });
  };
  const next = () => dispatch({ type: "NEXT", key, score: roundScore });
  const exit = () => {
    if (challenge.savedSettings) onChange(challenge.savedSettings);
    dispatch({ type: "EXIT" });
  };

  return (
    <calcite-block
      heading="Calendar Challenge"
      description="Guess where the Sun rises on a given date (SIMULATED)"
      collapsible
      expanded={phase !== "idle" ? true : undefined}
    >
      {phase === "idle" && (
        <div style={TEXT}>
          <p style={{ margin: "0 0 8px" }}>
            {ROUNDS} rounds. Each round gives you a date. Guess which tower the Sun rises behind, as seen from the
            Western Observing Point. Exact = {POINTS.exact} points, inside the uncertainty corridor = {POINTS.plausible}.
          </p>
          <calcite-button width="full" disabled={status !== "ready" ? true : undefined} onClick={start}>
            Start challenge
          </calcite-button>
        </div>
      )}

      {phase === "guess" && (
        <div style={TEXT}>
          <div>
            <strong>Round {round + 1} of {ROUNDS}</strong> · score {score}/{maxScore}
          </div>
          <div style={{ fontSize: 16, margin: "4px 0" }}>
            Sunrise on <strong>{formatDay(target)}</strong>
          </div>
          <div>Click the tower in the 3D scene where you think the Sun rises.</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
            Your guess:
            <calcite-chip scale="s" kind={guess === null ? "neutral" : "brand"} label={describeGuess(guess)}>
              {describeGuess(guess)}
            </calcite-chip>
          </div>
          {ids.length > 0 && <TowerPicker ids={ids} guess={guess} onPick={pick} />}
          <calcite-notice open kind="info" scale="s" style={{ marginTop: 8 }}>
            <div slot="message">
              Tip: you face east from the observer. June sunrises are at the north end of the row (Tower 1), December
              sunrises at the south end (Tower 13).
            </div>
          </calcite-notice>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <calcite-button disabled={guess === null ? true : undefined} onClick={reveal}>
              Reveal
            </calcite-button>
            <calcite-button appearance="outline" kind="neutral" onClick={exit}>
              Exit
            </calcite-button>
          </div>
        </div>
      )}

      {phase === "reveal" && (
        <div style={TEXT}>
          <div>
            <strong>Round {round + 1} of {ROUNDS}</strong> · sunrise on <strong>{formatDay(target)}</strong>
          </div>
          {!ready && (
            <calcite-notice open kind="brand" scale="s" style={{ marginTop: 8 }}>
              <div slot="message">
                Calculating the sunrise for {formatDay(target)}… The round is scored with Sunrise, Terrain horizon and
                refraction off. If you change those settings, the round waits.
              </div>
            </calcite-notice>
          )}
          {ready && key && !key.ok && (
            <calcite-notice open kind="warning" scale="s" style={{ marginTop: 8 }}>
              <div slot="message">{key.message} This round is not scored.</div>
            </calcite-notice>
          )}
          {ready && key && key.ok && (
            <div style={{ marginTop: 6 }}>
              <div><strong>Sun azimuth:</strong> {fmt(key.azimuthDeg)}° at {peruTime(key.timeUTC)} Peru time</div>
              <div><strong>Answer:</strong> {describeAnswer(key)}</div>
              <div><strong>Position:</strong> {key.summary}</div>
              <div>
                <strong>Corridor towers (±{fmt(key.uncertaintyM, 0)} m, ASSUMPTION):</strong>{" "}
                {key.corridorIds.length ? key.corridorIds.join(", ") : "none"}
              </div>
              <div><strong>Your guess:</strong> {describeGuess(guess)}</div>
              {key.horizonFallback && (
                <div><em>Terrain horizon was unavailable; the manual horizon value was used.</em></div>
              )}
            </div>
          )}
          {ready && roundScore && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
              <calcite-chip scale="s" kind={roundScore.verdict === "exact" ? "brand" : "neutral"} label={roundScore.verdict}>
                +{roundScore.points}
              </calcite-chip>
              <span>{VERDICT_TEXT[roundScore.verdict]}</span>
            </div>
          )}
          <calcite-notice open kind="warning" scale="s" style={{ marginTop: 8 }}>
            <div slot="message">
              The answer is a modern simulation from an inferred observer and inferred tower footprints. A match is not
              evidence of how the towers were used.
            </div>
          </calcite-notice>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <calcite-button disabled={ready ? undefined : true} onClick={next}>
              {round + 1 >= ROUNDS ? "See final score" : "Next round"}
            </calcite-button>
            <calcite-button appearance="outline" kind="neutral" onClick={exit}>
              Exit
            </calcite-button>
          </div>
        </div>
      )}

      {phase === "finished" && (
        <div style={TEXT}>
          <div style={{ fontSize: 16 }}>
            <strong>Final score: {score}/{maxScore}</strong>
          </div>
          <table style={{ borderCollapse: "collapse", width: "100%", margin: "6px 0", fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: DIVIDER }}>
                <th>Date</th>
                <th>Guess</th>
                <th>Answer</th>
                <th>Pts</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.date}>
                  <td>{formatDay(r.date)}</td>
                  <td>{r.guess === OUTSIDE ? "Outside" : r.guess}</td>
                  <td>{r.key.ok ? (r.key.outside ? `Outside (${r.key.nearestId})` : r.key.nearestId) : "—"}</td>
                  <td>{r.score.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ fontSize: 12 }}>
            Answers: nearest tower by azimuth (SIMULATED, modern sky and modern elevation model). Parentheses show the
            nearest tower when the Sun is beyond the row.
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <calcite-button onClick={start}>Play again</calcite-button>
            <calcite-button appearance="outline" kind="neutral" onClick={exit}>
              Exit
            </calcite-button>
          </div>
        </div>
      )}
    </calcite-block>
  );
}

export default CalendarChallenge;
