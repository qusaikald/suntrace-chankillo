## SunTrace — Milestone 05 Handoff: Interactive Solar-Alignment Tool (PRELIMINARY)

**Source of truth for the next chat.** It supersedes 04-web-proof-of-concept-handoff.md for current state.
Project: SunTrace — Chankillo Solar Calendar Explorer (personal learning + ArcGIS portfolio project)
Owner: Qussai Abu Awwad
Repo: https://github.com/qusaikald/suntrace-chankillo (branch main)

### 0. INSTRUCTIONS FOR THE AI (read first)

**Operating mode: code-first, high autonomy** (unchanged from the Milestone 04 handoff).
- Deliver complete, paste-ready code: full file contents, full path, and NEW or REPLACE ENTIRE FILE for each.
- Make routine decisions yourself (naming, structure, styling, commit messages). Do not ask for confirmation.
- One response = one complete working increment: all files + run commands + commit commands. One checkpoint per batch.
- PowerShell commands one per code block. Terminal is at C:\Users\QKA\Documents\suntrace-chankillo>.
- When the user pastes an error, return the corrected full file.
- Explanations 1–3 lines per batch. Only ask for what you cannot know (terminal output, screenshots, judgments only the user can make).
- **Use the ArcGIS Maps SDK for JavaScript wherever it fits** (this is a product-mastery project). Plain JS only where the SDK has no equivalent (sun position).

**Non-negotiable integrity rules**
- Never invent coordinates, accuracy values or archaeological facts. Compute from data or label as unknown.
- Every feature/result keeps an evidence label: DOCUMENTED | INFERRED | RECONSTRUCTED | HYPOTHESIS | SIMULATED | UNCERTAIN.
- Modern solar calculations are SIMULATED, never proof. Observer and towers are INFERRED; results are PRELIMINARY.
- Do not delete or overwrite RAW data. The OBJ model stays untouched.

### 1. Environment
- Windows, PowerShell 5.1, VS Code. Repo: C:\Users\QKA\Documents\suntrace-chankillo. Dev server: `npm run dev` → http://localhost:5173/
- `@arcgis/core` 5.2.9, `@arcgis/map-components` 5.2.9, Calcite Components 5.2.x, React + Vite.
- ArcGIS Pro project: C:\Users\QKA\Documents\SunTrace_Data\02_WORKING\SunTrace_Chankillo\SunTrace_Chankillo.aprx (CRS UTM 17S; GeoJSON exports are WGS84).
- SDK 5.2 function names are used directly (e.g. `centroidExecute`, `geodeticUtilsCalculateDistanceAndAzimuth`, `geodesicBufferExecute`, `intersectsExecute`).

### 2. What is DONE in Milestone 05

| File | Role | Tool |
|---|---|---|
| src/lib/solar.js | Sunrise/sunset azimuth, declination, optional horizon altitude, refraction, limb (NOAA algorithm) | Plain JS |
| src/lib/alignment.js | Tower centroids, geodesic azimuth/distance, tower comparison | SDK operators |
| src/lib/analysis.js | `runAnalysis`, `sightlineEnd` (display sightline matched to the SDK geodesic azimuth) | SDK + plain JS |
| src/lib/horizon.js | Terrain horizon from `ElevationLayer.queryElevation` samples (100 m steps to 25 km, curvature included), solved with the solar engine by iteration | SDK + plain JS |
| src/lib/uncertainty.js | Observer-error corridor (geodesic buffer of the Sun line) and tower-footprint intersection | SDK operators |
| src/lib/selfCheck.js | Dev-only console sanity check (must reproduce about 66.2° / 113.8° with a flat horizon) | SDK + plain JS |
| src/components/ControlPanel.jsx | Calcite panel: date, presets, sunrise/sunset, horizon mode, observer ±m, toggles, results | Calcite |
| src/components/sunTraceScene.jsx | Scene, 4 GeoJSON layers, live sightline, corridor, highlight | SDK |
| src/App.jsx | Hosts panel and scene; settings and analysis state lifted here | React |

Commits: Batch 1 `293cca3`, Batch 2 `6676684`, Batch 3 `3a4b850`, Batch 4 and docs (see git log).

### 3. Verified results (browser, 21 June 2026, sunrise, terrain horizon, observer ±20 m)

| Item | Value | Evidence |
|---|---|---|
| Sun azimuth | 64.94° | SIMULATED |
| Time | 06:58 Peru time | SIMULATED |
| Declination | 23.438° | SIMULATED |
| Terrain horizon | 6.06° at 6.4 km (ground 863 m) | SIMULATED (modern DEM) |
| Flat-horizon azimuth | 66.21° (shift −1.27°) | SIMULATED |
| Nearest tower | Tower 1, outside span, 5.13° north of it | SIMULATED / PRELIMINARY |
| Observer ±20 m | ≈ ±4.9° at the closest tower (232 m away) | ASSUMPTION |
| Towers touched by corridor | Tower 1 | ASSUMPTION-based |
| Observer shift for Tower 1 to line up | ≈ 21 m sideways | ASSUMPTION-based |

- Bearing to Tower 1 in the web app is 70.07° (64.94° + 5.13°), matching ArcGIS Pro.
- The terrain horizon moves the June sunrise further from the towers (about 3.9° off with a flat horizon, 5.13° with terrain).
- December solstice, equinox and sunset values have not been recorded yet; read them from the app, do not assume them.
- **Interpretation:** the pipeline works end to end. Alignment is NOT validated. "Corridor touches a tower" means alignment cannot be ruled out at that observer error; it is not evidence of alignment.

### 4. Known limitations
- Observer point is digitized from Ghezzi & Ruggles 2007 Fig. 2 (3 ridge control points); off-ridge accuracy unverified (estimated tens of metres).
- Tower footprints are imagery-derived, not surveyed. Tower IDs in the data are plain numbers ("1"…"13").
- Terrain horizon uses a modern DEM along one azimuth ray; the uncertainty corridor holds the horizon fixed.
- The corridor half-width is a user assumption (default 20 m, max 200 m).
- The sunset case reports "not applicable" because the towers lie east of the observer.

### 5. NEXT WORK (choose with the user; do not start without a decision)
1. **Data-accuracy track (highest value):** find a published coordinate or better-controlled plan for the Western Observing Point, or add 2–3 off-ridge control points; validate tower footprints; re-run the ArcPy alignment script, re-export GeoJSON, replace files in public/data/, commit.
2. Record and document December solstice and equinox results from the app.
3. Evidence panel: show each layer's evidence label and source in the UI.
4. Calendar Challenge, additional observation points, ArcGIS Online WebScene, deployment (all from the README roadmap).

### 6. Checkpoint protocol
After each batch the user returns ONE of: terminal output of `npm run dev` / `git push`, one browser screenshot, or the exact error text. The AI then returns the next complete batch or the full fixed file.

### 7. Kick-off prompt for the next chat
We are continuing SunTrace. Read 05-solar-tool-handoff.md as the source of truth.
Follow Section 0 (code-first, high autonomy, full files, one checkpoint per batch, use the ArcGIS SDK where it fits).
Start from Section 5. Ask me which item to do first only if the choice changes the work.