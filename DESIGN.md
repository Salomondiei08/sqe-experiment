---
name: SQE project page
colors:
  bg: "#F8FAFC"
  surface: "#FFFFFF"
  hero: "#EAF2F8"
  feature: "#EDF5F8"
  ink: "#222831"
  muted: "#5A6470"
  teal: "#0E6E6B"
  amber: "#B7791F"
  amber-ink: "#8A5A12"
  brick: "#A23B2A"
  rule: "#D5DBE0"
  kept: "#9AA6B2"
  dark-bg: "#14181D"
  dark-surface: "#1D232A"
  dark-hero: "#202E3A"
  dark-feature: "#1D2A33"
  dark-ink: "#E6EAEE"
  dark-muted: "#AEB9C4"
  dark-teal: "#3FB3AC"
  dark-amber: "#E0A548"
  dark-brick: "#E07A66"
  dark-rule: "#2A333D"
typography:
  heading:
    fontFamily: Noto Sans
    fontWeight: 700
  h1:
    fontFamily: Noto Sans
    fontSize: 3.75rem
    fontWeight: 700
    lineHeight: 1.05
  h2:
    fontFamily: Noto Sans
    fontSize: 2.5rem
    fontWeight: 700
    lineHeight: 1.15
  h3:
    fontFamily: Noto Sans
    fontSize: 1.15rem
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: Noto Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.65
  caption:
    fontFamily: Noto Sans
    fontSize: 0.875rem
    lineHeight: 1.55
rounded:
  sm: 4px
  md: 12px
  lg: 22px
spacing:
  gutter: 16px
  section: 72px
  max-width: 1120px
  reading-width: 760px
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "999px"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "999px"
    height: 44px
  section-heading:
    textColor: "{colors.ink}"
    typography: "{typography.h2}"
---

## Overview

SQE is a research page for *When Does Query Expansion Help Agent Memory?*
The centered front matter keeps the author, paper, code, data, and talk easy
to find. A pale blue panel carries the title and study summary. The seed 42
threshold replay introduces the central trade-off through archived measurements.

A left-aligned editorial direction with mixed display fonts was rejected on
November 30, 2026. The fixed-cutoff histogram now appears with the gate analysis.

## Colors

Teal identifies SQE and expansion. Amber marks the gate and selected cutoff.
Brick marks losses. Slate supports the baseline series and secondary text.
Light and dark themes use matching semantic roles. Use amber ink for text on
the light stage.

## Typography

Noto Sans throughout. The centered title scales from 2rem to 3.75rem.
Section headings scale up to 2.5rem. Body copy uses 1rem with 1.65 line height.
Result values use tabular numerals.

## Layout

The centered title block is followed by a two-column threshold replay with
controls and a chart. The abstract uses a 760px reading measure. Results,
gate evidence, method, limitations, and citations sit in a 1,120px content
column. The replay and chart layouts stack on mobile, where a menu exposes
all navigation destinations.

## Elevation & Depth

Tinted panels and one-pixel borders establish hierarchy. The paper action
uses the strongest contrast. Figures and results remain flat.

## Shapes

The front matter, replay, and results panels use 22px radii. Figures and
small metric panels use 12px radii. Paper and research links are pills.

## Components

The threshold slider snaps to observed cutoffs, updates the two readouts,
and highlights the corresponding point in the chart. The Results explorer
shares the selected metric and seed between the method bars and the per-seed
list. The mobile menu and theme toggle have 44px activation areas. The BibTeX
button reports copy status. Reduced-motion mode disables transitions.

## Do's and Don'ts

Keep every number traceable to the experiment exports. Label the scope of
each result, including seed-specific cost measurements and exploratory gates.
Reserve numbered markers for the retrieval method's ordered steps.
