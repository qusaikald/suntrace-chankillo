## SunTrace — Milestone 06 Handoff: Evidence Panel and Recorded Results (PRELIMINARY)

**Source of truth for the next chat.** It supersedes 05-solar-tool-handoff.md for current state. Section 0 and the accuracy rules in 05 still apply.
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

### 1. Current state (confirmed)

- Web app: React + Vite + ArcGIS Maps SDK for JavaScript (scene component) + Calcite.
- Files: src/App.jsx, src/components/ControlPanel.jsx, src/components/sunTraceScene.jsx, src/lib/alignment.js, analysis.js, horizon.js, uncertainty.js, selfCheck.js, evidence.js; data in public/data/ (Chankillo_Towers, Chankillo_Observation_Points, Chankillo_Reference_Points, Chankillo_Sightlines .geojson).
- Features working in the browser: date presets and picker, sunrise/sunset, terrain or manual horizon, refraction + upper limb option, observer-uncertainty corridor (default ±20 m, ASSUMPTION), tower highlighting, live sightline, and (new in this milestone) a collapsible "Evidence and sources" block in the panel that reads Evidence_Type, Accuracy_Status and Source from the GeoJSON attributes.
- Commits: Batch 1 `293cca3`, Batch 2 `6676684`, Batch 3 `3a4b850`, Batch 4 `9e2feca`, Batch 5 `1e9bde2` (from the 05 chat); Milestone 06 batch (evidence panel + results) `9cff48d`.
- Git prints LF→CRLF warnings on Windows. They are harmless.

### 2. Evidence labels (as shown in the panel)

| Layer | Label | Source shown |
|---|---|---|
| UNESCO site reference | DOCUMENTED | from the data |
| Thirteen Towers | INFERRED | World Imagery; visual interpretation (from the data) |
| Western Observing Point | INFERRED | Ghezzi & Ruggles 2007, Science 315, Fig. 2; digitized from a provisionally georeferenced plan (3 ridge control points) |
| Solstice sightlines (static) | SIMULATED | ArcGIS Pro alignment analysis, modern sky calculation |
| Selected-date sightline and terrain horizon | SIMULATED | modern sky model + modern elevation model |
| Observer-uncertainty corridor | ASSUMPTION | user-set observer error |

### 3. Verified results (browser, sunrise, terrain horizon, observer ±20 m, SIMULATED / PRELIMINARY)

| Item | Dec solstice | Mar equinox | Sep equinox |
|---|---|---|---|
| Sun azimuth | 112.71° | 89.08° | 88.82° |
| Time (Peru) | 06:24 | 06:43 | 06:29 |
| Declination | −23.437° | −0.048° | 0.206° |
| Terrain horizon | 6.81° at 0.2 km | 5.75° at 0.2 km | 5.73° at 0.2 km |
| Nearest tower | 12 (Δ −0.15°) | 6 (Δ 0.78°) | 6 (Δ 1.04°) |
| Towers touched by ±20 m corridor | 11, 12, 13 | 5, 6, 7 | 5, 6, 7 |

- Not yet recorded: June solstice with terrain horizon, and any sunset results.
- **Observation:** all three terrain-horizon results report the obstruction at 0.2 km. **HYPOTHESIS, untested:** the elevation model is picking up the local ridge near the towers rather than a distant horizon.
- "Touched" means alignment cannot be ruled out at that observer error. It is not evidence of alignment. Alignment is NOT validated.
**Horizon test, Dec solstice (browser, sunrise, ±20 m, SIMULATED / PRELIMINARY)**

| Item | Terrain, all distances | Terrain, ignoring first 500 m |
|---|---|---|
| Sun azimuth | 112.71° | 113.36° |
| Terrain horizon | 6.81° at 0.2 km | 2.46° at 7.6 km |
| Flat-horizon azimuth | not recorded | 113.79° |
| Nearest tower | 12 (Δ −0.15°) | 12 (Δ −0.80°) |
| Towers touched by ±20 m corridor | 11, 12, 13 | 11, 12, 13 |

- Observer ground 178.2 m. Profile at 113.36°: 100 m 178.0 m, 200 m 203.6 m (+25.4 m), 300 m 198.1 m (+19.9 m).
- Closest tower (12) is 236 m from the observer. The near-ridge effect on the azimuth is 0.65°.
- **HYPOTHESIS (supported, not confirmed):** the 0.2 km obstruction is the ridge under the towers. 100 m sampling cannot locate the crest.
- Returned DEM resolution: UNCERTAIN (not exposed by queryElevation). Mar and Sep not yet tested.
### 4. Known issues and open items

1. **Observer accuracy (Item 1, biggest effect on the science).** The observer is digitized from a published plan georeferenced with only 3 ridge control points (±tens of m, unverified). Find a published coordinate or better control, source every number, and mark anything unsourced UNCERTAIN. This needs the ArcGIS Pro work: update the point, re-run the alignment script, re-export the GeoJSON files, replace public/data/.
2. **Source field in Chankillo_Towers.geojson has two spellings** of the same source ("Source World Imagery; visual interpretation" and "World Imagery; visual interpretation"). The panel merges them. Clean the data at the next re-export.
3. **Test the 0.2 km horizon hypothesis:** compare Horizon = Terrain against Horizon = Manual at 0° for the same dates, and check the horizon profile for those azimuths.
4. **Record the missing results:** June solstice (terrain) and sunset cases.
5. Roadmap items from 05 Section 5, Item 4 stay later than the accuracy work.

### 5. Suggested order

1. Item 1 (observer accuracy) as its own chat, or a quick horizon test (open item 3) if time is short.
2. Record the missing June and sunset results (screenshots of the Result block).
3. Roadmap items.

### 6. Kick-off prompt for the next chat

We are continuing SunTrace. Read 06-solar-tool-handoff.md as the source of truth. Follow Section 0 (code-first, high autonomy, full files, one checkpoint per batch, use the ArcGIS SDK where it fits). Start from Section 5. Ask me which item to do first only if the choice changes the work.