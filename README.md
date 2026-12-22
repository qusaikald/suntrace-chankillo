# SunTrace — Chankillo Solar Calendar Explorer

**Live app:** https://qusaikald.github.io/suntrace-chankillo/

SunTrace is an interactive 3D web GIS application exploring how the archaeological landscape of Chankillo, Peru, may have been used to observe and understand the solar year.

The project combines GIS, 3D visualization, archaeology, astronomy, spatial analysis, and modern web development using the ArcGIS ecosystem.

SunTrace is being developed as both a learning project and an ArcGIS product-mastery portfolio project.

## Project Goal

The central question behind SunTrace is:

> How could architecture, observation points, the horizon, and the movement of the Sun have been used to understand the solar year at Chankillo?

## Core Project Principle

SunTrace clearly distinguishes between:

- Documented archaeological evidence
- Archaeological interpretation
- Current remains
- Reconstructed geometry
- Hypotheses
- Modern astronomical calculations
- Modern visualization

**A modern solar simulation is not archaeological proof.** Every layer and result carries an evidence label: DOCUMENTED, INFERRED, RECONSTRUCTED, HYPOTHESIS, SIMULATED, ASSUMPTION or UNCERTAIN.

## What works today (PRELIMINARY)

An interactive solar-alignment tool computed entirely in the browser:

- Pick any date (with solstice and equinox presets) and choose sunrise or sunset.
- The Sun's azimuth (true north) and event time are calculated for the Western Observing Point.
- A live sightline is drawn in the 3D scene and the nearest tower is highlighted.
- The horizon can be a **terrain horizon** sampled from the ArcGIS World Elevation service along the Sun's direction, or a manual value. Azimuth and horizon are solved together.
- The terrain result shows the all-distance horizon as the main value, plus a **far-horizon-only comparison** (ignoring the first 500 m) so the effect of the nearby ridge is visible.
- An **observer-uncertainty corridor** (user-set ±m, default 20 m, labelled as an assumption) shows which tower footprints the Sun line could touch if the observer position is off by that much, and how far the observer would have to move for the closest tower to line up.
- An **Evidence and sources** panel lists each layer with its evidence label and source, read from the data attributes.
- A **Calendar Challenge**: five date rounds where you guess which tower the sunrise lines up with, by clicking a tower in the scene (SDK `hitTest`) or using the number buttons. The guess is scored against the simulated result: exact 3, plausible 1 (tower touched by the uncertainty corridor, an assumption), miss 0. "Exact" means agreement with a modern simulation, not evidence of ancient intent.
- The static ArcGIS Pro solstice lines can be toggled on and off.

### Preliminary result (21 June, sunrise)

| Item | Value | Evidence |
|---|---|---|
| Flat-horizon sunrise azimuth | 66.21° | SIMULATED |
| Terrain horizon along that direction | 6.06° at 6.4 km (modern elevation model) | SIMULATED |
| Terrain-corrected sunrise azimuth | 64.94° | SIMULATED |
| Bearing to Tower 1 from the observer | 70.07° (matches ArcGIS Pro) | INFERRED |
| Offset to Tower 1 | 5.13° (about 3.9° with a flat horizon) | SIMULATED / PRELIMINARY |
| Observer shift for Tower 1 to line up | about 21 m sideways | ASSUMPTION-based |

The observer point and tower footprints are inferred, so these numbers are **not validated** and are not evidence that the towers were aligned to the solstice sunrise.

## Preliminary results (SIMULATED, not archaeological proof)

Sunrise, terrain horizon from a modern elevation model, observer ±20 m (ASSUMPTION), refraction and upper limb off. Inputs are an inferred observer and inferred tower footprints.

| Date | Sun azimuth (all distances) | Far horizon only (ignore 500 m) | Nearest tower (Δ) | Towers touched by ±20 m corridor |
|---|---|---|---|---|
| Jun solstice | 64.94° | not needed | Tower 1 (5.13° north of the span) | 1 |
| Dec solstice | 112.71° | 113.36° | Tower 12 (−0.15°) | 11, 12, 13 |
| Mar equinox | 89.08° | 89.61° | Tower 6 (0.78°) | 5, 6, 7 |
| Sep equinox | 88.82° | 89.32° | Tower 6 (1.04°) | 5, 6, 7 |

- On the Dec, Mar and Sep lines the all-distance horizon sits at 0.2 km. **HYPOTHESIS, not confirmed:** this is the ridge under the towers rather than a distant horizon.
- "Touched" means alignment cannot be ruled out at that observer error. It is not evidence that the towers were aligned to a given sunrise. **Alignment is not validated.**

## Technology Stack

**GIS:** ArcGIS Pro, ArcGIS Online, WebScenes, SceneLayers, FeatureLayers

**Web:** JavaScript ES6+, React, Node.js, npm, Vite, ArcGIS Maps SDK for JavaScript (`@arcgis/core` 5.2), ArcGIS Map Components, Calcite Design System, CSS

**Development and hosting:** Visual Studio Code, Git, GitHub, GitHub Actions, GitHub Pages

No custom backend is required for V1.

### Where each tool is used

| Task | Tool |
|---|---|
| 3D scene, layers, popups, highlight | ArcGIS Maps SDK for JavaScript and Map Components |
| Tower centroids, geodesic azimuth and distance | SDK `centroidOperator`, `geodeticUtilsOperator` |
| Terrain horizon | SDK `ElevationLayer.queryElevation` |
| Uncertainty corridor and tower test | SDK `geodesicBufferOperator`, `intersectsOperator` |
| Live sightline, corridor and Challenge guess drawing | SDK `GraphicsLayer`, `Graphic` |
| Calendar Challenge tower picking | SDK `SceneView.hitTest` |
| Control panel, Evidence panel, Calendar Challenge UI | Calcite Design System |
| Sunrise and sunset azimuth | Plain JavaScript (NOAA algorithm, no SDK equivalent) |
| Build and deployment | Vite, GitHub Actions, GitHub Pages |

