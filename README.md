# SunTrace — Chankillo Solar Calendar Explorer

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

**A modern solar simulation is not archaeological proof.** Every layer and result carries an evidence label: DOCUMENTED, INFERRED, RECONSTRUCTED, HYPOTHESIS, SIMULATED or UNCERTAIN.

## What works today (Milestone 05 — PRELIMINARY)

An interactive solar-alignment tool computed entirely in the browser:

- Pick any date (with solstice and equinox presets) and choose sunrise or sunset.
- The Sun's azimuth (true north) and event time are calculated for the Western Observing Point.
- A live sightline is drawn in the 3D scene and the nearest tower is highlighted.
- The horizon can be a **terrain horizon** sampled from the ArcGIS World Elevation service along the Sun's direction, or a manual value. Azimuth and horizon are solved together.
- An **observer-uncertainty corridor** (user-set ±m, default 20 m, labelled as an assumption) shows which tower footprints the Sun line could touch if the observer position is off by that much, and how far the observer would have to move for the closest tower to line up.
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

## Technology Stack

**GIS:** ArcGIS Pro, ArcGIS Online, WebScenes, SceneLayers, FeatureLayers

**Web:** JavaScript ES6+, React, Node.js, npm, Vite, ArcGIS Maps SDK for JavaScript (`@arcgis/core` 5.2), ArcGIS Map Components, Calcite Design System, CSS

**Development:** Visual Studio Code, Git, GitHub

No custom backend is required for V1.

### Where each tool is used

| Task | Tool |
|---|---|
| 3D scene, layers, popups, highlight | ArcGIS Maps SDK for JavaScript and Map Components |
| Tower centroids, geodesic azimuth and distance | SDK `centroidOperator`, `geodeticUtilsOperator` |
| Terrain horizon | SDK `ElevationLayer.queryElevation` |
| Uncertainty corridor and tower test | SDK `geodesicBufferOperator`, `intersectsOperator` |
| Live sightline and corridor drawing | SDK `GraphicsLayer`, `Graphic` |
| Control panel | Calcite Design System |
| Sunrise and sunset azimuth | Plain JavaScript (NOAA algorithm, no SDK equivalent) |

## Architecture

```text
ArcGIS Pro (analysis, GeoJSON export)
        |
        v
public/data/*.geojson
        |
        v
React*application
   +-- ArcGIS 3D scene*       (sunTraceScene.jsx)
   +-- *ontrol panel          (ControlPane*.jsx)
   +-- Solar engine         * (lib/solar.js)
   +-- Alignment e*gine       (lib/alignment.js)
   +*- Terrain horizon        (lib/hori*on.js)
   +-- Uncertainty model   *  (lib/uncertainty.js)
```

## Pro*ect Structure

```text
suntrace-ch*nkillo/
├── public/data/          * GeoJSON exported from ArcGIS Pro *towers, observer, sightlines, refe*ence)
├── src/
│   ├── components/*│   │   ├── sunTraceScene.jsx   3D*scene, live sightline, corridor, h*ghlight
│   │   └── ControlPanel.j*x    Calcite panel and results
│  *├── lib/
│   │   ├── solar.js     *      sunrise/sunset azimuth (plai* JS)
│   │   ├── alignment.js     *  geodesic bearings, tower compari*on (SDK)
│   │   ├── analysis.js  *      glue and sightline geometry
*   │   ├── horizon.js          ter*ain horizon from elevation samples*(SDK)
│   │   ├── uncertainty.js  *   observer-error corridor (SDK)
│*  │   └── selfCheck.js        dev-*nly sanity check (console)
│   ├──*App.jsx
│   ├── App.css
│   ├── in*ex.css
│   └── main.jsx
├── docs/ *                 milestone handoff*
├── package.json
├── vite.config.*s
├── eslint.config.js
└── README.*d
```

## Run locally

```text
npm*install
npm run dev
```

Open http*//localhost:5173/. In development *ode a sanity check prints to the b*owser console: the 21 June and 21 *ecember sunrise azimuths for the o*server must come out near 66.2° an* 113.8° with a flat horizon. This *s a sanity check, not validation.
*## Evidence Model

Features are cl*ssified as DOCUMENTED, INFERRED, RECONSTRUCTED, HYPOTHESIS, SIMULATED or UNCERTAIN, and the interface states the label next to each result.

## Known limitations

- The observer point was digitized from a published plan (Ghezzi & Ruggles 2007, Fig. 2) georeferenced with 3 control points on the tower ridge; its position is uncertain by tens of metres.
- Tower footprints were traced from satellite imagery, not surveyed.
- The Sun model is modern. The horizon uses a modern elevation model along a single direction, not a surveyed horizon.
- The uncertainty corridor holds the horizon fixed and uses a user-set error value.
- Alignment is **not validated**.
## Preliminary results (SIMULATED, not archaeological proof)

Sunrise, terrain horizon from a modern elevation model, observer ±20 m (ASSUMPTION). Inputs are an inferred observer and inferred tower footprints.

| Date | Sun azimuth | Nearest tower (Δ) | Towers touched by ±20 m corridor |
|---|---|---|---|
| Jun solstice | 64.94° | Tower 1 (5.13° north of the span) | 1 |
| Dec solstice | 112.71° | Tower 12 (−0.15°) | 11, 12, 13 |
| Mar equinox | 89.08° | Tower 6 (0.78°) | 5, 6, 7 |
| Sep equinox | 88.82° | Tower 6 (1.04°) | 5, 6, 7 |

"Touched" means alignment cannot be ruled out at that observer error. It is not evidence that the towers were aligned to a given sunrise.
## Disclaimer

SunTrace is an educational and technical visualization project. Modern astronomical calculations, reconstructed geometry, and interactive visualizations should not be interpreted as direct archaeological proof. Historical claims, reconstruction decisions, spatial data, and astronomical assumptions are documented with their sources and confidence levels as the project develops.

## Project Status

In active development.

Current phase: **Milestone 05 complete (interactive solar-alignment tool, preliminary).**

## Project history

SunTrace is documented as a sequence of milestones:

- Milestone 1 — Foundation and data acquisition
- Milestone 2 — ArcGIS Pro handoff
- Milestone 3 — ArcGIS Pro spatial foundation (towers, observer, sightlines, alignment table)
- Milestone 4 — Web proof of concept (static GeoJSON layers)
- Milestone 5 — Interactive solar-alignment tool (solar engine, panel, terrain horizon, uncertainty)
- Project media catalog

The repository stores lightweight documentation and publication-ready media. Raw models, textures, GIS source data, geodatabases, caches, and working outputs remain in the separate local `SunTrace_Data` workspace.