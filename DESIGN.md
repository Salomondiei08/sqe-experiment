---
name: SQE project page
colors:
  bg: "#F4F6F7"
  surface: "#FFFFFF"
  ink: "#1D2430"
  muted: "#55606E"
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
    fontFamily: Schibsted Grotesk
    fontWeight: 700
  h1:
    fontFamily: Schibsted Grotesk
    fontSize: 3.75rem
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: -0.025em
  h2:
    fontFamily: Schibsted Grotesk
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.15
  h3:
    fontFamily: Schibsted Grotesk
    fontSize: 1.3rem
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: Source Serif 4
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.7
  caption:
    fontFamily: Source Serif 4
    fontSize: 0.875rem
    lineHeight: 1.55
rounded:
  sm: 4px
  md: 8px
spacing:
  gutter: 16px
  section: 72px
  max-width: 1040px
  reading-width: 720px
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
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

Project page and talk slides for the SQE paper, *When Does Query Expansion Help Agent Memory?* The visual idea comes from the paper's own mechanism. A gate at τ = 0.65 splits queries into expanded ones (teal) and ones kept as dense retrieval (grey). The hero is that split on seed 42, drawn from the released threshold sweep. It is the one bold element on the page, and everything else stays quiet.

## Colors

Teal means SQE and expanded queries. Amber means the gate: the τ line, the random-gate control and the "gate" findings. Brick marks losses only. Grey (`kept`) marks baselines and queries left alone. Use `amber-ink` whenever amber is text on the light background, because plain amber fails AA there. Dark mode uses its own tuned values and is not an inversion.

## Typography

Schibsted Grotesk for headings, labels, buttons, tables and chart text. Source Serif 4 for reading text, so the abstract and findings read like the paper. No all-caps labels and no eyebrow text above headings.

## Layout

Left-aligned, max width 1040px, reading width 720px. Sections open with a 2px ink rule above the heading. Findings are columns with a coloured top rule, not boxed cards. Numbered markers appear only for the four method steps, because they are a real sequence.

## Elevation & Depth

Flat. No shadows. Depth comes from surface vs background and 1px rules.

## Shapes

8px radius on panels, figures and buttons. 4px on inputs and small controls. Bars in charts are nearly square (2px).

## Components

Primary button: teal fill, white text (near-black text in dark mode). Secondary: surface fill, rule border, teal on hover. Theme toggle: 44px square button in the header that remembers the choice. Gate chart: inline SVG whose text sizes are raised on phones.

## Do's and Don'ts

Do keep every number traceable to a released file. Do keep tap targets at least 44px. Do keep the page and the slides on these tokens. Don't add a second accent colour. Don't use middle-dot meta strings, arrows in link text or all-caps labels. Don't put tinted cards around every block.
