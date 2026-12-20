# Design System & Responsive UI Specification

## Instant CSV Insight Dashboard

**Document version:** 1.0\
**Status:** Initial design specification\
**Design approach:** Mobile-first, responsive, accessible, data-focused\
**Primary platform:** Modern web browsers

------------------------------------------------------------------------

## 1. Design Vision

Create a clean, approachable dashboard that makes CSV analysis feel
simple, even for users with no data-analysis experience.

The interface should: - Work smoothly on mobile phones, tablets,
laptops, desktops, and ultrawide displays. - Make the upload-to-insight
journey obvious. - Present complex data in clear, digestible sections. -
Keep charts and tables readable at different screen sizes. - Use
consistent spacing, typography, borders, and interaction patterns. -
Avoid unnecessary visual decoration that competes with the data.

### Design principles

1.  **Mobile-first:** Start with a narrow-screen layout, then
    progressively enhance it.
2.  **Clarity over density:** Prioritise the most useful information and
    avoid overcrowded cards.
3.  **Progressive disclosure:** Show essential information first; place
    advanced controls behind expandable panels.
4.  **Consistent units:** Follow the unit conventions in Section 4.
5.  **Accessible by default:** Support keyboard navigation, readable
    contrast, and clear focus indicators.
6.  **Responsive data visualisation:** Adapt chart layout and table
    interaction to the available space.

------------------------------------------------------------------------

## 2. Recommended Technology Stack

Use a modern TypeScript-based frontend stack with reusable components
and a mobile-first styling system.

  -----------------------------------------------------------------------
  Layer                   Recommended technology  Purpose
  ----------------------- ----------------------- -----------------------
  Framework               React                   Component-based user
                                                  interface

  Language                TypeScript              Type safety and
                                                  maintainability

  Build tool              Vite                    Fast development and
                                                  production builds

  Styling                 Tailwind CSS            Responsive
                                                  utility-first styling

  Component primitives    shadcn/ui + Radix UI    Accessible, reusable
                                                  interface components

  Icons                   Lucide React            Consistent interface
                                                  icons

  Charts                  Recharts                Responsive interactive
                                                  charts

  CSV parsing             Papa Parse              Browser-side CSV
                                                  parsing

  Data processing         TypeScript utility      Cleaning, type
                          modules                 detection, and metrics

  Large data processing   Web Workers             Keep intensive
                                                  processing off the UI
                                                  thread

  Table                   TanStack Table          Sorting, filtering, and
                                                  table state

  Virtualisation          TanStack Virtual        Efficient rendering of
                                                  large datasets

  Forms and validation    React Hook Form + Zod   Validated settings and
                                                  controls

  State management        Zustand                 Lightweight shared
                                                  dashboard state

  Routing                 React Router            Optional multi-page
                                                  navigation

  Testing                 Vitest + React Testing  Unit and component
                          Library                 tests

  End-to-end testing      Playwright              Responsive workflow and
                                                  browser testing
  -----------------------------------------------------------------------

### Recommended implementation approach

-   Keep CSV parsing and analysis in the browser for the MVP.
-   Use Web Workers for expensive parsing, cleaning, or aggregation.
-   Keep the original dataset immutable and store cleaning changes
    separately.
-   Use CSS Grid and Flexbox for page layout.
-   Use CSS custom properties for design tokens.
-   Use Tailwind breakpoints for responsive utilities, with custom media
    queries when needed.
-   Avoid adding a backend until features such as accounts, cloud
    storage, or shared reports are required.

------------------------------------------------------------------------

## 3. Visual Design Direction

### 3.1 Overall Style

Use a modern analytics-dashboard style: - Light neutral page
background. - White or near-white content surfaces. - Dark,
high-contrast text. - One primary brand colour for key actions. - Subtle
borders and restrained shadows. - Rounded cards and controls. - Clear
chart colours with accessible contrast.

### 3.2 Suggested Colour Palette

  Token             Suggested value   Usage
  ----------------- ----------------- ------------------------------------
  Primary           `#4F46E5`         Main buttons, active states, links
  Primary hover     `#4338CA`         Hover state for primary actions
  Page background   `#F8FAFC`         Main application background
  Surface           `#FFFFFF`         Cards, panels, menus
  Surface muted     `#F1F5F9`         Secondary panels and table headers
  Text primary      `#0F172A`         Main headings and content
  Text secondary    `#64748B`         Descriptions and supporting text
  Border            `#E2E8F0`         Card borders, dividers, inputs
  Success           `#16A34A`         Successful cleaning and completion
  Warning           `#D97706`         Data-quality warnings
  Danger            `#DC2626`         Errors and destructive actions
  Info              `#0284C7`         Informational messages

