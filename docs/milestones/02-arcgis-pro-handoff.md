# Milestone 2 handoff — ArcGIS Pro foundation

**Milestone state:** Ready to start  
**Input milestone:** [Foundation and data acquisition](01-foundation-and-data-acquisition.md)  
**Working-data root:** `C:\Users\QKA\Documents\SunTrace_Data`

## 1. Objective

Build a controlled ArcGIS Pro workspace for SunTrace and inspect the official model without modifying raw source data or inventing georeferencing.

The milestone should end with:

- A saved ArcGIS Pro project.
- A local scene using WGS 84 / UTM Zone 17S for analysis.
- A project geodatabase.
- Folder connections to the working, publish, and documentation zones.
- A working copy of the model package.
- An import/inspection log.
- Documented findings for units, axes, scale, textures, orientation, and placement readiness.
- No unsupported scientific or spatial-accuracy claim.

## 2. Known inputs

### Repository

```text
C:\Users\QKA\Documents\suntrace-chankillo
```

Use the repository for code, research notes, provenance records, milestone documents, and publication-reviewed media.

### Data workspace

```text
C:\Users\QKA\Documents\SunTrace_Data\
├── 01_RAW\
├── 02_WORKING\
├── 03_PUBLISH\
└── 04_DOCUMENTATION\
```

### Raw model location

The exact capitalization used locally may differ, but the milestone screenshots show a path equivalent to:

```text
C:\Users\QKA\Documents\SunTrace_Data\01_RAW\chankillo_3d_Model\
```

The raw area contains the downloaded outer package, the extracted `source` and `textures` directories, and the nested model package. The extracted source inventory is:

```text
Chanquillo.obj
Chanquillo.mtl
Chanquillo.jpg
Chanquillo1.jpg
```

## 3. Non-negotiable safeguards

- Do not import directly from `01_RAW` if the workflow may write sidecar files or modify content.
- Do not rename the raw source files.
- Do not assign a coordinate system to the OBJ as if it were already georeferenced.
- Do not move or rotate the only copy.
- Do not publish the model or a derivative before attribution and change disclosure are prepared.
- Do not use a 30 m regional DEM as proof of tower- or gap-level geometry.
- Do not present preliminary alignment as survey-accurate.

## 4. Recommended working structure

Create the following under `02_WORKING`:

```text
02_WORKING\
└── ArcGIS_Pro\
    └── SunTrace_Chankillo\
        ├── SunTrace_Chankillo.aprx
        ├── SunTrace_Chankillo.gdb\
        ├── import\
        │   └── chankillo_model_obj\
        ├── logs\
        ├── scratch\
        └── exports\
```

Copy the extracted four source files into `import\chankillo_model_obj`. If the MTL references a texture by relative path, keep the OBJ, MTL, and referenced JPG files together unless inspection proves another structure is required.

## 5. First ArcGIS Pro session — exact sequence

### Step 1 — Create the project

1. Open ArcGIS Pro.
2. Choose **Map** or **Local Scene** project creation; a Local Scene will be required for the 3D work.
3. Name the project `SunTrace_Chankillo`.
4. Save it under:

```text
C:\Users\QKA\Documents\SunTrace_Data\02_WORKING\ArcGIS_Pro\SunTrace_Chankillo
```

5. Allow ArcGIS Pro to create the project and default geodatabase.

Stop and verify the `.aprx` and `.gdb` exist before doing anything else.

### Step 2 — Create or convert to a Local Scene

Use a **Local Scene**, not a Global Scene, for meter-based site work and local model inspection.

Set the horizontal coordinate system for analysis to:

```text
WGS 1984 UTM Zone 17S
EPSG:32717
Units: metres
```

Record the scene coordinate system in the session log.

Do not set a vertical coordinate system until the vertical datum of each elevation source is known.

### Step 3 — Add folder connections

Create folder connections to:

```text
C:\Users\QKA\Documents\SunTrace_Data\01_RAW
C:\Users\QKA\Documents\SunTrace_Data\02_WORKING
C:\Users\QKA\Documents\SunTrace_Data\03_PUBLISH
C:\Users\QKA\Documents\SunTrace_Data\04_DOCUMENTATION
```

The `01_RAW` connection is for reading and comparison only.

