## SunTrace — Milestone 07 Handoff: Horizon Profile Test (PRELIMINARY)

**Source of truth for the next chat.** It supersedes 06-solar-tool-handoff.md for current state. Section 0 and the accuracy rules in 06 still apply.
Project: SunTrace — Chankillo Solar Calendar Explorer (personal learning + ArcGIS portfolio project)
Owner: Qussai Abu Awwad
Repo: https://github.com/qusaikald/suntrace-chankillo (branch main)

### 0. INSTRUCTIONS FOR THE AI (read first)

**Operating mode: code-first, high autonomy.**
- Deliver complete, paste-ready code: full file contents, full path, and NEW or REPLACE ENTIRE FILE for each.
- Make routine decisions yourself (naming, structure, styling, commit messages). Do not ask for confirmation.
- One response = one complete working increment: all files + run commands + commit commands. One checkpoint per batch.
- PowerShell commands one per code block. Terminal is at C:\Users\QKA\Documents\suntrace-chankillo>.
- When the user pastes an error, return the corrected full file.
- Explanations 1-3 lines per batch. Only ask for what you cannot know (terminal output, screenshots, judgments only the user can make).
- Use the ArcGIS Maps SDK for JavaScript and Calcite wherever they fit. Plain JS only where the SDK has no equivalent.
- The user is short on time: do only what the batch needs.

**Accuracy rules (locked):**
- Never invent coordinates, sources, accuracy values or results. Use only values from files, screenshots or cited sources.
- Label everything: DOCUMENTED, INFERRED, SIMULATED, ASSUMPTION, HYPOTHESIS, UNCERTAIN.
- Separate confirmed results from hypotheses. A modern simulation is not archaeological proof.
- Before writing code that edits existing files, ask for the current file contents if they were not attached.
- The AI cannot read the GitHub repo. Ask the user to attach any file it needs to edit.

### 1. Current state (confirmed)

- Web app: React + Vite + ArcGIS Maps SDK for JavaScript (scene component) + Calcite. `npm run lint` and `npm run build` passed on 21 Dec 2026 after this milestone's changes.
- Files changed in this milestone: `src/lib/horizon.js`, `src/App.jsx`, `src/components/ControlPanel.jsx`, `src/lib/uncertainty.js` (one-word lint fix: `catch (err)` → `catch`). `sunTraceScene.jsx` was not changed: it already passes the whole `settings` object to `solveTerrainHorizon`.
- Commit for this milestone: see `git log --oneline -3` (hash not recorded here).
- New in the app:
  - Setting `horizonIgnoreNearM` (0 or 500). Switch label: "Terrain: ignore the first 500 m (SIMULATED test)".
  - `horizon.js` caches the RAW profile per azimuth (distance, ground elevation, angle). The ignore-near filter runs after the cache, so toggling it causes no extra elevation queries.
  - With the switch on, the Result block shows a "Near-ridge effect (SIMULATED)" line comparing the all-distance and ignore-near azimuths.
  - Dev-only "Horizon profile (SIMULATED · dev only)" block: observer ground height, 100/200/300 m table, highest angle by distance band, SVG chart (first 2 km), elevation-service info. The same profile prints to the browser console in dev mode.
- Elevation service: requested DEM resolution 30 m (option accepted). The returned resolution is NOT exposed by `queryElevation` → **UNCERTAIN**. The service tile pyramid finest level (2.39 per pixel, WKID 102100) is not the DEM's native resolution.

### 2. Evidence labels (unchanged from 06)

| Layer | Label |
|---|---|
| UNESCO site reference | DOCUMENTED |
| Thirteen Towers | INFERRED |
| Western Observing Point | INFERRED (Ghezzi & Ruggles 2007, Science 315, Fig. 2; 3 ridge control points) |
| Solstice sightlines (static) | SIMULATED |
| Selected-date sightline and terrain horizon | SIMULATED |
| Observer-uncertainty corridor | ASSUMPTION |

### 3. Verified results (browser, sunrise, terrain horizon, observer ±20 m, SIMULATED / PRELIMINARY)

**Dec solstice: horizon test (from the app and a screenshot of the profile block)**