Do not rely on colour alone to communicate status. Pair status colours
with text, icons, or labels.

### 3.3 Dark Mode

Dark mode may be included as a later enhancement. Define semantic colour
tokens from the beginning so that dark theme support can be added
without rewriting component styles.

------------------------------------------------------------------------

## 4. Unit and Sizing Conventions

Follow these conventions consistently throughout the application.

  UI property           Required unit   Usage
  --------------------- --------------- ----------------------------------------------
  Font size             `rem`           All typography sizes
  Layout widths         `%`             Fluid containers, cards, columns, and panels
  Borders               `px`            Border thickness and outlines
  Shadows               `px`            Shadow offsets and blur radius
  Fullscreen sections   `vw`            Full-viewport-width sections
  Button padding        `em`            Padding relative to button text size

### Additional layout guidance

-   Use `rem` for spacing, gaps, radii, and most fixed component
    dimensions where practical.
-   Use `%` for fluid widths.
-   Use `min()`, `max()`, and `clamp()` to control fluid sizing.
-   Use `vh` or `dvh` for viewport-height behaviour when needed; use
    `vw` for viewport-width sections.
-   Use `px` for fine details such as borders and shadow geometry.
-   Use `em` for button padding so the padding scales with the button's
    font size.
-   Avoid fixed pixel widths for major page containers.
-   Avoid fixed heights for cards containing variable content.

### Example CSS tokens

``` css
:root {
  /* Typography */
  --font-xs: 0.75rem;
  --font-sm: 0.875rem;
  --font-md: 1rem;
  --font-lg: 1.125rem;
  --font-xl: 1.25rem;
  --font-2xl: 1.5rem;
  --font-3xl: 1.875rem;
  --font-4xl: 2.25rem;

  /* Spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;

  /* Borders and radii */
  --border-width: 1px;
  --radius-sm: 0.375rem;
  --radius-md: 0.625rem;
  --radius-lg: 0.875rem;
  --radius-xl: 1rem;

  /* Surfaces */
  --page-bg: #f8fafc;
  --surface: #ffffff;
  --text-primary: #0f172a;
  --text-secondary: #64748b;
  --border-color: #e2e8f0;
  --primary: #4f46e5;
}

/* Buttons use em-based padding */
.button {
  font-size: 1rem;
  padding: 0.7em 1.1em;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
}

/* Fluid page container */
.page-container {
  width: 92%;
  margin-inline: auto;
}

/* Full-width section */
.fullscreen-section {
  width: 100vw;
}

/* Subtle shadow geometry uses px */
.card {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}
```

------------------------------------------------------------------------

## 5. Typography System

Use a highly readable sans-serif font. Recommended options: - Inter -
Geist Sans - system-ui fallback

Use `rem` for every font size. The following scale is a starting point:

  Text style      Font size   Weight Usage
  ------------ ------------ -------- ---------------------------
  Display         `2.25rem`      700 Main landing heading
  H1             `1.875rem`      700 Main page heading
  H2               `1.5rem`      650 Section headings
  H3              `1.25rem`      600 Card headings
  Body large     `1.125rem`      400 Introductory copy
  Body               `1rem`      400 Main content
  Body small     `0.875rem`      400 Secondary content
  Caption         `0.75rem`      500 Metadata and chart labels

### Typography rules

-   Body line-height: approximately `1.5`.
-   Heading line-height: approximately `1.2`.
-   Keep paragraph line lengths comfortable.
-   Do not shrink essential text to fit a card; allow wrapping.
-   Use tabular numerals for metrics where supported:
    `font-variant-numeric: tabular-nums`.

------------------------------------------------------------------------

## 6. Responsive Breakpoints