## Architecture

```text
ArcGIS Pro (analysis, GeoJSON export)
        |
        v
public/data/*.geojson
        |
        v
React application
   +-- ArcGIS 3D scene        (components/sunTraceScene.jsx)
   +-- Control panel          (components/ControlPanel.jsx)
   +-- Calendar Challenge     (components/CalendarChallenge.jsx, lib/challengeLogic.js)
   +-- Solar engine           (lib/solar.js)
   +-- Alignment engine       (lib/alignment.js)
   +-- Terrain horizon        (lib/horizon.js)
   +-- Uncertainty model      (lib/uncertainty.js)
   +-- Evidence system        (lib/evidence.js)
        |
        v
GitHub Actions -> GitHub Pages (static hosting)
```

## Project Structure

```text
suntrace-chankillo/
├── .github/workflows/
│   └── deploy.yml              build and publish to GitHub Pages
├── public/data/                GeoJSON exported from ArcGIS Pro (towers, observer, sightlines, reference)
├── scripts/arcpy/              ArcGIS Pro alignment script
├── src/
│   ├── components/
│   │   ├── sunTraceScene.jsx       3D scene, live sightline, corridor, highlight, tower picking
│   │   ├── ControlPanel.jsx        Calcite panel, results, evidence
│   │   └── CalendarChallenge.jsx   Calendar Challenge UI
│   ├── lib/
│   │   ├── solar.js            sunrise/sunset azimuth (plain JS)
│   │   ├── alignment.js        geodesic bearings, tower comparison (SDK)
│   │   ├── analysis.js         glue and sightline geometry
│   │   ├── horizon.js          terrain horizon from elevation samples (SDK)
│   │   ├── uncertainty.js      observer-error corridor (SDK)
│   │   ├── evidence.js         evidence labels and sources from the data
│   │   ├── challengeLogic.js   Calendar Challenge rounds and scoring
│   │   └── selfCheck.js        dev-only sanity check (console)
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── docs/milestones/            milestone handoffs
├── package.json
├── vite.config.js
├── eslint.config.js
└── README.md
```

## Run locally

```text
npm install
npm run dev
```

Open http://localhost:5173/. In development mode a sanity check prints to the browser console: the 21 June and 21 December sunrise azimuths for the observer must come out near 66.2° and 113.8° with a flat horizon. This is a sanity check, not validation.

To test the production build the way GitHub Pages serves it:

```text
npm run build
npm run preview
```

Open http://localhost:4173/suntrace-chankillo/.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app with Node 22 and publishes `dist/` to GitHub Pages. Production builds use the base path `/suntrace-chankillo/` (set in `vite.config.js`). Third-party code (ArcGIS SDK, Calcite, React) is built into a separate vendor chunk so app-only updates keep it cached.

## Evidence Model

Features are classified as DOCUMENTED, INFERRED, RECONSTRUCTED, HYPOTHESIS, SIMULATED, ASSUMPTION or UNCERTAIN, and the interface states the label next to each result.

| Layer | Label |
|---|---|
| UNESCO site reference | DOCUMENTED |
| Thirteen Towers | INFERRED (World Imagery; visual interpretation) |
| Western Observing Point | INFERRED (Ghezzi & Ruggles 2007, Science 315, Fig. 2; 3 ridge control points) |
| Solstice sightlines (static) | SIMULATED |
| Selected-date sightline, terrain horizon, Challenge answers | SIMULATED |
| Observer-uncertainty corridor, Challenge "plausible" score | ASSUMPTION |

## Known limitations

- The observer point was digitized from a published plan (Ghezzi & Ruggles 2007, Fig. 2) georeferenced with 3 control points on the tower ridge; its position is uncertain by tens of metres.
- Tower footprints were traced from satellite imagery, not surveyed.
- The Sun model is modern. The horizon uses a modern elevation model along a single direction, not a surveyed horizon.
- The uncertainty corridor holds the horizon fixed and uses a user-set error value.
- Sunset results have not been recorded.
- Alignment is **not validated**.

## Disclaimer

SunTrace is an educational and technical visualization project. Modern astronomical calculations, reconstructed geometry, and interactive visualizations should not be interpreted as direct archaeological proof. Historical claims, reconstruction decisions, spatial data, and astronomical assumptions are documented with their sources and confidence levels as the project develops.

## Project Status

In active development.

Current phase: **Milestone 10, public deployment on GitHub Pages (preliminary results).**

## Project history

SunTrace is documented as a sequence of milestones (handoffs in `docs/milestones/`):

- Milestone 1 — Foundation and data acquisition
- Milestone 2 — ArcGIS Pro handoff
- Milestone 3 — ArcGIS Pro spatial foundation (towers, observer, sightlines, alignment table)
- Milestone 4 — Web proof of concept (static GeoJSON layers)
- Milestone 5 — Interactive solar-alignment tool (solar engine, panel, terrain horizon, uncertainty)
- Milestone 6 — Evidence and sources panel, recorded results
- Milestone 7 — Horizon test (near-ridge hypothesis)
- Milestone 8 — Horizon mode C (all-distance result with far-horizon comparison)
- Milestone 9 — Calendar Challenge
- Milestone 10 — Deployment to GitHub Pages
- Project media catalog

The repository stores lightweight documentation and publication-ready media. Raw models, textures, GIS source data, geodatabases, caches, and working outputs remain in the separate local `SunTrace_Data` workspace.