| Item | Terrain, all distances | Terrain, ignoring first 500 m |
|---|---|---|
| Sun azimuth | 112.71° | 113.36° |
| Terrain horizon | 6.81° at 0.2 km | 2.46° at 7.6 km (ground 511 m) |
| Flat-horizon azimuth | not recorded | 113.79° (shift −0.43°) |
| Nearest tower | 12 (Δ −0.15°) | 12 (Δ −0.80°) |
| Towers touched by ±20 m corridor | 11, 12, 13 | 11, 12, 13 |

- Observer ground 178.2 m. Profile along 113.36°: 100 m → 178.0 m (−0.2 m rise, −1.07°); 200 m → 203.6 m (+25.4 m, 6.75°); 300 m → 198.1 m (+19.9 m, 3.47°).
- Highest angle by band (113.36° profile): 0–500 m 6.75° at 200 m; 500–2000 m 0.56° at 1300 m; 2000–25000 m 2.46° at 7600 m. Samples 250/250.
- Closest tower (12) is 236 m from the observer. Uncertainty ±20 m ≈ ±4.9° at tower 12; tower 12 needs a sideways observer shift of about 3 m (ignoring first 500 m).
- Near-ridge effect on the azimuth: 0.65°.

**Mar and Sep equinox (from handoff 06, all-distance terrain horizon only; ignore-first-500 m NOT yet tested)**

| Item | Mar equinox | Sep equinox |
|---|---|---|
| Sun azimuth | 89.08° | 88.82° |
| Terrain horizon | 5.75° at 0.2 km | 5.73° at 0.2 km |
| Nearest tower | 6 (Δ 0.78°) | 6 (Δ 1.04°) |
| Towers touched by ±20 m corridor | 5, 6, 7 | 5, 6, 7 |

**HYPOTHESIS, supported for Dec, not confirmed:** the 0.2 km obstruction is the ridge under the towers. It fits the numbers (rise of 25 m by 200 m that persists at 300 m; nearest tower 236 m away) but a 100 m sampling step cannot place the crest, and a mound or a DEM artifact would look the same. Mar and Sep are untested.

"Touched" means alignment cannot be ruled out at that observer error. It is not evidence of alignment. Alignment is NOT validated.

### 4. Known issues and open items

1. **Observer accuracy (Item 1, biggest effect on the science).** The observer is digitized from a plan georeferenced with only 3 ridge control points (±tens of m, unverified). Find a published coordinate or better control, source every number, and mark anything unsourced UNCERTAIN. Needs ArcGIS Pro work: update the point, re-run the alignment script, re-export the GeoJSON files, replace `public/data/`. Own chat.
2. **Modelling decision (user's call):** if the 0.2 km obstruction is the tower ridge, a terrain horizon that includes it treats the target as the horizon. Decide whether the app's default should be "all distances", "ignore first 500 m", or both reported side by side. For Dec the touched set is the same either way.
3. **Finish the horizon test:** Mar and Sep with "ignore first 500 m" on. Record the Near-ridge effect line, the "closest tower … m away" value and the 100/200/300 m rows.
4. **Record missing results:** June solstice (terrain) and sunset cases.
5. **Source field in `Chankillo_Towers.geojson`** has two spellings of the same source. The panel merges them. Clean the data at the next re-export.
6. **Optional:** `npm run build` warns that the main chunk is about 6.3 MB (ArcGIS SDK). Advisory only; skip unless deploying.
7. Roadmap items from 05 Section 5, Item 4 stay later than the accuracy work.

### 5. Suggested order

1. Finish the Mar and Sep horizon test (screenshots only, about 10 minutes), then record the results in Section 3.
2. Item 1 (observer accuracy) as its own chat.
3. Record June and sunset results.
4. Roadmap items.

### 6. Kick-off prompt for the next chat

We are continuing SunTrace. Read 07-horizon-test-handoff.md as the source of truth. Follow Section 0 (code-first, high autonomy, full files, one checkpoint per batch, use the ArcGIS SDK where it fits). Start from Section 5. Ask me which item to do first only if the choice changes the work.