Use a mobile-first breakpoint strategy. These breakpoints are initial
design values and can be adjusted after testing.

  ------------------------------------------------------------------------
  Device range                        Viewport width Layout behaviour
  --------------------- ---------------------------- ---------------------
  Small mobile                         Up to `479px` Single-column layout

  Large mobile                      `480px`--`639px` Single column,
                                                     slightly wider cards

  Tablet                            `640px`--`767px` Flexible two-column
                                                     sections where
                                                     suitable

  Small laptop                     `768px`--`1023px` Compact dashboard
                                                     layout

  Desktop                         `1024px`--`1279px` Full dashboard grid

  Large desktop                   `1280px`--`1535px` Wider charts and
                                                     multi-column cards

  Ultrawide                       `1536px` and above Centre content and
                                                     limit reading width
  ------------------------------------------------------------------------

### Responsive rules

-   Start with the smallest screen layout.
-   Add columns only when the available width can support readable
    content.
-   Use fluid widths instead of hardcoded card widths.
-   Prevent horizontal overflow at every breakpoint.
-   Keep touch targets comfortably large on touch devices.
-   Do not simply scale down the desktop dashboard; reorganise it for
    mobile.

### Example media queries

``` css
.dashboard-grid {
  display: grid;
  grid-template-columns: 100%;
  gap: 1rem;
}

@media (min-width: 640px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (min-width: 1536px) {
  .page-container {
    width: 88%;
    max-width: 100rem;
  }
}
```

------------------------------------------------------------------------

## 7. Application Layout

### 7.1 Desktop Layout

Use a dashboard structure with: - Header across the top. - Optional
compact sidebar for navigation or tools. - Main content area. -
Responsive metric cards. - Charts arranged in a two-column grid where
appropriate. - Data table spanning the full available content width.

Suggested desktop structure:

``` text
+-------------------------------------------------------------+
| Logo / Product Name       Current File       Reset / Menu   |
+-------------+-----------------------------------------------+
|             | Dataset Overview                              |
| Sidebar     | +----------+ +----------+ +----------+         |
|             | | Rows     | | Columns  | | Missing  |         |
| Navigation  | +----------+ +----------+ +----------+         |
|             |                                               |
|             | Data Quality / Cleaning Summary               |
|             |                                               |
|             | +-------------------+ +-------------------+   |
|             | | Chart 1           | | Chart 2           |   |
|             | +-------------------+ +-------------------+   |
|             |                                               |
|             | Data Explorer                                 |
|             | +-------------------------------------------+ |
|             | | Search / Filters / Sort                    | |
|             | | Table                                     | |
|             | +-------------------------------------------+ |
+-------------+-----------------------------------------------+
```

### 7.2 Mobile Layout

On mobile: - Hide the persistent desktop sidebar. - Use a compact top
bar. - Use a menu button or bottom navigation if navigation is needed. -
Stack summary cards vertically or in a two-column grid when readable. -
Stack charts vertically. - Make chart controls collapsible. - Put table
filters in a drawer or expandable panel. - Allow horizontal scrolling
inside the table container only. - Keep the main page itself free from
horizontal overflow.

Suggested mobile structure:

``` text
+--------------------------------+
| Logo                Menu       |
+--------------------------------+
| Instant CSV Insight Dashboard  |
|                                |
| +----------------------------+ |
| | Upload CSV                 | |
| | Browse / Drag and drop     | |
| +----------------------------+ |
|                                |
| Dataset Overview               |
| +--------------+ +-----------+ |
| | Rows         | | Columns   | |
| +--------------+ +-----------+ |
| +----------------------------+ |
| | Missing Values             | |
| +----------------------------+ |
|                                |
| Data Quality                   |
| +----------------------------+ |
| | Cleaning suggestions       | |
| +----------------------------+ |
|                                |
| Charts                         |
| +----------------------------+ |
| | Chart 1                    | |
| +----------------------------+ |
| +----------------------------+ |
| | Chart 2                    | |
| +----------------------------+ |
|                                |
| Data Explorer                  |
| [Search] [Filters]             |
| +----------------------------+ |
| | Scrollable data table      | |
| +----------------------------+ |
+--------------------------------+
```

------------------------------------------------------------------------

## 8. Component Design Specifications

### 8.1 Header

**Purpose:** Provide product identity and access to current-session
actions.

Requirements: - Product logo/name on the left. - Current file name when
a dataset is loaded. - Reset or new-file action. - Optional theme and
settings controls. - Compact layout on mobile. - Header should remain
usable without consuming excessive vertical space.

### 8.2 CSV Upload Card

**Purpose:** Make the first action immediately clear.

