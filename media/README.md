# Project media

This directory stores lightweight, publication-reviewed media that documents SunTrace milestones.

## Organization

```text
media/
└── milestones/
    └── NN-short-milestone-name/
        ├── README.md
        ├── media-manifest.csv
        ├── contact-sheet.jpg
        └── screenshots/
```

## Naming convention

Use lowercase kebab-case with a two-digit sequence number:

```text
01-action-or-result.png
02-next-action-or-result.png
```

The sequence should tell the milestone story without relying on capture timestamps.

## Include

- Screenshots that prove a milestone result.
- Diagrams created for the project.
- Exported images that are small enough for Git.
- Alt text and captions in the milestone README.
- One manifest row for every media file.

## Do not include

- Raw OBJ, MTL, texture packages, ZIP archives, DEM tiles, point clouds, geodatabases, ArcGIS caches, or temporary exports.
- Credentials, tokens, private URLs, email addresses, or confidential browser content.
- Third-party images unless redistribution rights are clear.
- Duplicate screenshots that add no documentary value. Transitional screenshots may be retained only when they explain a correction or decision.

## Review checklist

Before committing any image:

1. Confirm the image supports a documented milestone.
2. Check local paths, browser tabs, bookmarks, account names, notifications, and recent-file lists.
3. Confirm no credential or private identifier appears.
4. Confirm reuse rights for third-party content.
5. Add an accurate caption and alt text.
6. Optimize the image without making text unreadable.
7. Update the manifest.
8. Preview the rendered Markdown on GitHub.
