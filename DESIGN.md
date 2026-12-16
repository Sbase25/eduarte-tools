---
name: Eduarte Tools
description: Jouw Eduarte, jouw startscherm. A student's phone home screen, run by Eduarte Tools.
colors:
  abyss: "#04170f"
  wallpaper-deep: "#082a23"
  forest: "#0e3c33"
  pine: "#13493d"
  fern: "#1a5a4b"
  moss: "#2b7560"
  lichen: "#8fd0b4"
  mint: "#c4f1d3"
  dew: "#e3f8ea"
  leaf: "#f6fff9"
  urgent-amber: "#ffc27a"
  plain-ink: "#3d4a46"
  plain-muted: "#5e6b67"
  plain-chip: "#e3e9e6"
typography:
  display:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(50px, 6.6vw, 98px)"
    fontWeight: 780
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(32px, 4vw, 52px)"
    fontWeight: 760
    lineHeight: 1
    letterSpacing: "-0.035em"
  widget-value:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "clamp(30px, 3.4vw, 46px)"
    fontWeight: 760
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  title:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Segoe UI Variable Text, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.06em"
  button:
    fontFamily: "Segoe UI Variable Display, Segoe UI, system-ui, -apple-system, Helvetica Neue, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
rounded:
  kbd: "6px"
  input: "10px"
  toast: "14px"
  app: "22px"
  panel: "24px"
  widget: "30px"
  dock: "32px"
  pill: "99px"
spacing:
  gap: "20px"
  gap-tablet: "14px"
  gap-phone: "12px"
  cell: "112px"
  cell-tablet: "96px"
  cell-phone: "84px"
  widget-pad: "20px 22px"
  page-inline: "clamp(20px, 4vw, 56px)"
components:
  widget:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.widget}"
    padding: "20px 22px"
  widget-mint:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.forest}"
    rounded: "{rounded.widget}"
    padding: "20px 22px"
  widget-deep:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.widget}"
    padding: "20px 22px"
  widget-plain-face:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.plain-ink}"
    rounded: "{rounded.widget}"
  app-install:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.forest}"
    typography: "{typography.button}"
    rounded: "{rounded.app}"
    padding: "0 22px"
    height: "56px"
  app-install-hover:
    backgroundColor: "{colors.dew}"
    textColor: "{colors.forest}"
  app-alt:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.dew}"
    typography: "{typography.button}"
    rounded: "{rounded.app}"
    padding: "0 22px"
    height: "56px"
  app-alt-hover:
    backgroundColor: "{colors.fern}"
    textColor: "{colors.leaf}"
  tag:
    backgroundColor: "{colors.mint}"
    textColor: "{colors.forest}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  toast:
    backgroundColor: "{colors.wallpaper-deep}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.toast}"
    padding: "9px 14px 9px 10px"
  faq-item:
    backgroundColor: "{colors.pine}"
    rounded: "{rounded.panel}"
    padding: "18px 22px"
  widget-input:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.input}"
    padding: "6px 8px"
    width: "64px"
---

# Design System: Eduarte Tools

## Overview

**Creative North Star: "Het Startscherm"**

The site is the visitor's own phone home screen, already run by Eduarte Tools. Every feature is a widget of their school day snapped to a springboard grid; navigation is a status bar; sections are home-screen pages marked by page dots; installing is tapping an app in a frosted dock that never leaves the bottom of the screen. The category default of a split hero over a row of feature cards is refused outright.

The world is one strict ramp of greens, from near-black abyss through forest and pine to mint and an almost-white leaf, on a dark wallpaper fixed behind everything. A single warm amber exists only to say "urgent". Widgets are rounded, softly lifted, and quiet: a small label, one big tabular number or word, and a detail line. Motion is phone motion: widgets settle onto the grid once on arrival, a Teams toast drops in and leaves, widgets flip to show plain Eduarte and can be dragged into a new order.

This system replaces the earlier blue and purple SaaS look of the site entirely; none of it carries over.

**Key Characteristics:**
- One green ramp, dark wallpaper, `color-scheme: dark`.
- Springboard grid: 6 columns on desktop, a real 4-column home screen on tablet and phone.
- Widget anatomy: label, big tabular value, detail line.
- Status bar on top, page dots and a fixed install dock at the bottom.
- Soft, green-tinted lifts; no hard edges, no outlines on surfaces.

## Colors

A single tonal ramp of Eduarte Tools greens (`--g0` to `--g10` in source) plus one warm signal.