Requirements: - Large drop zone with upload icon. - Clear heading:
"Upload your CSV file". - Supporting text with accepted format and size
limit. - Primary button: "Browse files". - Drag-over visual state. -
Uploading, success, and error states. - On mobile, use a prominent
browse button because drag-and-drop may not be available.

### 8.3 Metric Cards

**Purpose:** Display key dataset information.

Initial cards: - Total rows. - Total columns. - Missing values. -
Duplicate rows.

Requirements: - Large numeric value. - Short label. - Optional
supporting description. - Consistent card height where practical. - Wrap
long numbers rather than overflowing. - Use a one-column or two-column
layout on narrow screens and a wider grid on desktop.

### 8.4 Data Cleaning Panel

**Purpose:** Explain data issues and allow controlled cleaning.

Requirements: - Show issue name and affected row/cell count. - Use clear
status labels: Suggested, Applied, Skipped. - Provide Preview, Apply,
and Skip actions. - Use expandable details for affected columns or
example values. - Use confirmation for destructive or broad
operations. - On mobile, stack issue details and actions vertically.

### 8.5 Chart Cards

**Purpose:** Present insights in a visual and interactive form.

Requirements: - Chart title and short description. - Chart type and
column selectors. - Responsive chart container. - Hover or tap
tooltips. - Legend that wraps or moves below the chart on small
screens. - Avoid labels overlapping on mobile. - Provide a text-based
summary or accessible description for important charts. - Use a minimum
chart height that preserves readability, while allowing the container to
adapt to content.

### 8.6 Data Table

**Purpose:** Let users inspect records.

Requirements: - Search and filter controls above the table. - Sortable
column headers. - Sticky header when useful. - Pagination or virtual
scrolling for large datasets. - Horizontal scrolling contained within
the table region. - Clear empty and no-results states. - On very narrow
screens, prioritise key columns and allow users to scroll horizontally
rather than compressing all columns into unreadable widths.

### 8.7 Buttons

Button variants: - Primary: Main actions such as Upload, Apply Cleaning,
and Download. - Secondary: Preview, Configure, and Cancel. - Ghost:
Low-emphasis actions such as Reset Filters. - Danger: Remove or
destructive actions.

Requirements: - Use `em` for button padding. - Provide hover, active,
focus-visible, disabled, and loading states. - Ensure touch targets are
at least approximately `2.75rem` high where practical. - Include text
labels for important actions; do not rely only on icons.

Example:

``` css
.button {
  font-size: 1rem;
  padding: 0.75em 1.1em;
  min-height: 2.75rem;
  border: 1px solid transparent;
  border-radius: 0.625rem;
  font-weight: 600;
}
```

------------------------------------------------------------------------

## 9. Responsive Behaviour by Feature

  -----------------------------------------------------------------------
  Feature           Mobile            Tablet            Desktop /
                                                        Ultrawide
  ----------------- ----------------- ----------------- -----------------
  Header            Compact menu      Compact           Full header
                                      navigation        

  Sidebar           Hidden or drawer  Collapsible       Visible where
                                                        useful

  Upload            Full-width card   Medium-width card Prominent content
                                                        card

  Metrics           1--2 columns      2 columns         3--4 columns

  Cleaning panel    Stacked issue     Two-column where  Inline or
                    cards             suitable          multi-column

  Charts            One per row       One or two per    Two per row or
                                      row               suitable grid

  Filters           Drawer or         Inline where      Full toolbar
                    expandable area   space permits     

  Data table        Contained         Scroll or full    Full table
                    horizontal scroll table             

  Export actions    Full-width or     Inline            Inline
                    stacked                             
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 10. Accessibility Requirements

Target WCAG 2.2 AA where practical.

-   Use semantic HTML landmarks and headings.
-   Ensure all controls are keyboard accessible.
-   Provide visible `:focus-visible` styles.
-   Use accessible labels for icon-only buttons.
-   Use sufficient text and chart contrast.
-   Do not use colour as the only status indicator.
-   Provide accessible names and descriptions for charts.
-   Respect reduced-motion preferences.
-   Ensure text can be resized without breaking the layout.
-   Make interactive touch targets large enough for comfortable use.
-   Announce important upload, cleaning, and export status changes to
    assistive technologies.

------------------------------------------------------------------------

## 11. Interaction and Motion

