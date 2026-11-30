SunTrace — Chankillo Solar Calendar Explorer
SunTrace is an interactive 3D web GIS application exploring how the archaeological landscape of Chankillo, Peru, may have been used to observe and understand the solar year.

The project combines GIS, 3D visualization, archaeology, astronomy, spatial analysis, and modern web development using the ArcGIS ecosystem.

SunTrace is being developed as both a learning project and an ArcGIS product-mastery portfolio project.

Project Goal
The central question behind SunTrace is:

How could architecture, observation points, the horizon, and the movement of the Sun have been used to understand the solar year at Chankillo?

The application will eventually allow users to:

Explore Chankillo in 3D.
Visit documented observation locations.
Select dates.
Select sunrise or sunset.
Calculate the Sun's azimuth and elevation.
Visualize solar direction.
Draw sightlines from observation points.
Compare solar direction with towers and gaps.
Explore archaeological evidence.
Compare current remains with reconstructed geometry.
Understand uncertainty and reconstruction assumptions.
Participate in an interactive Calendar Challenge.
Core Project Principle
SunTrace must clearly distinguish between:

Documented archaeological evidence
Archaeological interpretation
Current remains
Reconstructed geometry
Hypotheses
Modern astronomical calculations
Modern visualization
A modern solar simulation should not be presented as archaeological proof.

Technology Stack
GIS
ArcGIS Pro
ArcGIS Online
WebScenes
SceneLayers
FeatureLayers
Web Development
JavaScript ES6+
React
Node.js
npm
Vite
ArcGIS Maps SDK for JavaScript
ArcGIS Map/Scene Components
Calcite Design System
CSS
Development
Visual Studio Code
Git
GitHub
No custom backend is required for V1.

Current Architecture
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
Project Structure
suntrace-chankillo/
|
+-- public/
|
+-- src/
|   |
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
The project structure will expand as solar analysis, alignment analysis, evidence management, and additional UI components are introduced.

Current Development Status
Milestone 0 — Development Foundation
Node.js development environment
npm
React application
Vite development environment
Git repository
ArcGIS Maps SDK for JavaScript installed
ArcGIS Map Components installed
Calcite Components installed
Basic ArcGIS 3D scene
Satellite basemap
World elevation
Production build validation
Initial Chankillo research
Chankillo spatial data
ArcGIS Pro project
ArcGIS Online development WebScene
Critical Proof of Concept
The first major SunTrace technical milestone is:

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
The complete interface will not be developed until this spatial and astronomical relationship has been validated.

Planned Analysis Workflow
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
Evidence Model
Important features will eventually be classified as:

DOCUMENTED
INFERRED
RECONSTRUCTED
HYPOTHESIS
SIMULATED
UNCERTAIN
The application will visually and textually distinguish these categories.

V1 Target
SunTrace V1 should allow a public user to:

Explore Chankillo in 3D.
Select an observation point.
Select a date.
Select sunrise or sunset.
Calculate the Sun's position.
Visualize the solar direction.
Compare the direction with towers and gaps.
Inspect archaeological evidence.
Understand reconstruction assumptions.
Understand uncertainty.
Explore the solar-calendar concept interactively.
Development Philosophy
SunTrace is being built incrementally.

Each development milestone must:

Introduce a specific GIS or development concept.
Produce a testable result.
Be validated before the next major feature is introduced.
Be documented so the repository also functions as a learning resource.
Accuracy takes priority over visual polish.

Disclaimer
SunTrace is an educational and technical visualization project.

Modern astronomical calculations, reconstructed geometry, and interactive visualizations should not be interpreted as direct archaeological proof.

Historical claims, reconstruction decisions, spatial data, and astronomical assumptions will be documented with their sources and confidence levels as the project develops.

Project Status
In active development

Current phase:

Development foundation and ArcGIS 3D integration