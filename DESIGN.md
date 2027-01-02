---
version: alpha
name: MockForge Editorial Workbench
description: Light-first monochromatic technical interview and coding arena design system built around Plus Jakarta Sans, hairline architectural rules, and a single burnt amber accent.
---

# MockForge Design System

MockForge uses a calm, high-contrast light-first editorial workbench aesthetic. Structure comes from typography, generous whitespace, and crisp `1px` hairline dividers rather than nested bordered cards, gradients, or decorative badges.

## Colors

Warm architectural paper ground (`#FAFAF9`) paired with deep ink (`#18181B`) for maximum legibility without pure `#000000` on `#FFFFFF`. A single deliberate burnt amber accent (`#B45309`) highlights active competitive states and warnings. Semantic green and red are strictly reserved for test pass/fail and score thresholds.

```yaml
colors:
  primary: "#18181B"
  onPrimary: "#FAFAF9"
  secondary: "#52525B"
  accent: "#B45309"
  background: "#FAFAF9"
  surface: "#FFFFFF"
  surfaceSubtle: "#F4F4F5"
  border: "#E4E4E7"
  borderStrong: "#D4D4D8"
  text: "#18181B"
  textSecondary: "#52525B"
  textMuted: "#63636E"
  success: "#15803D"
  warning: "#B45309"
  error: "#B91C1C"
```

## Typography

Two font families total: `Plus Jakarta Sans` across all display headings and interface text, and `JetBrains Mono` strictly inside the code compiler sandbox and terminal output. All numeric metrics, scores, and timers use `font-variant-numeric: tabular-nums`. Body text locks to a disciplined 3-size hierarchy (`20px` section heading, `16px` body, `14px` UI control/label), with form inputs at `16px` minimum to prevent mobile auto-zoom.

```yaml
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 56px
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: -0.035em
  h2:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: -0.02em
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  ui:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.45
  code:
    fontFamily: JetBrains Mono
    fontSize: 13.5px
    fontWeight: 400
    lineHeight: 1.6
```

## Spacing & Radii

Consistent `4px` base scale with matched nested corner radii (`12px` outer container with `4px` inset -> `8px` inner control).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  xxl: 64px

rounded:
  sm: 8px
  md: 10px
  lg: 12px
  pill: 999px
```

## Motion

Brisk, explicit property transitions only (`140ms-200ms`, ease-out). Never `transition: all`, never `hover:scale-105` on static cards, and always honor `prefers-reduced-motion: reduce`.

```yaml
motion:
  fast:
    duration: 150ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  base:
    duration: 200ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Anti-Slop Prohibitions

- Zero gradients, zero background grid patterns, zero glowing shadows, zero unmotivated `backdrop-filter: blur`.
- Zero pre-heading `ALL CAPS` eyebrow kickers or decorative non-interactive chips/badges.
- Zero nested card-in-card soup: prefer ruled sections (`1px solid var(--border)`) and whitespace.
- At most one primary CTA per marketing section; use segmented controls or selects for mode choices.
- Minimum `44x44px` tap targets on interactive icon/mobile controls and `100dvh` for full-height views.