Use subtle, purposeful motion only.

Suggested interactions: - Button hover and press feedback. - Short fade
or slide for panels and menus. - Progress indicator during parsing and
analysis. - Skeleton loading for dashboard sections. - Smooth but
restrained chart transitions.

Guidelines: - Keep most transitions around `150ms`--`250ms`. - Avoid
animations that delay access to data. - Disable or reduce non-essential
animation when `prefers-reduced-motion: reduce` is active. - Do not use
large page transitions for routine dashboard actions.

------------------------------------------------------------------------

## 12. Responsive Testing Matrix

Test the complete workflow at representative viewport sizes.

  Test profile       Example viewport Key checks
  ---------------- ------------------ ----------------------------------------
  Small phone             `320 × 640` No page overflow, readable upload flow
  Standard phone          `375 × 812` Metric cards and chart stacking
  Large phone             `430 × 932` Controls and table behaviour
  Small tablet           `768 × 1024` Two-column layout and navigation
  Large tablet          `1024 × 1366` Dashboard grid and chart sizing
  Laptop                 `1366 × 768` Full dashboard usability
  Desktop               `1920 × 1080` Balanced content width
  Ultrawide             `2560 × 1440` Content remains centred and readable

Also test: - Portrait and landscape orientations. - Browser zoom at
200%. - Keyboard-only navigation. - Touch interaction. - Long filenames
and long column names. - Large numeric values. - Empty datasets and very
wide CSV files. - Loading, error, warning, and no-results states.

------------------------------------------------------------------------

## 13. Suggested Project Structure

``` text
instant-csv-insight/
├── public/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── routes.tsx
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx
│   │   │   ├── AppSidebar.tsx
│   │   │   └── PageContainer.tsx
│   │   ├── upload/
│   │   │   └── CsvUpload.tsx
│   │   ├── overview/
│   │   │   └── MetricCard.tsx
│   │   ├── cleaning/
│   │   │   ├── CleaningPanel.tsx
│   │   │   └── CleaningIssue.tsx
│   │   ├── charts/
│   │   │   ├── ChartCard.tsx
│   │   │   └── ChartControls.tsx
│   │   └── table/
│   │       ├── DataTable.tsx
│   │       └── TableFilters.tsx
│   ├── features/
│   │   ├── csv/
│   │   ├── cleaning/
│   │   ├── analytics/
│   │   └── export/
│   ├── hooks/
│   ├── workers/
│   ├── store/
│   ├── styles/
│   │   ├── globals.css
│   │   └── tokens.css
│   ├── types/
│   └── utils/
├── tests/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

------------------------------------------------------------------------

## 14. Design Acceptance Criteria

The design is ready for implementation when:

1.  The interface follows a mobile-first responsive approach.
2.  The application works at all viewport sizes in the testing matrix.
3.  Typography uses `rem` units.
4.  Fluid layout widths use percentages where appropriate.
5.  Border thicknesses and shadow geometry use `px`.
6.  Fullscreen-width sections use `vw` where required.
7.  Button padding uses `em`.
8.  The page has no unintended horizontal overflow.
9.  Charts remain readable and interactive on mobile and desktop.
10. Tables keep horizontal scrolling inside their own container.
11. Buttons and controls have visible interaction states.
12. Keyboard navigation and accessible labels are implemented.
13. Loading, empty, success, warning, and error states are designed.
14. The visual system uses reusable design tokens and components.
15. The original CSV data and cleaning workflow remain understandable
    and clearly represented in the UI.

------------------------------------------------------------------------

## 15. Final Design Recommendation

Build the product as a **React + TypeScript + Vite** application, styled
with **Tailwind CSS**, using **shadcn/ui** for accessible interface
components, **Recharts** for visualisations, **Papa Parse** for CSV
parsing, and **TanStack Table/Virtual** for data exploration.

Use a mobile-first layout with CSS Grid and Flexbox. Keep the visual
design calm and focused, and use the specified unit conventions
consistently:

-   Font sizes: `rem`
-   Fluid layout widths: `%`
-   Borders and shadows: `px`
-   Fullscreen-width sections: `vw`
-   Button padding: `em`

The desktop dashboard should provide a rich analysis workspace, while
the mobile layout should prioritise upload, summary metrics, cleaning
actions, stacked charts, and a contained scrollable data table.

**End of document**
