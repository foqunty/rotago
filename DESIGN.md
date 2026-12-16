---
name: RotaGo
description: Day-by-day trip and local plans for Türkiye's 81 provinces, paid once.
colors:
  pine: "#1f3d2b"
  pine-hover: "#2c5440"
  moss: "#4a6b33"
  paper: "#ffffff"
  sun: "#e8b33a"
  sun-hover: "#d9a21f"
  signal: "#a1381c"
  tint: "#f1f2f0"
  ink: "#16231a"
  muted: "#4e5c50"
  line: "#e3e5e2"
  field: "#7d8a7f"
  ok-bg: "#ddf0e6"
  ok-ink: "#14532d"
  est-bg: "#fdecdc"
  est-ink: "#8a3b12"
  unk-bg: "#eceeeb"
typography:
  display:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.33
  title:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.01em"
rounded:
  tag: "4px"
  control: "10px"
  card: "14px"
  panel: "16px"
  pill: "999px"
spacing:
  control-height: "48px"
  chip-height: "44px"
  control-x: "1.25rem"
  chip-x: "1rem"
components:
  button-primary:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 1.25rem"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.pine-hover}"
  button-ghost:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.pine}"
    rounded: "{rounded.control}"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.tint}"
  button-accent-on-pine:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.pine}"
    rounded: "{rounded.control}"
    height: "48px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper}"
  tag-verified:
    backgroundColor: "{colors.ok-bg}"
    textColor: "{colors.ok-ink}"
    rounded: "{rounded.tag}"
    typography: "{typography.label}"
  tag-estimate:
    backgroundColor: "{colors.est-bg}"
    textColor: "{colors.est-ink}"
    rounded: "{rounded.tag}"
    typography: "{typography.label}"
  tag-unknown:
    backgroundColor: "{colors.unk-bg}"
    textColor: "{colors.muted}"
    rounded: "{rounded.tag}"
    typography: "{typography.label}"
  ticket-card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
  departure-board:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.panel}"
---

# Design System: RotaGo

## Overview

**Creative North Star: "The Ferry Pier"**

RotaGo feels like waiting at a well-run iskele: a clear board tells you what leaves when, your ticket says exactly what you paid for, and nothing shouts. The page is white paper, one deep pine green does the talking, and sunflower yellow appears only where the departure board lights up. Calm and trustworthy beats exciting: people use this in the street, on a phone, deciding where to go next.

The two signature objects come straight from the pier. Each stop is a **ticket**: a stub with the time, a dashed perforation, and the body with the place, its hours and price. The day's summary is a **departure board**: pine panel, sunflower times in condensed numerals. Everything else stays quiet so these carry the identity.

Rejected: glassmorphism and blur, purple or gradient accents, colored icon tiles on every row, decorative motion. The map is greyed out so the route and stops carry the color.

**Key Characteristics:**
- White page, pine as the single accent; sunflower only on pine.
- Condensed display type for headings and times; friendly sans for reading.
- Ticket cards for stops, a departure board for the day.
- Honesty markers: green "verified", amber "estimate", grey "unknown" tags.
- Large touch targets (48px buttons, 44px chips) for one-thumb use.

## Colors

A quiet forest palette: near-black green ink on white, one pine accent, and a warm sunflower kept for the board.

