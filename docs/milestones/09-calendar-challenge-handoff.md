# SunTrace — Milestone 09 Handoff: Calendar Challenge (PRELIMINARY)

**Source of truth for the next chat.** It supersedes 08-roadmap-handoff.md for current state. Section 0 and the accuracy rules below still apply.
Project: SunTrace — Chankillo Solar Calendar Explorer (personal learning + ArcGIS portfolio project)
Owner: Qussai Abu Awwad
Repo: https://github.com/qusaikald/suntrace-chankillo (branch main)

## 0. INSTRUCTIONS FOR THE AI (read first)

**Operating mode: code-first, high autonomy.**
- Deliver complete, paste-ready code: full file contents, full path, and NEW or REPLACE ENTIRE FILE for each.
- Make routine decisions yourself (naming, structure, styling, commit messages). Do not ask for confirmation.
- One response = one complete working increment: all files + run commands + commit commands. One checkpoint per batch.
- PowerShell commands one per code block. Terminal is at C:\Users\QKA\Documents\suntrace-chankillo>.
- When the user pastes an error, return the corrected full file.
- Explanations 1-3 lines per batch. Only ask for what you cannot know (terminal output, screenshots, judgments only the user can make).
- Use the ArcGIS Maps SDK for JavaScript and Calcite wherever they fit. Plain JS only where the SDK has no equivalent.
- The user is short on time: do only what the batch needs. Do not reopen skipped items unless the user asks.
- The chat's file tool may reject .jsx and .geojson. Deliver .jsx files as .jsx.txt and tell the user to remove .txt (downloads may also add " 1" to the name). Ask the user to paste .geojson as text.
- **Never create two files whose names differ only by letter case** (Windows is case-insensitive; this caused a swapped-file bug in Milestone 09). Give a one-line Move-Item command when a rename is needed.

**Accuracy rules (locked):**
- Never invent coordinates, sources, accuracy values or results. Use only values from files, screenshots or cited sources.
- Label everything: DOCUMENTED, INFERRED, SIMULATED, ASSUMPTION, HYPOTHESIS, UNCERTAIN.
- Separate confirmed results from hypotheses. A modern simulation is not archaeological proof.
- Before writing code that edits existing files, ask for the current file contents if they were not attached.
- The AI cannot read the GitHub repo. Ask the user to attach any file it needs to edit. Quick way to bundle files (UTF-8 keeps ° and ±):
  `'src\App.jsx','src\components\X.jsx' | ForEach-Object { "===== $_ =====`r`n" + (Get-Content $_ -Raw -Encoding UTF8) } | Set-Content "$env:USERPROFILE\Desktop\suntrace-files.txt" -Encoding UTF8`

## 1. Current state

- Web app: React + Vite + ArcGIS Maps SDK for JavaScript (scene component) + Calcite.
- Source files: src/App.jsx, src/components/CalendarChallenge.jsx, ControlPanel.jsx, sunTraceScene.jsx; src/lib/alignment.js, analysis.js, challengeLogic.js, evidence.js, horizon.js, selfCheck.js, solar.js, uncertainty.js; data in public/data/ (Chankillo_Towers, Chankillo_Observation_Points, Chankillo_Reference_Points, Chankillo_Sightlines .geojson).
- **Milestone 09 commits (pushed 22 Dec 2026, user-confirmed):**
  - `9d1eb12` Add Calendar Challenge (CalendarChallenge.jsx, challengeLogic.js, App.jsx, sunTraceScene.jsx).
  - `48178fd` Remove swapped src/lib/calendarChallenge.js; includes the magenta guess-outline change in sunTraceScene.jsx.
- **Confirmed in the browser (screenshot):** a revealed round scored correctly — 8 June, Sun azimuth 65.57°, answer "Outside the tower span (nearest Tower 1, Δ 4.50°)", corridor tower 1, guess Tower 7 → Miss (+0). Consistent with the recorded June row below. SIMULATED.
- **UNCERTAIN (not shown to the AI):**
  - Whether clicking a tower in the scene (SDK hitTest) sets the guess correctly, or only the number buttons were used.
  - The magenta guess outline and the updated banner in the browser.
  - lint/build output after commit 48178fd.