### Step 4 — Prepare the working import copy

Copy—not move—the four extracted model files from `01_RAW` into:

```text
...\02_WORKING\ArcGIS_Pro\SunTrace_Chankillo\import\chankillo_model_obj\
```

Verify the raw files still exist unchanged.

### Step 5 — Start an inspection log

Create:

```text
...\04_DOCUMENTATION\ArcGIS_Pro_Model_Inspection_Log.md
```

Record:

- Date and ArcGIS Pro version.
- Source provenance ID: `SRC-002`.
- Raw source path.
- Working-copy path.
- File sizes.
- Checksums, preferably SHA-256.
- OBJ/MTL/JPG filenames.
- Scene CRS.
- Import tool and parameters.
- Unit assumption.
- Axis/up-axis assumption.
- Rotation, translation, or scale applied.
- Texture result.
- Warnings and errors.
- Screenshots created.
- Conclusion and next test.

### Step 6 — Inspect before placement

Before geographic placement, determine or test:

1. Whether the OBJ opens with textures.
2. Which axis behaves as vertical.
3. Whether the model's dimensions are plausible in metres.
4. Whether a scale factor is needed.
5. Whether the model is mirrored.
6. Whether the MTL resolves both JPG assets.
7. Whether normals and faces display correctly.
8. Whether the model origin and extent are stable after import.

Any transform must be logged. Use a new derived dataset for each meaningful test rather than repeatedly overwriting one file.

## 6. Suggested geodatabase design

Create feature datasets or feature classes only as they become necessary. A preliminary design is:

```text
SunTrace_Chankillo.gdb
├── control
│   ├── site_reference_points
│   └── transformation_control
├── archaeology
│   ├── observation_points
│   ├── tower_footprints
│   └── site_components
├── analysis
│   ├── sightlines
│   ├── solar_azimuth_rays
│   └── alignment_results
└── uncertainty
    ├── observation_point_uncertainty
    └── reconstruction_confidence
```

Recommended attributes include:

- `source_id`
- `evidence_class`
- `confidence`
- `horizontal_accuracy_m`
- `vertical_accuracy_m`
- `is_reconstructed`
- `assumption_notes`
- `created_by`
- `created_date`

Do not populate tower or observation-point geometry from memory or prose alone.

## 7. First-session definition of done

The first ArcGIS Pro session is complete when all of the following are true:

- The project is saved under `02_WORKING`.
- A Local Scene exists in EPSG:32717.
- The default geodatabase is confirmed.
- Folder connections are added.
- A working copy of all four model files exists.
- The raw copy remains untouched.
- The inspection log exists and contains the initial inventory.
- No unsupported georeferencing has been applied.

## 8. Ready-to-paste prompt for the next chat

```text
We are starting SunTrace Milestone 2: ArcGIS Pro foundation.

Use the attached handoff and milestone documentation as the source of truth. Guide me one small verified step at a time. Wait for my screenshot or command output before advancing.

Current state:
- Repository: C:\Users\QKA\Documents\suntrace-chankillo
- Data root: C:\Users\QKA\Documents\SunTrace_Data
- Workspace zones: 01_RAW, 02_WORKING, 03_PUBLISH, 04_DOCUMENTATION
- Official model source inventory: Chanquillo.obj, Chanquillo.mtl, Chanquillo.jpg, Chanquillo1.jpg
- The OBJ uses model-local coordinates and is not georeferenced.
- Raw data must remain unchanged.
- Analysis CRS: WGS 1984 / UTM Zone 17S, EPSG:32717, metres.

Begin only with creating and saving the ArcGIS Pro project under:
C:\Users\QKA\Documents\SunTrace_Data\02_WORKING\ArcGIS_Pro\SunTrace_Chankillo

Do not import or transform the OBJ until the project, Local Scene, geodatabase, folder connections, working-copy location, and inspection log are established.
```

## 9. First instruction in the next chat

The first user action should be only:

> Open ArcGIS Pro, create a new project named `SunTrace_Chankillo`, and save it under `C:\Users\QKA\Documents\SunTrace_Data\02_WORKING\ArcGIS_Pro\SunTrace_Chankillo`. Then send a screenshot showing the saved project path and Catalog pane.

Do not combine that action with model import.