### Primary
- **Mint** (#c4f1d3, `--g8`): the accent and the brightest action. The primary install button, the mint widget variant, tags, focus rings, selection, the active page dot, highlighted headline words.
- **Forest** (#0e3c33, `--g2`): ink on mint surfaces, the deep widget variant, the wallpaper's top field, the `theme-color`.

### Secondary
- **Urgent Amber** (#ffc27a, `--hot`): urgency only. In the build it marks exactly one thing: a deadline that is due tomorrow.

### Neutral
- **Abyss** (#04170f, `--g0`): shadow tint only, never a fill.
- **Wallpaper Deep** (#082a23, `--g1`): page background, the wallpaper's lower field, the status bar's frosted fill, the toast.
- **Pine** (#13493d, `--g3`): the default widget, FAQ items, the secondary dock button.
- **Fern** (#1a5a4b, `--g4`): label and detail ink on mint widgets; secondary button hover.
- **Moss** (#2b7560, `--g5`): scrollbar thumb and one theme swatch.
- **Lichen** (#8fd0b4, `--g7`): muted text on dark: widget labels, detail lines, section intros, footer.
- **Dew** (#e3f8ea, `--g9`): secondary bright text: the clock, lede paragraph, chips, primary-button hover.
- **Leaf** (#f6fff9, `--g10`): body text on dark.
- **Plain Ink / Plain Muted / Plain Chip** (#3d4a46, #5e6b67, #e3e9e6): the "Zonder" face of a flipped widget only.

`--g6` (#4f9a80) is defined in the ramp but unused by the build.

### Named Rules

**The One Ramp Rule.** Every tone on the page comes from the green ramp. Translucency is made with `color-mix()` of a ramp step against transparent (mint at 10 to 18 percent for hairlines and soft chips, wallpaper deep at 55 to 78 percent for frosted bars), never with a new color.

**The One Signal Rule.** Urgent Amber is reserved for urgency. If nothing on the surface is urgent, amber does not appear.

**The Plain Face Rule.** The greys exist only to depict plain Eduarte on the back of a flipped widget. They mark the "before" and never appear anywhere else.

## Typography

**Display Font:** Segoe UI Variable Display, falling back through Segoe UI and system-ui to the platform sans. **Body and Label Font:** Segoe UI Variable Text with the same fallbacks. The page loads no external fonts by constraint, so it speaks in the device's own interface voice, as a home screen does. Character comes from weight and tight tracking at large sizes, not from the family.

### Hierarchy
- **Display** (780, clamp(50px, 6.6vw, 98px), 0.95, -0.045em, balanced wrap): the one headline in the title widget. Emphasised words switch to mint, not italic. Phone: clamp(42px, 12vw, 58px).
- **Headline** (760, clamp(32px, 4vw, 52px), 1, -0.035em): section heads, paired with a lichen intro paragraph capped at 46ch.
- **Widget Value** (760, clamp(30px, 3.4vw, 46px), 1, -0.04em, tabular figures): the big number or word in a widget. The next-lesson time grows to clamp(54px, 6vw, 84px); feature widgets shrink to clamp(26px, 2.6vw, 36px). Step numerals use 64px.
- **Title** (700, 20px, 1.2, -0.01em): step and privacy widget headings. FAQ questions use 650, 17px, 1.35.
- **Body** (400, 17px, 1.5; 16px on phone): running text. Detail lines in widgets run 14.5 to 15.5px in lichen.
- **Label** (700, 12px, 1.2, 0.06em, uppercase): the widget label at the top of a widget. Lives inside widgets only.

**The Tabular Rule.** Every number that could change (clock, times, grade, user count, calculator output, dates in rows) uses tabular figures.

## Layout

The page is a stack of home-screen pages, each `max-width: 1320px`, padded `clamp(20px, 4vw, 56px)` inline. Inside, the springboard grid uses fixed-height cells (112px, `--cell`) with `grid-auto-flow: dense` and 20px gaps. Widgets size by span: 1x1, 2x1, 2x2, 3x1, 3x2; the hero places them explicitly (title 3x3 top-left, next lesson 2x2, grade and train 1x1, deadlines 3x2, users 2x1, unofficial note 1x1).

The first page fills the viewport below the status bar and reserves bottom room for the dock (150px). Section heads sit 56px above their grid with the intro paragraph aligned to the baseline on the right.

Breakpoints: at 1020px the grid becomes a real 4-column home screen (cell 96px, gap 14px, widget radius 26px) and the hero falls back to reading order; at 640px cells become 84px, gap 12px, radius 24px, widgets pad 16px, the clock and page dots hide, the status-bar links become a scrollable pill row, and the dock stretches edge to edge.

## Elevation & Depth

Depth is soft lift over a dark wallpaper, always tinted with abyss and always with a negative spread so the shadow pools below the object rather than haloing it. Surfaces also carry a 1px top highlight of mint at 10 percent, like light catching a widget's edge. Bars that float (status bar, page dots, dock) are frosted with `backdrop-filter` blur over a translucent ramp fill.

**Shadow Vocabulary**
- **Widget rest** (`0 1px 0 color-mix(in srgb, var(--g8) 10%, transparent) inset, 0 12px 28px -14px var(--g0)`): every widget.
- **Toast** (`0 10px 24px -6px var(--g0)`): the notification landing on the deadlines widget.
- **Dragging** (`0 28px 50px -18px var(--g0)`, plus scale 1.03): a widget being moved.
- **Dock** (`0 18px 40px -16px var(--g0), 0 0 0 1px color-mix(in srgb, var(--g8) 14%, transparent) inset`): the fixed install dock.

**The Soft Lift Rule.** Shadows are diffuse, abyss-tinted and negatively spread. No hard offset shadows, no neutral black, no glows.

## Shapes

Everything is rounded like iOS-style home-screen objects, and radius scales with object size: widgets 30px (26px tablet, 24px phone), the dock 32px, install buttons 22px, FAQ items 24px, the toast 14px, the dock icon 16px, the brand icon 9px, inputs 10px, keycaps 6px. Small controls (chips, tags, flip toggles, page dots, phone nav links) are full pills (99px). Surfaces carry no borders; separation inside a widget uses 1px hairlines of mint at 12 percent, as do the footer's top rule and list rows.

## Components

### Widget
*The unit of the world: one fact of the school day.* Pine fill, radius 30px, padding 20px 22px, column layout with the value pushed to the bottom (`margin-top: auto`). Anatomy: label (uppercase, lichen), value (big, tabular), detail (lichen, 15px). Variants: **mint** (mint fill, forest ink, fern labels and detail) for the one widget per page that should lead, and **deep** (forest fill) for quieter ones. Example data carries a small "voorbeeld" marker in the top right (600 11px, lichen).

### Flip Widget (signature)
*Before and after in the same slot.* A feature widget with two faces and a pill toggle top right labelled "Zonder" (mint at 14 percent fill, dew text; hover inverts to mint fill, forest text). Flipped, the widget shows plain Eduarte on a leaf face with grey ink. Feature widgets are also draggable: grab cursor, the dragged widget lifts (dragging shadow, scale 1.03), its origin shows as a 35 percent ghost, and siblings slide on `translate .35s` with the house ease.

### Install Dock
*The phone's dock, and the only place install lives.* Fixed bottom centre, frosted forest at 72 percent with blur 18px, radius 32px, padding 10px. Holds the app icon (52px, hidden on phone) and two app buttons, 56px tall, radius 22px, padding 0 22px: **primary** mint on forest ink (hover dew), **secondary** pine with dew text (hover fern with leaf text). Press scales to 0.96. A small sub-line under the primary label sits at 11px, 75 percent opacity, hidden on phone. On phone the dock spans the width and the primary button flexes to fill.

### Status Bar
*Navigation as a phone status bar.* Sticky, three columns: brand left (700 16px display, 28px icon), live clock centre (dew, tabular), links right (lichen, hover leaf). Frosted wallpaper-deep at 78 percent with blur 14px. On phone the clock hides and links become 32px-tall pills in a horizontal scroll row.

### Page Dots
Fixed above the dock: 8px mint-at-40-percent dots in a frosted pill; the current page stretches to a 22px mint capsule. Hidden on phone.

### Toast
*A notification landing on a widget.* Wallpaper-deep fill, leaf text 600 13px, radius 14px, a 20px mint check disc on the left. Arrives after 1.1s, holds, and leaves over 4.6s.

### Chips and Tags
Chips: pills of mint at 12 percent with dew text (600 13px, padding 7px 12px), for plain facts under the headline. Tags: solid mint pills with forest text (700 11px, padding 3px 9px), for a source marker in a list row (Teams).

### Deadline Rows
Three-column rows (name, tag, date) with mint hairlines between them; dates right-aligned, tabular, lichen. A due-soon date turns amber. A newly arrived row glows mint and fades once.

### Inputs
Inline in a widget: 64px wide, forest fill, no border, radius 10px, leaf text 700 18px display, tabular. Result shown as a 760 34px output beside it.

### FAQ Items
`details` panels in a two-column grid (one column below 1020px): pine fill, radius 24px, padding 18px 22px. Question 650 17px display; a 26px plus disc (mint at 14 percent, mint stroke) rotates 45 degrees when open. Answers in lichen, 15.5px.

### Focus
All focus is a 3px mint outline at 3px offset with a 12px radius.

## Do's and Don'ts

### Do:
- **Do** take every color from the green ramp, using `color-mix()` against transparent for translucency.
- **Do** build content as widgets on the springboard grid with the label, value, detail anatomy.
- **Do** keep install in the fixed dock: mint primary (Chrome/Edge), pine secondary (Firefox).
- **Do** use tabular figures for every changing number.
- **Do** scale radius with object size (30px widgets, 22px buttons, pills for small controls).
- **Do** tint shadows with abyss (#04170f) and give them negative spread.
- **Do** honour `prefers-reduced-motion`: all animation and transition off, the toast shown statically.

### Don't:
- **Don't** use Urgent Amber (#ffc27a) for anything but urgency.
- **Don't** use the plain greys outside the "Zonder" face of a flip widget.
- **Don't** bring back the old blue and purple palette or a split hero over a row of feature cards.
- **Don't** put widget labels above section headings; the uppercase label belongs inside a widget only.
- **Don't** add borders around widgets or hard offset shadows.
- **Don't** load external fonts or trackers.