### Primary
- **Pine** (#1f3d2b): primary buttons, selected chips, focus rings, the departure board and dark sections. The one accent color.
- **Pine Hover** (#2c5440): hover state of pine surfaces.
- **Moss** (#4a6b33): hover edge on unselected chips; secondary green detail.

### Secondary
- **Sunflower** (#e8b33a): times on the departure board and the accent button on pine; focus rings on pine. Never on white.
- **Sunflower Hover** (#d9a21f): hover of the sunflower button.

### Tertiary
- **Signal** (#a1381c): errors and warnings in text.

### Neutral
- **Paper** (#ffffff): page background and text on pine.
- **Ink** (#16231a): body text.
- **Muted** (#4e5c50): secondary text and notes.
- **Tint** (#f1f2f0): ghost button hover, active bar items, quiet fills.
- **Line** (#e3e5e2): hairline borders, ticket edges and perforations.
- **Field** (#7d8a7f): form field borders (3.6:1 on white).

### Named Rules
**The One Accent Rule.** Pine is the only accent on white. A second color on a white surface must mean something (a status tag or an error), never decoration.

**The Sunflower Stays on the Board Rule.** Sunflower appears only on pine: board times, the accent button and focus rings there.

**The Honest Tag Rule.** Verification status always uses the three tags: green for official or verified, amber for estimates, grey for unknown. Do not reuse these colors for anything else.

## Typography

**Display Font:** Barlow Condensed (600, 700), fallback system-ui. Tall, narrow and confident, like station signage; used for headings and board times.
**Body Font:** Figtree, fallback system-ui. Round and friendly, easy to read at 16px on a phone.

### Hierarchy
- **Display** (700, 2.25–3rem, 1.0–1.1, slight negative tracking): page titles such as "Kayseri rotan" and the home hero.
- **Headline** (700, 1.5rem): section titles.
- **Title** (700, 1.25rem): card and day titles, "1. gün".
- **Body** (400, 16px, 1.55): all reading text. Lines stay under about 70 characters (max-w-2xl/3xl).
- **Label** (700, 0.75rem, 0.01em): status tags. Use tabular numerals (`.tnum`) for times and prices.

Headings use `text-wrap: balance`. No all-caps labels.

## Layout

Phone first. Content sits in a centered column: wide pages up to 72rem (max-w-6xl), reading pages 36–48rem (max-w-xl to max-w-3xl), with 1.25rem side padding. A 64px header on top; on phones a bottom menu (Keşfet, Bugün, Planla, Rotalarım, Kaydedilenler) and sticky action bars, so anchor scrolls stop 170px above the bottom. Spacing follows Tailwind's 4px rhythm; sections are separated by generous vertical space rather than boxes. Chip rows scroll horizontally on small screens instead of wrapping into many lines.

## Elevation & Depth

Mostly flat: layers separate by hairline borders (Line) and tone (Tint), not by shadows. Soft, low shadows are allowed for things that float above content: cards lifted over the map, bars, and map labels.

**Shadow Vocabulary:**
- `0 1px 3px rgb(0 0 0 / .06)`: header and bottom menu bars.
- `0 10px 40px rgba(22,35,26,.14)`: a panel floating over the map (home hero card).
- `0 4px 14px rgba(22,35,26,.22)`: map labels (city chips).
- `0 2px 6px rgba(22,35,26,.35)`: numbered map markers.

**The Lift Only What Floats Rule.** A shadow means "this sits above something". Cards in normal flow get a hairline border, never a shadow. No blur or frosted glass.

## Shapes

Gently rounded throughout: 10px for buttons and chips, 14px for ticket cards, 16px for panels and the board, 4px for tags, full pills for map labels and markers. Ticket cards have half-circle notches top and bottom at the perforation line, and a 2px dashed perforation between stub and body.

## Components

### Buttons
Solid, tall and unmistakable. 48px high, 10px radius, Figtree 700 at 1rem, 1.25rem side padding; press nudges down 1px.
- **Primary:** pine fill, white text; hover pine-hover.
- **Ghost:** 2px pine border, pine text; hover tint fill.
- **Accent on pine:** sunflower fill, pine text; hover sunflower-hover. On white, "accent" falls back to primary.
- **Disabled:** 50% opacity, not-allowed cursor.
- **Focus:** 3px pine outline, 2px offset (sunflower on pine).

### Chips
Toggle choices (who, budget, categories). 44px high, 10px radius, white with a 2px Line border, Figtree 600. Hover turns the border moss; selected (`aria-pressed`) turns fully pine with white text.

### Tags
Small status labels, 4px radius, 0.75rem bold: verified green, estimate amber, unknown grey. "Resmî saat" uses the verified tag. Attributes and open/closed ("Şu an açık", "Öğrenci fiyatı") use the neutral **info tag** (white, 1px Line ring, ink text), never a status color.

### Ticket card (signature)
White card, 1px Line border, 14px radius. Left stub holds the time; a dashed perforation and notches separate it from the body (place, hours, price, tags, directions link).

### Departure board (signature)
Pine panel, 16px radius, white text; times in Barlow Condensed 700, sunflower, tabular numerals.

### Inputs
White fields with a Field-colored border, 16px text (prevents phone zoom), visible labels (screen-reader labels at minimum).

### Navigation
White header bar with hairline edge; on phones a white bottom menu with icon and label, the active item on a tint fill.

### Map
Leaflet with greyscale, slightly faded tiles; numbered round markers in the day's color with a white ring; white pill labels for cities.

## Do's and Don'ts

### Do:
- **Do** use pine (#1f3d2b) as the only accent on white surfaces.
- **Do** keep sunflower (#e8b33a) on pine surfaces only.
- **Do** mark every hour and price with the verified, estimate or unknown tag.
- **Do** keep buttons at 48px and chips at 44px high.
- **Do** use Barlow Condensed for headings and times, Figtree for everything you read.
- **Do** keep cards in flow flat with a 1px Line border; use the soft shadows only for floating layers.
- **Do** respect `prefers-reduced-motion` (all animation and transitions off).

### Don't:
- **Don't** add gradients, glass blur, or a second decorative accent color.
- **Don't** put shadows on cards in normal flow.
- **Don't** use all-caps labels or tracking-heavy eyebrows above headings.
- **Don't** color the base map; the route and stops carry the color.
- **Don't** use the status tag colors for decoration.
