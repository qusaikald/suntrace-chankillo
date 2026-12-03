# SunTrace — Chankillo Solar Calendar Explorer

SunTrace is an interactive 3D web GIS application exploring how the archaeological landscape of Chankillo, Peru, may have been used to observe and understand the solar year.

The project combines GIS, 3D visualization, archaeology, astronomy, spatial analysis, and modern web development using the ArcGIS ecosystem.

> SunTrace is being developed as both a learning project and an ArcGIS product-mastery portfolio project.

## Project Goal

The central question behind SunTrace is:

> How could architecture, observation points, the horizon, and the movement of the Sun have been used to understand the solar year at Chankillo?

The application will eventually allow users to:

- Explore Chankillo in 3D.
- Visit documented observation locations.
- Select dates.
- Select sunrise or sunset.
- Calculate the Sun's azimuth and elevation.
- Visualize solar direction.
- Draw sightlines from observation points.
- Compare solar direction with towers and gaps.
- Explore archaeological evidence.
- Compare current remains with reconstructed geometry.
- Understand uncertainty and reconstruction assumptions.
- Participate in an interactive Calendar Challenge.

## Core Project Principle

SunTrace must clearly distinguish between:

- Documented archaeological evidence
- Archaeological interpretation
- Current remains
- Reconstructed geometry
- Hypotheses
- Modern astronomical calculations
- Modern visualization

A modern solar simulation should not be presented as archaeological proof.

## Technology Stack

### GIS

- ArcGIS Pro
- ArcGIS Online
- WebScenes
- SceneLayers
- FeatureLayers

### Web Development

- JavaScript ES6+
- React
- Node.js
- npm
- Vite
- ArcGIS Maps SDK for JavaScript
- ArcGIS Map/Scene Components
- Calcite Design System
- CSS

### Development

- Visual Studio Code
- Git
- GitHub

No custom backend is required for V1.

## Current Architecture

```text
Authoritative Sources
        |
        v
    ArcGIS Pro
        |
        v
   ArcGIS Online
        |
        v
  React Application
        |
        +-- ArcGIS 3D Scene
        +-- Solar Engine
        +-- Alignment Engine
        +-- Evidence System
        +-- Uncertainty Model
        +-- Calendar Challenge
```

## Project Structure

```text
suntrace-chankillo/
|
+-- docs/                  Milestone records and GIS templates
|   +-- milestones/
|
+-- media/                 Screenshots and visual project history
|
+-- research/              Research notes and data provenance
|   +-- provenance/
|       +-- provenance-register.csv
|
+-- public/
|
+-- src/
|   +-- components/
|   |   +-- sunTraceScene.jsx
|   |
|   +-- App.jsx
|   +-- App.css
|   +-- index.css
|   +-- main.jsx
|
+-- package.json
+-- vite.config.js
+-- eslint.config.js
+-- README.md
```

The project structure will expand as solar analysis, alignment analysis, evidence management, and additional UI components are introduced.

Raw models, textures, GIS source data, ArcGIS Pro projects, geodatabases, caches, and working outputs are kept in a separate local `SunTrace_Data` workspace and are not stored in this repository.

## Current Development Status

### Milestone 01 — Foundation and Data Acquisition ✅

**Development foundation**

- [x] Node.js development environment
- [x] npm
- [x] React application
- [x] Vite development environment
- [x] Git repository and public GitHub repository
- [x] ArcGIS Maps SDK for JavaScript installed
- [x] ArcGIS Map Components installed
- [x] Calcite Components installed
- [x] Basic ArcGIS 3D scene
- [x] Satellite basemap
- [x] World elevation
- [x] Production build validation

**Research and data acquisition**

- [x] Research and data provenance framework
- [x] Initial Chankillo source research
- [x] Official Chankillo 3D model acquired (Peru Ministry of Culture, CC BY 4.0)
- [x] Original OBJ model inspected
- [x] Confirmed the OBJ uses local Cartesian coordinates with no defined CRS or vertical datum

### Milestone 02 — ArcGIS Pro and Spatial Foundation (next)

- [ ] ArcGIS Pro project and file geodatabase
- [ ] Working coordinate system selected
- [ ] Model scale and orientation inspected
- [ ] Model georeferencing strategy
- [ ] Observation point, tower, and gap geometry
- [ ] ArcGIS Online development WebScene

## Critical Proof of Concept

The first major SunTrace technical milestone is:

```text
Western Observation Point
        +
June Solstice
        +
Sunrise
        +
Validated Solar Azimuth
        +
Tower / Gap Geometry
        +
3D Sightline
        =
SunTrace Proof of Concept
```

The complete interface will not be developed until this spatial and astronomical relationship has been validated.

## Planned Analysis Workflow

```text
Observation Point
      |
      v
Selected Date
      |
      v
Sunrise / Sunset
      |
      v
Solar Position Calculation
      |
      +-- Azimuth
      +-- Elevation
      |
      v
3D Sightline
      |
      v
Tower / Gap Azimuth
      |
      v
Angular Difference
      |
      v
Evidence + Uncertainty
```

## Evidence Model

Important features will eventually be classified as:

- DOCUMENTED
- INFERRED
- RECONSTRUCTED
- HYPOTHESIS
- SIMULATED
- UNCERTAIN

The application will visually and textually distinguish these categories.

## V1 Target

SunTrace V1 should allow a public user to:

1. Explore Chankillo in 3D.
2. Select an observation point.
3. Select a date.
4. Select sunrise or sunset.
5. Calculate the Sun's position.
6. Visualize the solar direction.
7. Compare the direction with towers and gaps.
8. Inspect archaeological evidence.
9. Understand reconstruction assumptions.
10. Understand uncertainty.
11. Explore the solar-calendar concept interactively.

## Development Philosophy

SunTrace is being built incrementally.

Each development milestone must:

1. Introduce a specific GIS or development concept.
2. Produce a testable result.
3. Be validated before the next major feature is introduced.
4. Be documented so the repository also functions as a learning resource.

Accuracy takes priority over visual polish.

## Project History

SunTrace is documented as a sequence of validated milestones:

- [Milestone 01 — Foundation and data acquisition](docs/milestones/01-foundation-and-data-acquisition.md)
- [Milestone 02 — ArcGIS Pro handoff](docs/milestones/02-arcgis-pro-handoff.md)
- [Project media](media/)

## Attribution

The Chankillo 3D model is published by the Peru Ministry of Culture (Dirección de Catastro y Saneamiento Físico Legal, 2015) under the Creative Commons Attribution 4.0 (CC BY 4.0) license. Full source details are recorded in `research/provenance/provenance-register.csv`.

## Disclaimer

SunTrace is an educational and technical visualization project.

Modern astronomical calculations, reconstructed geometry, and interactive visualizations should not be interpreted as direct archaeological proof.

Historical claims, reconstruction decisions, spatial data, and astronomical assumptions will be documented with their sources and confidence levels as the project develops.

## Project Status

**In active development**

Current phase:

**Milestone 02 — ArcGIS Pro and Spatial Foundation**