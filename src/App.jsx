import { useCallback, useReducer, useState } from "react";
import SunTraceScene from "./components/sunTraceScene";
import ControlPanel from "./components/ControlPanel";
import CalendarChallenge from "./components/CalendarChallenge";
import { DEFAULT_OBSERVER_UNCERTAINTY_M } from "./lib/uncertainty.js";
import { INITIAL_CHALLENGE, OUTSIDE, challengeReducer } from "./lib/calendarChallenge.js";
import "./App.css";

const DEFAULT_SETTINGS = {
  date: "2026-06-21",
  event: "sunrise",
  horizonMode: "terrain", // "terrain" (SDK elevation; all-distance main + far-only comparison) | "manual"
  horizonAltDeg: 0,
  refraction: false,
  showStatic: true,
  uncertaintyM: DEFAULT_OBSERVER_UNCERTAINTY_M, // ± metres, ASSUMPTION
  showUncertainty: true,
};

function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState("loading");
  const [evidence, setEvidence] = useState(null);
  const [challenge, dispatch] = useReducer(challengeReducer, INITIAL_CHALLENGE);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const handleTowerPick = useCallback((id) => dispatch({ type: "GUESS", id }), []);

  // Calendar Challenge: clicks in the scene pick a tower only while a guess is open.
  const pickEnabled = challenge.phase === "guess";
  const showGuess = (challenge.phase === "guess" || challenge.phase === "reveal") && challenge.guess !== OUTSIDE;
  const guessTowerId = showGuess ? challenge.guess : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header style={{ padding: "8px 16px" }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>SunTrace</h1>
        <p style={{ margin: 0, fontSize: 13 }}>Chankillo Solar Calendar Explorer</p>
      </header>
      <main style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <aside style={{ width: 340, flexShrink: 0, overflowY: "auto" }}>
          <CalendarChallenge
            challenge={challenge}
            dispatch={dispatch}
            settings={settings}
            onChange={updateSettings}
            analysis={analysis}
            status={status}
          />
          <ControlPanel settings={settings} onChange={updateSettings} analysis={analysis} status={status} evidence={evidence} />
        </aside>
        <section className="scene-container" style={{ flex: 1, minWidth: 0, height: "100%" }}>
          <SunTraceScene
            settings={settings}
            onAnalysis={setAnalysis}
            onStatus={setStatus}
            onEvidence={setEvidence}
            pickEnabled={pickEnabled}
            onTowerPick={handleTowerPick}
            guessTowerId={guessTowerId}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
