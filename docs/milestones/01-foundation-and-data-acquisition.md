# Milestone 1 — Foundation and data acquisition

**Status:** Complete  
**Next milestone:** ArcGIS Pro project foundation  
**Repository:** `qusaikald/suntrace-chankillo`

## 1. Milestone purpose

This milestone established the technical, research, and data-governance foundation for SunTrace before any ArcGIS Pro modeling begins.

SunTrace is an interactive 3D web GIS project exploring how the observation points, the Thirteen Towers, the horizon, and the Sun may have supported an annual solar calendar at Chankillo, Peru.

The guiding rule is:

> A modern solar simulation is a visualization and analytical test; it must not be presented as archaeological proof.

## 2. Completed outcomes

### Development foundation

- React/Vite application created.
- ArcGIS Maps SDK for JavaScript integrated.
- Basic 3D scene validated.
- Git repository initialized on `main`.
- Initial commits created and pushed to the public GitHub repository.
- Project README expanded to describe the vision, architecture, V1 goal, evidence model, and development philosophy.

### Research and provenance foundation

- A `research` structure was created for archaeology, spatial data, models, methodology, and provenance.
- A provenance register was initialized.
- The official Chankillo 3D model was recorded as `SRC-002` after the row was corrected and completed.
- The project adopted a separation between documented evidence, inference, reconstruction, hypothesis, simulation, and uncertainty.

### Model acquisition

The official model download offered several representations. The original OBJ package was selected to preserve the closest available representation of the source rather than beginning with a converted GLB, glTF, or USDZ derivative.

The outer archive was retained in the raw-data workspace and extracted. Its structure exposed `source` and `textures` directories. The `source` directory contained a nested `model.zip`, which was also retained and extracted.

The final source inventory shown in the milestone is:

```text
Chanquillo.obj
Chanquillo.mtl
Chanquillo.jpg
Chanquillo1.jpg
```

The file spelling `Chanquillo` is retained because that is how the source package names the assets; it is not silently renamed to `Chankillo`.

### Spatial-reference finding

Inspection of the OBJ vertex values showed small, model-local coordinates rather than geographic coordinates or projected UTM eastings/northings. Therefore:

- The OBJ is not ready for direct GIS placement.
- No coordinate reference system should be assigned merely to make it appear located.
- Scale, axis orientation, handedness, units, model origin, rotation, elevation, and placement must be tested in a controlled working copy.
- The raw package must remain unchanged.

### Local GIS workspace

The local workspace was separated from the Git repository:

```text
C:\Users\QKA\Documents\SunTrace_Data\
├── 01_RAW\
├── 02_WORKING\
├── 03_PUBLISH\
└── 04_DOCUMENTATION\
```

Folder rules:

| Folder | Purpose | Rule |
|---|---|---|
| `01_RAW` | Original downloaded material | Preserve exactly; never edit in place |
| `02_WORKING` | ArcGIS Pro projects and derived working copies | Edits and tests belong here |
| `03_PUBLISH` | Reviewed outputs intended for sharing/publishing | Populate only after validation |
| `04_DOCUMENTATION` | Local notes, checksums, logs, and supporting records | Keep decisions and verification evidence |

## 3. Visual record

The complete screenshot sequence is in:

```text
media/milestones/01-foundation-data-acquisition/
```

![Milestone 1 contact sheet](../../media/milestones/01-foundation-data-acquisition/milestone-01-contact-sheet.jpg)

The [media README](../../media/milestones/01-foundation-data-acquisition/README.md) provides captions and alt text. The CSV manifest labels key evidence, historical states, and transitional states.

## 4. Confirmed facts versus unresolved questions

### Confirmed in this milestone

- The repository exists and accepted the initial project push.
- The original OBJ option was selected from the model download dialog.
- The raw outer ZIP and nested model ZIP were preserved during extraction.
- The extracted model package contains one OBJ, one MTL, and two JPG texture files.
- The OBJ uses model-local coordinates.
- The local GIS workspace has raw, working, publish, and documentation zones.
- The model source has a completed provenance entry in the state shown by the final screenshot.

### Not yet confirmed

- OBJ linear units.
- Exact horizontal scale.
- Vertical scale.
- Up axis and axis order.
- Model handedness.
- North orientation.
- Absolute elevation.
- Geographic anchor point.
- Transformation from local model space to WGS 84 / UTM Zone 17S.
- Survey control or survey-grade accuracy.
- Tower-level alignment accuracy.
- Exact eastern observation-point position.

These unknowns must remain explicit. ArcGIS Pro must be used to inspect and test them, not to hide them.

## 5. Data and publication rules

1. Never modify assets under `01_RAW`.
2. Copy source assets into a clearly named working subfolder before conversion or import.
3. Record every transform: unit assumption, scale factor, rotation, translation, vertical adjustment, and tool used.
4. Do not commit raw model packages or GIS working data to GitHub simply because they can be added.
5. Store lightweight documentation and publication-reviewed screenshots in Git.
6. Keep license and attribution information beside every publishable derivative.
7. Mark preliminary placement and geometry as preliminary.
8. Do not claim survey accuracy without survey control.

## 6. Milestone definition of done

This milestone is complete because:

- The application and repository foundation exists.
- The source model was acquired in the selected original format.
- The raw package was preserved.
- The model package contents were inventoried.
- The lack of embedded GIS placement was recognized.
- Provenance recording was started and the model row was published.
- A governed local GIS workspace was created.
- The evidence needed for a clean ArcGIS Pro handoff is documented.

## 7. Next milestone objective

Create an ArcGIS Pro project under `02_WORKING`, establish the correct project coordinate system, create a geodatabase and folder connections, copy—not move—the OBJ package into a working import area, and begin a logged inspection workflow.

The immediate goal is not to georeference the model. It is to build a controlled ArcGIS Pro environment in which scale, orientation, units, textures, and placement can be tested without touching the raw source.
