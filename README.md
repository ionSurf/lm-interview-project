# Image Annotation Tool

A browser-based image annotation tool that lets you draw bounding boxes on images, label objects, and persist everything to a local JSON file — no server, no account, no upload required.

---

## What problem does it solve?

Creating labeled training datasets for computer vision typically requires either heavyweight desktop software or cloud platforms that require uploading sensitive imagery. This tool runs entirely in the browser using the [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API), so your images and annotations never leave your machine.

It is designed for a single annotator working on a local dataset:
- Draw bounding boxes around objects with click-and-drag
- Attach a label and free-text description to each box
- Save everything to a `.json` file you own and control
- Export to CSV for downstream ML pipelines

---

## Features

### Annotation workflow
- **Draw bounding boxes** — click and drag on any image to create a rectangle; the box is normalised regardless of draw direction
- **Label & describe** — each annotation stores a label, an optional description, and ISO 8601 timestamps (`createdAt`, `updatedAt`)
- **Edit in place** — open the edit form for any annotation to update its label or description
- **Delete** — remove individual annotations with the delete button or the `Delete` / `Backspace` key
- **Click to select** — clicking inside an existing box selects it and highlights it in the list

### Image management
- **Load images** — import local image files (JPEG, PNG, WebP, etc.) via the browser's file picker
- **Session thumbnails** — a compact preview is generated automatically when you load an image; shown in the image list
- **Attach later** — if you open a saved database on a new session, you can re-attach each image file without re-importing it
- **Multiple images per database** — each database holds an unlimited number of images with their own annotation sets

### Database management
- **Open database** — open an existing `annotations.json` file from disk
- **New database** — create a fresh database at a location you choose via a save-as dialog
- **Auto-save** — every change (add, edit, delete, undo) is written to the file immediately

### Undo
- **Undo (Ctrl+Z / ⌘Z)** — restores the previous database state; up to 20 undo steps are kept per session
- **Undo button** in the header mirrors the keyboard shortcut; disabled when there is nothing to undo

### Zoom & navigation
- **Mouse wheel zoom** — scroll over the canvas to zoom in or out (15% – 800%)
- **Zoom toolbar** — dedicated `+`, `−`, and `1×` reset buttons
- **Scroll to pan** — when the image is larger than the viewport it becomes scrollable in both axes

### Export
- **Export JSON** — downloads the full database as a formatted `.json` file
- **Export CSV** — downloads a flat `.csv` with one row per annotation, 11 columns:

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

### Statistics
- **Stats panel** — shown in the side panel when a database is open and no image is selected
- Displays total image count, total annotation count, and a top-5 label frequency chart

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Z` / `⌘Z` | Undo last change |
| `Delete` / `Backspace` | Delete selected annotation |
| `Enter` | Save annotation form |
| `Escape` | Cancel annotation form |

---

## Tech stack

| Concern | Technology | Version |
|---|---|---|
| UI framework | React | 18.3 |
| Language | TypeScript | 5.6 (strict) |
| Bundler | Vite | 6 |
| Styling | Tailwind CSS | 3 |
| Unit tests | Vitest + jsdom | 2 |
| E2E tests | Playwright | 1.49 |
| Persistence | File System Access API | browser-native |
| IDs | uuid | 11 |

---

## Getting started

**Prerequisites**: Node.js 18+ and npm.

```bash
# Install dependencies
npm install

# Install Playwright browsers (first time only)
npx playwright install chromium

# Start the dev server
npm run dev
```

Open `http://localhost:5173` in a Chromium-based browser (Chrome, Edge, Arc).

> **Browser support**: The File System Access API is required. Firefox and Safari are not supported.

---

## Running tests

```bash
# Unit tests (Vitest)
npm run test

# Unit tests in watch mode
npm run test:watch

# E2E tests (Playwright, headless)
npm run test:e2e

# E2E tests with Playwright UI
npm run test:e2e:ui
```

Expected results: **35 unit tests** and **20 e2e tests** all pass.

---

## Project structure

```
src/
├── types/              # Shared TypeScript interfaces (Rect, Annotation, Database, …)
├── constants/          # App-wide constants (colors, limits, title)
├── services/           # Browser API wrappers (fileSystemService)
├── contexts/           # React context + global state (AnnotationContext)
├── hooks/              # Convenience hooks (useAnnotations)
├── utils/              # Pure utilities — canvas math, export, thumbnail generation
└── components/
    ├── layout/         # AppLayout, CanvasArea, SidePanel
    ├── canvas/         # AnnotationCanvas — drawing overlay
    ├── annotations/    # AnnotationForm, AnnotationEditForm, AnnotationList
    ├── stats/          # StatsPanel
    └── ui/             # Reusable primitives (Button)
tests/
├── unit/               # Vitest unit tests for services and utilities
└── e2e/                # Playwright end-to-end tests, one file per phase
docs/
├── CONTRIBUTING.md     # Architecture guide and extension recipes
├── AGENTS.md           # (symlink) AI agent guide — also at root
└── phase-1.md          # Foundational architecture notes
```

---

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for the architecture guide, step-by-step extension recipes, test-writing patterns, and code style rules.
