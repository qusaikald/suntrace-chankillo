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

#### 3. Verified results (browser, sunrise, terrain horizon, observer ±20 m)

All values are read from the app's Result block. Evidence: SIMULATED / PRELIMINARY (modern sky model, modern elevation model, inferred observer and towers). Dates are the app presets (21 Jun, 21 Dec, 20 Mar, 22 Sep).

| Item | Jun solstice | Dec solstice | Mar equinox | Sep equinox |
|---|---|---|---|---|
| Sun azimuth | 64.94° | 112.71° | 89.08° | 88.82° |
| Time (Peru) | 06:58 | 06:24 | 06:43 | 06:29 |
| Declination | 23.438° | −23.437° | −0.048° | 0.206° |
| Terrain horizon | 6.06° at 6.4 km (ground 863 m) | 6.81° at 0.2 km (ground 204 m) | 5.75° at 0.2 km (ground 200 m) | 5.73° at 0.2 km (ground 200 m) |
| Flat-horizon azimuth | 66.21° (shift −1.27°) | 113.79° (shift −1.08°) | 90.05° (shift −0.98°) | 89.79° (shift −0.96°) |
| Nearest tower | Tower 1, outside span, 5.13° north of it | Tower 12 (Δ −0.15°) | Tower 6 (Δ 0.78°) | Tower 6 (Δ 1.04°) |
| Position | outside the span, north of Tower 1 | between 12 and 13 (0.15° past 12, 4.74° short of 13) | between 5 and 6 (3.22° past 5, 0.78° short of 6) | between 5 and 6 (2.97° past 5, 1.04° short of 6) |
| Observer ±20 m (ASSUMPTION) | ≈ ±4.9° at 232 m | ≈ ±4.9° at 236 m | ≈ ±5.1° at 225 m | ≈ ±5.1° at 225 m |
| Towers touched by corridor | 1 | 11, 12, 13 | 5, 6, 7 | 5, 6, 7 |
| Observer shift for nearest tower | ≈ 21 m sideways | ≈ 1 m sideways | ≈ 3 m sideways | ≈ 4 m sideways |

- Bearing to Tower 1 in the web app is 70.07° (64.94° + 5.13°), matching ArcGIS Pro.
- June: the terrain horizon moves the sunrise further from the towers (about 3.9° off with a flat horizon, 5.13° with terrain).
- Sunset values are still not recorded; the sunset case reports "not applicable" because the towers lie east of the observer.
- **Observation (not a conclusion):** the Dec, Mar and Sep results all report the terrain horizon at 0.2 km, while June reports 6.4 km. **HYPOTHESIS, untested:** the elevation model is picking up the local ridge near the towers, not a distant horizon. Test: compare against Horizon = Manual at 0° and against the horizon profile for these azimuths.
- The ±20 m corridor (about ±5°) is wider than the gaps between the nearest-tower differences above, so "touched" does not separate one tower from its neighbours. It is not evidence of alignment.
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