## 2. Calendar Challenge — how it works (for future edits)

| Part | Where | Notes |
|---|---|---|
| Game logic (pure) | src/lib/challengeLogic.js | reducer (idle → guess → reveal → finished), pickDates, answerKey, scoreGuess, 5 rounds |
| UI | src/components/CalendarChallenge.jsx | Calcite block above the Solar alignment panel; tower buttons + "Outside the span" fallback |
| Wiring | src/App.jsx | useReducer; passes pickEnabled / onTowerPick / guessTowerId to the scene |
| Scene | src/components/sunTraceScene.jsx | view.on("click") + view.hitTest on the towers layer (popups paused while picking); guess drawn in magenta in GraphicsLayer "challenge-guess"; every analysis is stamped with settingsUsed |

- Reveal forces Sunrise + Terrain horizon + refraction off; scored only when the analysis settingsUsed matches the round date. Exit restores the user's previous settings.
- Scoring: exact 3 (nearest tower, or "outside" when the Sun is beyond both ends of the row), plausible 1 (tower touched by the ±m corridor — ASSUMPTION), miss 0. "Exact" = agreement with a modern simulation, not evidence of ancient intent.
- Sunset is not used (sunset results were skipped by the user).

## 3. Evidence labels (unchanged)

| Layer | Label |
|---|---|
| UNESCO site reference | DOCUMENTED |
| Thirteen Towers | INFERRED |
| Western Observing Point | INFERRED (Ghezzi & Ruggles 2007, Science 315, Fig. 2; 3 ridge control points) |
| Solstice sightlines (static) | SIMULATED |
| Selected-date sightline, terrain horizon, Challenge answers | SIMULATED |
| Observer-uncertainty corridor, Challenge "plausible" score | ASSUMPTION |

## 4. Recorded results (unchanged from 08; sunrise, terrain horizon, observer ±20 m, refraction + upper limb OFF; SIMULATED / PRELIMINARY)

| Item | Jun solstice | Dec solstice | Mar equinox | Sep equinox |
|---|---|---|---|---|
| Azimuth, all distances (main) | 64.94° | 112.71° | 89.08° | 88.82° |
| Horizon, all distances | 6.06° at 6.4 km | 6.81° at 0.2 km | 5.75° at 0.2 km | 5.73° at 0.2 km |
| Azimuth, far only (ignore 500 m) | not needed | 113.36° | 89.61° | 89.32° |
| Nearest tower (main) | 1 (Δ 5.13°, outside span) | 12 (Δ −0.15°) | 6 (Δ 0.78°) | 6 (Δ 1.04°) |
| Towers touched by ±20 m corridor | 1 | 11, 12, 13 | 5, 6, 7 | 5, 6, 7 |

- HYPOTHESIS, supported on Dec/Mar/Sep, not confirmed: the 0.2 km obstruction is the ridge under the towers.
- "Touched" is not evidence of alignment. **Alignment is NOT validated.**

## 5. Open items

1. **Quick checks (no code):** click a tower in the scene during a round and confirm "Your guess" shows that tower number; run `npm run lint` and `npm run build` once.
2. **README:** add the Calendar Challenge to the feature list / status (attach README.md; the AI has not seen the current version).
3. **Remaining roadmap items (05-solar-tool-handoff.md Section 5, Item 4):**
   - Additional observation points — needs published, sourced coordinates; do not invent locations.
   - ArcGIS Online WebScene — portal work (publish layers, save a WebScene, optionally load it by item ID in the app).
   - Deployment — build warns main chunk ≈6.3 MB (ArcGIS SDK); handle when deploying.
4. Source field in Chankillo_Towers.geojson has two spellings of the same source. Clean at the next re-export (low priority).
5. Parked (user skipped): observer accuracy; sunset results. scripts/arcpy/chankillo_alignment.py v2 is in the repo but NOT run.

## 6. Kick-off prompt for the next chat

We are continuing SunTrace. Read 09-calendar-challenge-handoff.md as the source of truth. Follow Section 0 (code-first, high autonomy, full files, one checkpoint per batch, use the ArcGIS SDK where it fits). The Calendar Challenge is done. Pick the next highest-value item from Section 5 yourself, tell me which files you need, then deliver it in one batch.
