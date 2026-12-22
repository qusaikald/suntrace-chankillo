## SunTrace — Milestone 08 Handoff: Roadmap Start (PRELIMINARY)

**Source of truth for the next chat.** It supersedes 07-horizon-test-handoff.md for current state. Section 0 and the accuracy rules below still apply.
Project: SunTrace — Chankillo Solar Calendar Explorer (personal learning + ArcGIS portfolio project)
Owner: Qussai Abu Awwad
Repo: [https://github.com/qusaikald/suntrace-chankillo](https://github.com/qusaikald/suntrace-chankillo) (branch main)

### 0. INSTRUCTIONS FOR THE AI (read first)

**Operating mode: code-first, high autonomy.**
- Deliver complete, paste-ready code: full file contents, full path, and NEW or REPLACE ENTIRE FILE for each.
- Make routine decisions yourself (naming, structure, styling, commit messages). Do not ask for confirmation.
- One response = one complete working increment: all files + run commands + commit commands. One checkpoint per batch.
- PowerShell commands one per code block. Terminal is at C:\Users\QKA\Documents\suntrace-chankillo>.
- When the user pastes an error, return the corrected full file.
- Explanations 1-3 lines per batch. Only ask for what you cannot know (terminal output, screenshots, judgments only the user can make).
- Use the ArcGIS Maps SDK for JavaScript and Calcite wherever they fit. Plain JS only where the SDK has no equivalent.
- The user is short on time: do only what the batch needs. Do not reopen skipped items unless the user asks.
- The chat's file tool may reject .jsx and .geojson. Deliver .jsx files as `.jsx.txt` and tell the user to remove `.txt`; ask the user to paste .geojson as text.

**Accuracy rules (locked):**
- Never invent coordinates, sources, accuracy values or results. Use only values from files, screenshots or cited sources.
- Label everything: DOCUMENTED, INFERRED, SIMULATED, ASSUMPTION, HYPOTHESIS, UNCERTAIN.
- Separate confirmed results from hypotheses. A modern simulation is not archaeological proof.
- Before writing code that edits existing files, ask for the current file contents if they were not attached.
- The AI cannot read the GitHub repo. Ask the user to attach any file it needs to edit.

### 1. Current state (confirmed by the user unless marked)
- Web app: React + Vite + ArcGIS Maps SDK for JavaScript (scene component) + Calcite.
- Source files: src/App.jsx, src/components/ControlPanel.jsx, src/components/sunTraceScene.jsx, src/lib/alignment.js, analysis.js, horizon.js, uncertainty.js, selfCheck.js, evidence.js, solar.js; data in public/data/ (Chankillo_Towers, Chankillo_Observation_Points, Chankillo_Reference_Points, Chankillo_Sightlines .geojson).
- **Milestone 07 changes (pushed 22 Dec 2026, user-confirmed "everything is up to date"):**
  - Horizon mode **C** implemented: the main result uses the all-distance terrain horizon (drives azimuth, nearest tower, corridor, map); a "Far horizon only (ignoring first 500 m, SIMULATED)" line shows the far-only azimuth and the difference. The "ignore first 500 m" switch and `horizonIgnoreNearM` setting were removed. `solveTerrainHorizon` now returns `farOnly` (no more `baseline`).
  - Files changed: src/lib/horizon.js, src/components/ControlPanel.jsx, src/App.jsx. sunTraceScene.jsx unchanged.
  - `scripts/arcpy/chankillo_alignment.py` v2 (grid-georef observer update + GeoJSON re-export) is in the repo but **NOT run**.
  - **UNCERTAIN:** lint/build output and the browser display of the new far-horizon line were not shown to the AI. Expected Dec solstice sunrise: main 112.71°, far-only ≈113.36° (from the Milestone 07 test). Not verified after the change.
- Elevation service: requested DEM resolution 30 m (option accepted); returned resolution not exposed → **UNCERTAIN**.

### 2. Decisions made in Milestone 07
| Item | Decision | Consequence |
|---|---|---|
| Observer accuracy | **Skipped by the user** (22 Dec 2026) | Observer stays INFERRED (Science 2007 Fig. 2, 3 ridge control points). ±20 m corridor stays an ASSUMPTION. Alignment is NOT validated. |
| Better control found (not used) | Ghezzi & Ruggles, Handbook of Archaeoastronomy and Ethnoastronomy, ch. 62, Fig. 62.4 — plan with UTM 17S WGS84 coordinates; labels the Western Observing Point (B). doi:10.1007/978-1-4614-6141-8_75 | Available if the user returns to accuracy work. No published numeric coordinate for the observing point was found. |
| Default horizon mode | **C** (both side by side, all-distance main) | Implemented, see Section 1. |
| Sunset results | **Skipped by the user** | Not recorded. Do not quote sunset numbers anywhere. |

### 3. Evidence labels (unchanged)
| Layer | Label |
|---|---|
| UNESCO site reference | DOCUMENTED |
| Thirteen Towers | INFERRED |
| Western Observing Point | INFERRED (Ghezzi & Ruggles 2007, Science 315, Fig. 2; 3 ridge control points) |
| Solstice sightlines (static) | SIMULATED |
| Selected-date sightline and terrain horizon (main + far-only) | SIMULATED |
| Observer-uncertainty corridor | ASSUMPTION |

### 4. Recorded results (sunrise, terrain horizon, observer ±20 m, refraction + upper limb OFF; SIMULATED / PRELIMINARY)
| Item | Jun solstice | Dec solstice | Mar equinox | Sep equinox |
|---|---|---|---|---|
| Azimuth, all distances (main) | 64.94° | 112.71° | 89.08° | 88.82° |
| Horizon, all distances | 6.06° at 6.4 km | 6.81° at 0.2 km | 5.75° at 0.2 km | 5.73° at 0.2 km |
| Azimuth, far only (ignore 500 m) | not needed | 113.36° | 89.61° | 89.32° |
| Horizon, far only | — | 2.46° at 7.6 km | 2.65° at 12.7 km | 2.78° at 12.8 km |
| Nearest tower (main) | 1 (Δ 5.13°, outside span) | 12 (Δ −0.15°) | 6 (Δ 0.78°) | 6 (Δ 1.04°) |
| Towers touched by ±20 m corridor | 1 | 11, 12, 13 | 5, 6, 7 | 5, 6, 7 |

- **HYPOTHESIS, supported on Dec/Mar/Sep, not confirmed:** the 0.2 km obstruction is the ridge under the towers. A 100 m sampling step cannot separate it from a mound or a DEM artifact.
- "Touched" means alignment cannot be ruled out at that observer error. It is not evidence of alignment. **Alignment is NOT validated.**
- Full profile rows are in docs/milestones/07-horizon-test-handoff.md Section 3.

### 5. Open items
- **Roadmap items (main work of this milestone):** listed in docs/milestones/05-solar-tool-handoff.md Section 5, Item 4. **The AI has not seen that list** — the user must attach 05-solar-tool-handoff.md (or paste Section 5). README V1 targets for context: select an observation point, Calendar Challenge, evidence/uncertainty explanation.
- Source field in Chankillo_Towers.geojson has two spellings of the same source. Clean at the next re-export (low priority).
- Optional: build warns main chunk ≈6.3 MB (ArcGIS SDK). Advisory; skip unless deploying.
- Parked (user skipped): observer accuracy; sunset results.

### 6. Kick-off prompt for the next chat
We are continuing SunTrace. Read 08-roadmap-handoff.md as the source of truth. Follow Section 0 (code-first, high autonomy, full files, one checkpoint per batch, use the ArcGIS SDK where it fits). Start the roadmap items from 05-solar-tool-handoff.md Section 5 Item 4 (attached). Pick the highest-value item yourself, tell me which files you need, then deliver it in one batch.
