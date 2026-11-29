---
name: SQE project page
colors:
  bg: "#FFFFFF"
  surface: "#F5F6F7"
  ink: "#222831"
  muted: "#5A6470"
  teal: "#0E6E6B"
  amber: "#B7791F"
  amber-ink: "#8A5A12"
  brick: "#A23B2A"
  rule: "#D5DBE0"
  kept: "#9AA6B2"
  dark-bg: "#12171D"
  dark-surface: "#1A2129"
  dark-ink: "#E6EAEE"
  dark-muted: "#9BA6B2"
  dark-teal: "#3FB3AC"
  dark-amber: "#E0A548"
  dark-brick: "#E07A66"
  dark-rule: "#2A333D"
typography:
  heading:
    fontFamily: Noto Sans
    fontWeight: 600
  h1:
    fontFamily: Noto Sans
    fontSize: 3rem
    fontWeight: 600
    lineHeight: 1.15
  h2:
    fontFamily: Noto Sans
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.2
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
  md: 8px
spacing:
  gutter: 16px
  section: 72px
  max-width: 1000px
  reading-width: 760px
components:
  button-primary:
    backgroundColor: "#363636"
    textColor: "#FFFFFF"
    rounded: "999px"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: 44px
  section-heading:
    textColor: "{colors.ink}"
    typography: "{typography.h2}"
---

## Overview

Project page and talk slides for the SQE paper, *When Does Query Expansion Help Agent Memory?* The page follows the standard academic project-page layout: centered title, authors and affiliation, dark pill-shaped link buttons (Paper, Code, Dataset, Talk slides, BibTeX), a teaser figure, and a narrow centered abstract. Colour carries meaning only: teal is SQE and expanded queries, amber is the gate.

Rejected direction (2026-11-30): a left-aligned editorial layout with Schibsted Grotesk and Source Serif 4 and a hero histogram. The author found it ugly and unlike a paper site. The histogram now sits in the gate section as Figure 4.

## Colors

Teal means SQE and expanded queries. Amber means the gate: the τ line, the random-gate control and the gate findings. Brick marks losses only. Grey (`kept`) marks baselines and queries left alone. Use `amber-ink` when amber is text on white, because plain amber fails AA there. Dark mode has its own tuned values.

## Typography

Noto Sans for everything, as on most paper project pages. Title 600 weight, centered. Section headings centered. Abstract justified in a 760px column. No all-caps labels.

## Layout

Centered title block, max width 1000px, reading width 760px. Section headings are centered with no rules. Findings are columns with a coloured top rule. Numbered markers appear only for the four method steps, because they are a real sequence.

## Elevation & Depth

Flat. No shadows. Light grey surfaces for the TL;DR, panels and BibTeX.

## Shapes

Pill buttons (999px). 8px radius on panels and figures. 4px on inputs.

## Components

Link buttons: dark grey pills (#363636) with white text and an icon; light pills in dark mode. Theme toggle: 44px button in the header. BibTeX: light grey box with a Copy button. Gate chart: inline SVG, text enlarged on phones.

## Do's and Don'ts

Do keep every number traceable to a released file. Do keep tap targets at least 44px. Do keep the page and slides on these tokens. Don't go back to the left-aligned editorial layout. Don't use middle-dot meta strings, arrows in link text or all-caps labels.
