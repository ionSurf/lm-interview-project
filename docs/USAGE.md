# Using the Image Annotation Tool

This guide walks through every feature of the app with screenshots captured directly from the running application.

---

## Table of contents

1. [Starting the app](#1-starting-the-app)
2. [Opening or creating a database](#2-opening-or-creating-a-database)
3. [Loading images](#3-loading-images)
4. [Drawing a bounding box](#4-drawing-a-bounding-box)
5. [Filling in the annotation form](#5-filling-in-the-annotation-form)
6. [Managing annotations](#6-managing-annotations)
7. [Zoom and navigation](#7-zoom-and-navigation)
8. [Undo](#8-undo)
9. [Exporting data](#9-exporting-data)
10. [Statistics panel](#10-statistics-panel)
11. [Keyboard shortcuts](#11-keyboard-shortcuts)

---

## 1. Starting the app

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge. The app requires a Chromium-based browser — Firefox and Safari are not supported because of the File System Access API.

When the app loads with no database open you will see the empty canvas and two action buttons.

![Initial state](screenshots/01-initial-state.png)

---

## 2. Opening or creating a database

All annotations are stored in a single `.json` file on your disk. You can either open an existing one or create a new one.

**New database** — click **New Database** (header or side panel). A save-as dialog opens; choose a folder and filename (e.g. `my-project.json`). An empty database is created and saved immediately.

**Open existing database** — click **Open Database**. A file picker opens; select any `.json` file that was previously saved by this app.

Once a database is open the header toolbar changes to show the **Undo**, **Export CSV**, and **Export JSON** buttons.

![Empty database opened](screenshots/02-empty-database.png)

---

## 3. Loading images

With a database open, click **+ Load Image** in the side panel to import an image file from your disk (JPEG, PNG, WebP, BMP, GIF are all supported).

The image is never copied into the database — only its filename and metadata are stored. The actual file stays on your disk.

**Thumbnails** are generated automatically and shown in the image list for quick visual reference.

![Image list with one image](screenshots/03-image-list.png)

> **Returning to a saved session?** If you re-open a database from a previous session, the image files won't be loaded automatically (object URLs are session-only). Each image row will show an **Attach** button — click it to re-link the original file. The app navigates to that image immediately after attaching.

---

## 4. Drawing a bounding box

After an image is open, the canvas fills the main area. Move your cursor to the canvas — it turns into a crosshair.

**Click and drag** to draw a rectangle around any object. The box is normalised automatically, so you can draw in any direction. Release the mouse button to confirm the box; a dashed green outline indicates the pending annotation.

![Canvas with existing annotations](screenshots/05-canvas-annotations.png)

The side panel shows all annotations for the current image. Each annotation is listed with its label, description, and exact pixel dimensions.

**Click inside an existing box** (without dragging) to select it — it turns amber and is highlighted in the list. Press `Delete` or `Backspace` to delete the selected annotation.

---

## 5. Filling in the annotation form

After releasing the mouse, the **New Annotation** form appears in the side panel. The label field is focused automatically.

![Annotation form after drawing a box](screenshots/06-annotation-form.png)

Fill in the required **Label** (e.g. `Car`, `Pedestrian`, `Sign`) and an optional **Description** for extra context.

![Annotation form with label and description filled](screenshots/07-annotation-form-filled.png)

| Control | Action |
|---|---|
| `Enter` | Save the annotation |
| `Escape` | Discard the box and cancel |
| **Save** button | Save the annotation |
| **Cancel** button | Discard the box and cancel |

The annotation is saved to the `.json` file on disk immediately. The undo history also records this step.

---

## 6. Managing annotations

### Edit an annotation

Hover over any annotation row in the side panel to reveal the **✏ Edit** button (pencil icon). Click it to open the edit form, which pre-fills the current label and description. Save with `Enter` or the **Save** button.

### Delete an annotation

Hover over a row and click the **✕ Delete** button, or select the annotation on canvas and press `Delete` / `Backspace`. The annotation is removed from the database and the file is saved immediately.

### Navigate back to the image list

Click the **‹** back arrow at the top of the side panel to return to the image list without losing any data.

---

## 7. Zoom and navigation

Use the scroll wheel over the canvas to zoom in and out (range: 15% – 800%). The toolbar in the bottom-right corner provides the same controls with buttons:

| Button | Action |
|---|---|
| `−` | Zoom out |
| `+` | Zoom in |
| `↺` | Reset to 100% |
| Percentage readout | Shows current zoom level |

When the image is larger than the viewport, the canvas area becomes scrollable in both directions. Zoom resets to 100% each time you switch to a different image.

---

## 8. Undo

Every change — adding, editing, or deleting an annotation — is saved immediately *and* pushed onto the undo history (up to 20 steps per session).

![Header toolbar showing Undo and Export buttons](screenshots/08-header-toolbar.png)

Click **↺ Undo** in the header or press `Ctrl+Z` / `⌘Z` to restore the previous database state. The Undo button is greyed out and disabled when there is nothing to undo.

> Undo history is session-only. Closing the tab or reloading the page clears it.

---

## 9. Exporting data

Both export buttons are visible in the header whenever a database is open.

**Export JSON** — downloads the full database as a formatted `.json` file. Useful for backups or sharing the complete dataset.

**Export CSV** — downloads a flat `.csv` file with one row per annotation. Each row contains 11 columns:

| Column | Description |
|---|---|
| `id` | Annotation UUID |
| `imageId` | Parent image UUID |
| `filename` | Original image filename |
| `label` | Annotation label |
| `description` | Free-text description |
| `x`, `y` | Top-left corner in natural image pixels |
| `width`, `height` | Box dimensions in natural image pixels |
| `createdAt` | ISO 8601 creation timestamp |
| `updatedAt` | ISO 8601 last-modified timestamp |

The CSV export is the primary format for feeding annotations into ML training pipelines.

---

## 10. Statistics panel

When a database is open and no image is selected, the side panel shows a **Summary** section below the image list.

![Stats panel with label frequency](screenshots/04-stats-panel.png)

The summary displays:
- **Total images** and **total annotations** in the database
- **Top labels** — up to 5 most-used labels, each with a proportional frequency bar and count

Use this panel to quickly check class distribution before exporting your dataset.

---

## 11. Keyboard shortcuts

| Shortcut | Context | Action |
|---|---|---|
| `Ctrl+Z` / `⌘Z` | Anywhere | Undo last change |
| `Delete` / `Backspace` | Canvas focused, annotation selected | Delete selected annotation |
| `Enter` | Annotation form open | Save the annotation |
| `Escape` | Annotation form open | Cancel and discard the box |
