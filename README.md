# Instant CSV Insight Dashboard

A browser-based CSV analytics workspace for uploading, inspecting, cleaning, analysing, visualising, filtering, and exporting datasets without writing code, SQL queries, or spreadsheet formulas.

Live Web App (Cloudflare Workers): https://instant-csv-insight-dashboard.suamndev1155.workers.dev

The application is designed as a client-side dashboard. CSV data is processed in the browser wherever practical and is not sent to external services for core functionality.

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Application Workflow](#application-workflow)
- [Content-Driven Responsive UI Architecture](#content-driven-responsive-ui-architecture)
- [Data Processing Architecture](#data-processing-architecture)
- [Directory Structure](#directory-structure)
- [Data Flow](#data-flow)
- [Privacy, Reliability, and Accessibility](#privacy-reliability-and-accessibility)
- [Development Setup](#development-setup)
- [Testing and Verification](#testing-and-verification)
- [Project Scope Note](#project-scope-note)

## Project Overview

Instant CSV Insight Dashboard turns raw CSV files into an interactive data-analysis workspace.

Users can upload a CSV, preview its contents, identify data-quality issues, selectively clean records, review statistics, create charts, filter and sort rows, and export results.

The original dataset is preserved during the session. Cleaning operations are applied to a separate working dataset so users can undo changes or restore the original data.

## Core Features

### CSV Upload and Preview
- Drag-and-drop and browse-to-upload.
- CSV parsing with Papa Parse.
- Delimiter detection and optional delimiter selection.
- Column type detection with manual overrides.
- Parsed data preview and useful upload error messages.

### Dataset Overview
- Total rows and columns.
- Missing values and duplicate rows.
- Numeric, text, and date column counts.
- Active-filter information where applicable.

### Data Cleaning Studio
Detect and review empty rows, duplicate records, missing values, leading/trailing whitespace, inconsistent dates, numbers stored as text, and malformed records.

For each supported issue, show its name, affected-record count, explanation, and suggested operation. Let users preview, apply, or skip the operation. Support undo and restore-original actions. Ambiguous values must be presented for review rather than silently changed.

### Analytics Dashboard
**Numeric columns:** sum, average, median, minimum, maximum, and standard deviation.

**Categorical columns:** unique values, most frequent values, and category distribution.

**Date columns:** earliest and latest dates, and time-based distribution.

### Visualization Studio
Supports bar, line, pie, doughnut, histogram, and scatter charts. Users can configure chart types and axes, inspect tooltips and legends, and export charts as PNG images.

### Data Explorer
- Search, sort, and filter records.
- Numeric range, date, and category filters.
- Matching-record count.
- Pagination or virtual scrolling.
- Horizontal scrolling contained within the table on mobile.

### Export Center
- Download cleaned CSV.
- Download filtered CSV.
- Export chart as PNG.
- Reset the current analysis.

## Technology Stack

| Area | Technology | Responsibility |
|---|---|---|
| UI framework | React | Component-based interface |
| Language | TypeScript | Typed application logic |
| Build tooling | Vite | Development server and production build |
| Styling | Tailwind CSS | Responsive styling |
| UI primitives | shadcn/ui and Radix UI | Accessible interface components |
| Icons | Lucide React | Interface icons |
| Charts | Recharts | Interactive visualisation |
| CSV parsing | Papa Parse | CSV parsing and serialisation |
| Data table | TanStack Table | Table state, sorting, and filtering |
| Large table rendering | TanStack Virtual | Virtualised rows |
| State management | Zustand | Shared dashboard state |
| Unit/component testing | Vitest and React Testing Library | Automated tests |
| Browser testing | Playwright | End-to-end and responsive checks |

Keep the stack modular and avoid dependencies that do not solve a clear requirement.

## System Architecture

The application uses a modular, client-side architecture. Presentation components are separated from CSV parsing, data cleaning, analytics, chart preparation, state management, and export logic.

```text
                         USER
                          |
                          v
                  REACT APPLICATION
                          |
          +---------------+----------------+
          |               |                |
          v               v                v
       Upload UI      Dashboard UI     Navigation UI
          |               |                |
          v               v                v
      CSV Parser      Feature Views    Responsive Layout
          |
          v
             DATA PROCESSING LAYER
          +-----------+-----------+-----------+
          |           |           |           |
          v           v           v           v
      Type Detect  Quality Scan  Normalise  Validation
          |           |           |           |
          +-----------+-----------+-----------+
                          |
                          v
                   ZUSTAND STORE
                          |
          +---------------+----------------+
          |               |                |
          v               v                v
       Cleaning        Analytics       Data Explorer
                          |
                          v
                    Chart Builder
                          |
                          v
                     Export Layer
                     CSV / PNG
```

### Architecture Layers

**1. Presentation layer**

Renders the upload workspace, overview cards, cleaning interface, analytics, chart controls, data table, and export controls. UI components should not contain complex CSV parsing or statistical algorithms.

**2. Application and state layer**

Zustand manages shared state and predictable actions. Typical state includes:
- Original and working datasets.
- Column metadata and detected types.
- Detected data-quality issues.
- Applied cleaning operations and undo history.
- Active filters, sorting, and chart configurations.
- Loading, success, warning, and error states.

Derived metrics and chart data should be recalculated when their source data or relevant filters change.

**3. Data processing layer**

Contains reusable functions for CSV parsing, column type detection, value normalisation, quality scanning, cleaning operations, statistical calculations, filtering, sorting, and chart-data preparation. Web Workers can handle expensive operations where appropriate.

**4. Visualisation layer**

Transforms the active dataset into chart-ready data and renders charts with Recharts. Chart configuration and data preparation should remain separate from chart rendering.

**5. Export layer**

Creates files from the correct state:
- Cleaned CSV: working dataset after applied cleaning operations.
- Filtered CSV: rows matching active filters.
- Chart PNG: selected chart, including its title and legend where supported.

## Application Workflow

```text
Open Application
      |
      v
Landing / Upload Screen
      |
      v
Select or Drop CSV File
      |
      v
Parse and Validate CSV
      |
      v
Preview Dataset and Detect Column Types
      |
      v
Preserve Original + Create Working Copy
      |
      v
Scan for Data-Quality Issues
      |
      v
Review Cleaning Suggestions
      |
      +------ Skip operation
      |
      +------ Preview and Apply operation
      |                  |
      |                  v
      |          Update Working Dataset
      |                  |
      |                  v
      |           Refresh Analysis
      |
      v
Explore Overview and Statistics
      |
      v
Configure and Inspect Charts
      |
      v
Search, Sort, and Filter Records
      |
      v
Export CSV / Chart PNG
```

### Workflow Details

1. **Upload:** The user selects a CSV. Validate and parse it, then show understandable errors if parsing fails.
2. **Inspect:** Display a preview and detect column types. Allow manual type overrides.
3. **Preserve:** Retain the parsed source as the original dataset and create a separate working copy.
4. **Clean:** Scan for quality issues. Let the user preview and confirm each supported operation. Update only the working copy.
5. **Analyse:** Calculate overview metrics and column statistics from the active dataset. Keep filtered analysis consistent with active filters.
6. **Visualise:** Recommend chart types based on column types. Allow users to configure axes and chart settings.
7. **Explore:** Support search, sorting, and filtering. Keep record counts and dependent views in sync.
8. **Export or reset:** Download the required output or restore the original dataset.

## Content-Driven Responsive UI Architecture

The interface is content-driven: components adapt to the amount and type of information available instead of relying on a fixed desktop canvas.

### Design Principles

1. **Mobile-first:** Begin with a usable single-column layout and progressively enhance it for larger screens.
2. **Fluid containers:** Use available space while keeping content readable.
3. **Content-aware grids:** Metric cards and chart panels wrap based on available width.
4. **Progressive disclosure:** Advanced filters and chart controls can collapse on smaller screens.
5. **Local overflow:** Wide tables scroll inside their own container, not across the entire page.
6. **Consistent interaction:** Controls work with touch, keyboard, and pointer input.

### Responsive Behaviour

| Viewport | Layout behaviour |
|---|---|
| Small mobile | Compact header, one-column content, stacked metric cards, collapsible filters |
| Large mobile | One-column dashboard with more generous spacing |
| Tablet | Collapsible navigation, flexible metric grid, adaptive chart layout |
| Laptop | Full navigation, multi-column metrics, two-column charts when space allows |
| Desktop | Full dashboard and data explorer |
| Ultrawide | Wider content area with sensible maximum reading widths; avoid stretched cards |

### CSS Unit Conventions

| Use | Unit |
|---|---|
| Font sizes | `rem` |
| Layout widths | `%` |
| Borders and shadows | `px` |
| Fullscreen sections | `vw` |
| Button padding | `em` |

Use CSS Grid and Flexbox, fluid sizing, and breakpoints only where the content needs a different arrangement. Avoid fixed-width page layouts and unintended horizontal scrolling.

### Component Layout Model

```text
AppShell
├── AppHeader
├── Sidebar / MobileNavigation
└── MainContent
    ├── UploadWorkspace
    └── DashboardWorkspace
        ├── DatasetOverview
        ├── CleaningStudio
        ├── AnalyticsDashboard
        ├── VisualizationStudio
        ├── DataExplorer
        └── ExportCenter
```

Each feature should own its presentation components while sharing domain logic and dashboard state through defined interfaces.

## Data Processing Architecture

### Original and Working Dataset

```text
Original Dataset (preserved)
          |
          +--------------------------+
                                     |
                                     v
                              Working Dataset
                                     |
                                     v
                            Cleaning Operations
                                     |
                                     v
                              Active Analysis
```

The original dataset must not be mutated by cleaning operations. Undo and restore actions operate on the working dataset and its operation history.

### Column Type Detection

- Inspect actual values before classifying a column as numeric, text/categorical, or date.
- Preserve raw values when interpretation is uncertain.
- Allow manual type overrides.
- Keep parsing separate from display formatting.

### Safe Cleaning Lifecycle

1. Identify affected records.
2. Explain the detected issue.
3. Prepare a preview of the proposed change.
4. Wait for user confirmation.
5. Apply the operation to the working dataset only.
6. Record sufficient history to support undo.
7. Refresh dependent metrics, charts, and table views.

### Large Dataset Handling

- Use Web Workers for expensive processing where appropriate.
- Use virtual scrolling for large tables.
- Avoid unnecessary repeated copies of large datasets.
- Show progress or loading feedback for long operations.
- Handle parsing failures and resource limits gracefully.

## Directory Structure

The following is a recommended logical structure for the React + TypeScript application. It reflects feature areas and source paths referenced in the supplied project notes. Adjust filenames to match the actual repository.

```text
instant-csv-insight-dashboard/
│
├── public/
│   └── assets/
│
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx
│   │   │   ├── AppSidebar.tsx
│   │   │   └── AppLayout.tsx
│   │   ├── upload/
│   │   │   └── CsvUpload.tsx
│   │   ├── overview/
│   │   │   └── DatasetOverview.tsx
│   │   ├── charts/
│   │   │   └── ChartCard.tsx
│   │   ├── table/
│   │   │   └── DataExplorer.tsx
│   │   └── ui/
│   │
│   ├── features/
│   │   ├── csv/
│   │   │   ├── parser.ts
│   │   │   └── typeDetection.ts
│   │   ├── cleaning/
│   │   │   ├── scanner.ts
│   │   │   ├── operations.ts
│   │   │   └── history.ts
│   │   ├── analytics/
│   │   │   ├── statistics.ts
│   │   │   └── distributions.ts
│   │   ├── visualization/
│   │   │   ├── recommendations.ts
│   │   │   ├── chartData.ts
│   │   │   └── chartConfig.ts
│   │   ├── export/
│   │   │   ├── exporters.ts
│   │   │   └── csvExport.ts
│   │   └── __tests__/
│   │       └── engine.test.ts
│   │
│   ├── store/
│   │   └── useDashboardStore.ts
│   ├── hooks/
│   ├── types/
│   │   ├── dataset.ts
│   │   ├── cleaning.ts
│   │   └── charts.ts
│   ├── utils/
│   │   ├── formatters.ts
│   │   └── validators.ts
│   ├── styles/
│   │   └── globals.css
│   └── workers/
│       └── csv.worker.ts
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── eslint.config.js
├── README.md
├── prd.md
└── design.md
```

### Directory Responsibilities

| Directory | Responsibility |
|---|---|
| `components/layout/` | Header, sidebar, navigation, and page shell |
| `components/upload/` | File upload and upload feedback |
| `components/overview/` | Dataset overview interface |
| `components/charts/` | Chart presentation components |
| `components/table/` | Data Explorer interface |
| `components/ui/` | Reusable low-level UI primitives |
| `features/csv/` | CSV parsing, delimiter handling, and type detection |
| `features/cleaning/` | Quality scanning and cleaning operations |
| `features/analytics/` | Statistical calculations and distributions |
| `features/visualization/` | Chart recommendations, data preparation, and configuration |
| `features/export/` | CSV and PNG export functions |
| `store/` | Shared Zustand dashboard state |
| `types/` | Shared TypeScript domain types |
| `utils/` | General formatting and validation helpers |
| `workers/` | Web Workers for intensive browser-side tasks |

> This is a recommended structure, not a claim that every listed file already exists. Preserve the current repository's working paths and filenames when applying this organisation.

## Data Flow

```text
CSV File
   |
   v
Papa Parse
   |
   v
Parsed Rows + Column Metadata
   |
   v
Type Detection and Quality Scan
   |
   v
Zustand Dashboard Store
   |
   +----------------+----------------+----------------+
   |                |                |                |
   v                v                v                v
Overview         Analytics        Charts         Data Explorer
   |                |                |                |
   +----------------+----------------+----------------+
                    |
                    v
              Export Functions
```

When the working dataset or active filters change, dependent views must use the updated source state. This prevents stale metrics, chart data, or record counts.

## Privacy, Reliability, and Accessibility

### Data Integrity
- Preserve the original dataset during the session.
- Never silently delete or rewrite user records.
- Preview cleaning changes before applying them.
- Keep cleaning operations reversible where supported.
- Ensure exports reflect the selected dataset and filters.

### Privacy
- Process CSV data in the browser wherever practical.
- Do not send uploaded CSV contents to external services for core functionality.
- Do not require API keys for basic CSV analysis.
- Avoid logging sensitive row contents to the browser console.

### Error Handling

Handle unsupported formats, empty or invalid CSV files, inconsistent delimiters, malformed records, unrecognised values, oversized files, failed exports, and unexpected processing errors. Provide visible loading, success, warning, and error states.

### Accessibility
- Use semantic HTML and accessible labels.
- Support keyboard navigation and visible focus states.
- Provide meaningful chart descriptions where possible.
- Do not communicate status using colour alone.
- Keep touch targets usable on mobile devices.

## Development Setup

### Prerequisites
- Node.js (a currently supported LTS version).
- npm.
- A modern browser.

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

### Create a production build

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

### Run tests

If these scripts are configured in `package.json`:

```bash
npm run test
npm run lint
```

Check the repository's `package.json` for the exact available scripts.

## Testing and Verification

Test with both clean and deliberately messy CSV files.

### Suggested CSV test cases
- Standard comma-separated CSV.
- Semicolon-delimited CSV.
- UTF-8 BOM.
- Quoted values containing commas.
- Quoted multiline fields.
- Blank rows and missing values.
- Duplicate records.
- Duplicate or empty headers.
- Numeric values stored as text.
- Negative and accounting-style numeric values.
- Inconsistent or invalid dates.
- Special characters.
- Empty files and malformed structures.
- Large datasets.

### Functional checklist
- [ ] Upload using the file browser.
- [ ] Upload using drag-and-drop.
- [ ] Reject unsupported file formats.
- [ ] Parse supported delimiters correctly.
- [ ] Detect column types and allow overrides.
- [ ] Preserve the original dataset.
- [ ] Preview and apply cleaning operations.
- [ ] Undo cleaning operations.
- [ ] Restore the original dataset.
- [ ] Recalculate statistics after data changes.
- [ ] Update charts when data or filters change.
- [ ] Search, sort, and filter records correctly.
- [ ] Export cleaned and filtered CSV files.
- [ ] Export chart images.
- [ ] Display loading, error, and success states.

### Responsive checklist
- [ ] No unintended page-wide horizontal overflow.
- [ ] Navigation works at narrow widths.
- [ ] Metric cards wrap correctly.
- [ ] Charts remain readable.
- [ ] Filters are accessible on mobile.
- [ ] Data table scrolls inside its own container.
- [ ] Buttons and dialogs work with touch and keyboard input.

### Existing Verification Notes

The supplied implementation notes report that the application was tested with a sample dataset and a malformed semicolon-delimited CSV containing a UTF-8 BOM, irregular headers, multiline fields, blank rows, duplicates, invalid dates, and extra columns.

The notes also report:
- 10 of 10 engine unit tests passed.
- TypeScript typecheck and production build succeeded.
- Browser checks covered upload errors, cleaning history, numeric and date sorting, live filter updates, chart reconfiguration, PNG export, filtered CSV export, and page overflow at tested desktop and mobile viewport sizes.

These are results reported in the supplied project notes. Rerun tests against the current repository before release.

## Project Scope Note

A **Procedural 3D Mountain Engine** is not part of the Instant CSV Insight Dashboard requirements or the described implementation. This dashboard uses 2D data visualisations through Recharts. Procedural terrain generation or 3D mountain rendering would be a separate project or a separately scoped feature, and should not be added unless the product scope changes.

## Project Status

The supplied project notes describe the main CSV upload, cleaning, analytics, charting, data exploration, and export workflows as implemented, followed by a functionality and browser audit.

For the latest implementation status, inspect the current source code, run the project tests, and verify the production build before release.
