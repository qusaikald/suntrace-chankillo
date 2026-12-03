# Adding this media package to `suntrace-chankillo`

These steps assume Windows PowerShell and a local repository at:

```text
C:\Users\QKA\Documents\suntrace-chankillo
```

## 1. Download and extract the bundle

Extract `SunTrace_Project_Media_Package.zip` somewhere temporary, such as Downloads.

The extracted folder should contain `docs`, `media`, `README.md`, and `README_PROJECT_HISTORY_SNIPPET.md`.

## 2. Copy only the project folders

Copy these two folders into the repository root:

```text
docs
media
```

Do not replace the repository's existing root `README.md` with the bundle's `README.md`. The bundle README explains the package; it is not a replacement for the SunTrace project README.

## 3. Add the history links to the project README

Open `README_PROJECT_HISTORY_SNIPPET.md`. Copy its `Project history` section into the existing repository `README.md`, preferably before the final status/disclaimer area.

Check the links in the VS Code Markdown preview.

## 4. Review privacy before committing

Open every file under:

```text
media\milestones\01-foundation-data-acquisition\screenshots
```

The current screenshots may show local Windows paths, a GitHub account name, browser tabs, bookmarks, and account chrome. Keep them only if you are comfortable publishing those details. Crop or redact any detail you do not want public, and update `media-manifest.csv` when a filename or description changes.

## 5. Verify exactly what changed

From the repository root:

```powershell
git status --short
git diff -- README.md
git diff --stat
```

Expected new paths:

```text
docs/milestones/
docs/workflows/
media/
```

You should not see `SunTrace_Data`, ZIP packages, OBJ/MTL/JPG source assets, ArcGIS project files, `dist`, or `node_modules`.

## 6. Stage only the intended files

```powershell
git add README.md docs media
git status
```

Review the staged list carefully. If a raw data file appears, unstage it before continuing.

## 7. Commit

```powershell
git commit -m "docs: add foundation milestone media and ArcGIS Pro handoff"
```

## 8. Push

```powershell
git push
```

## 9. Verify on GitHub

Confirm that:

- Both milestone documents render.
- Screenshot links render.
- The contact sheet opens.
- The CSV manifest displays 13 rows.
- The root README history links work.
- No raw model or GIS data was published.

## Recommended `.gitignore` additions for GIS work

Add these only if they match the files ArcGIS Pro creates in or near the repository. The preferred design is still to keep ArcGIS work in `SunTrace_Data\02_WORKING`, outside the Git repository.

```gitignore
# ArcGIS Pro working files and caches
*.aprx
*.ppkx
*.stylx
*.sde
*.lock
*.sr.lock
*.gdb/
*.geodatabase
*.tpk
*.tpkx
*.slpk
*.vtpk
*.mmpk
scratch/
cache/

# Raw/working geospatial data
*.las
*.laz
*.dem
*.tif
*.tiff
*.img
*.obj
*.mtl
*.zip
```

Do not add an ignore pattern blindly if the project later needs to version a small, licensed, intentional file of that type. Review exceptions deliberately.
