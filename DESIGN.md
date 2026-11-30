---
name: Hamarino
description: "Le cahier corrigé: a ruled exercise book, corrected in ink."
colors:
  paper: "#fbfcff"
  sheet: "#ffffff"
  rule: "#c9cdf0"
  margin-rule: "#d4585c"
  ink: "#16215c"
  muted: "#48507f"
  line: "#a9aedb"
  field-line: "#737ac0"
  band: "#16215c"
  band-ink: "#ffffff"
  band-line: "#6c76b8"
  primary: "#16215c"
  primary-hover: "#2a3a94"
  primary-text: "#ffffff"
  red: "#b3121a"
  green: "#14663a"
  green-tint: "#e3f3e8"
  amber: "#855000"
  amber-tint: "#fff0cc"
  selection: "#ffe58a"
  paper-dark: "#0f1330"
  sheet-dark: "#171c42"
  rule-dark: "#2b336e"
  margin-rule-dark: "#b4525c"
  ink-dark: "#e9ebff"
  muted-dark: "#b3b9e6"
  line-dark: "#4a539a"
  field-line-dark: "#747dcc"
  band-dark: "#060922"
  band-ink-dark: "#e9ebff"
  band-line-dark: "#4a539a"
  primary-dark: "#c5ccff"
  primary-hover-dark: "#e1e4ff"
  primary-text-dark: "#0f1330"
  red-dark: "#ff8f8a"
  green-dark: "#7ddca3"
  green-tint-dark: "#12332a"
  amber-dark: "#ffcc66"
  amber-tint-dark: "#35290f"
  selection-dark: "#5c4b12"
typography:
  display:
    fontSize: "clamp(2.25rem, 10vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  headline:
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: "2.25rem"
    letterSpacing: "-0.02em"
  title:
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: "2rem"
  action:
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: "2rem"
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: "2rem"
    fontFeature: '"tnum"'
  secondary:
    fontSize: "0.9375rem"
    fontWeight: 400
  label:
    fontSize: "1.0625rem"
    fontWeight: 700
  button:
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  code:
    fontFamily: 'ui-monospace, "Cascadia Mono", Menlo, monospace'
    fontSize: "0.875rem"
    lineHeight: 1.6
rounded:
  base: "6px"
  inset: "5px"
  bar: "4px"
  mark: "50%"
spacing:
  half: "1rem"
  quarter: "0.5rem"
  u: "2rem"
  gutter: "3.25rem"
  gutter-wide: "5rem"
  page: "44rem"
components:
  header-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    padding: "0.625rem 1rem"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-text}"
    typography: "{typography.button}"
    rounded: "{rounded.base}"
    padding: "0.625rem 1.5rem"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-ghost:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.primary}"
    rounded: "{rounded.base}"
    padding: "0.5rem 1rem"
    height: "52px"
  tab:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inset}"
    padding: "0.5rem"
    height: "48px"
  tab-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-text}"
  text-input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "0.75rem 0.875rem"
    height: "128px"
  text-input-single:
    height: "52px"
  language-option:
    textColor: "{colors.band-ink}"
    size: "44px"
  language-option-selected:
    backgroundColor: "{colors.band-ink}"
    textColor: "{colors.band}"
  notice-caution:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "0.75rem 1rem"
  notice-confirm:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "0.75rem 1rem"
  finding-number:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red}"
    rounded: "{rounded.mark}"
    size: "1.625rem"
  code-box:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.base}"
    padding: "0.75rem 1rem"
---

# Design System: Hamarino

## Overview

**Creative North Star: "Le cahier corrigé"**

A school exercise book, corrected in ink. Cool white paper, blue-violet ruled lines, a thin red margin rule, navy writing, and a navy band at the top and bottom of the page. Verifying is correcting: the verdict is written large, underlined with a pen stroke, and each warning sign is numbered in red in the margin.

The system serves a person on a modest phone who has just received a suspicious message and wants to know what to do. It is a single narrow column, calm and direct. Alarm is carried by the facts and the verdict ink, not by decoration. It loads no web font and no raster image; the few marks are authored inline SVG or drawn in CSS. Light and dark themes follow the device setting.

Confirmed rejections: it must not look like a bank or a Mobile Money operator, feel like a game, load heavily, or be alarmist. The direction also refuses the blue shield with a score gauge and stacked cards.

**Key Characteristics:**
- One 44rem column with a red margin rule down its left side.
- Navy ink writes; red is reserved for danger, errors and warning numbers.
- Ruled lines sit in the margin only, over the full height of the page.
- Ruled space and hairlines separate content; list entries are not cards.
- Flat surfaces, no shadows, 6px corners.
- One drawn motion: the pen stroke under the verdict.

## Colors

Navy ink on cool ruled paper, with three correction inks that each carry a meaning. Every colour has a dark-theme counterpart (the `-dark` tokens), swapped under `prefers-color-scheme: dark` unless the header switch (moon or sun, next to Fr/En) stored a choice in `data-theme`; the role is the same in both.

### Primary
- **Navy Ink** (`ink`, `primary`, `band`): body text, primary buttons, the selected tab, links, focus rings, and the header and footer band. In dark mode the roles split: text turns pale lavender, primary actions turn periwinkle with dark lettering, and the band deepens below the paper.
- **Bright Navy** (`primary-hover`): hover fill of primary buttons.

### Secondary
- **Red Correction Ink** (`red`): the dangerous verdict, the numbered warning signs, form errors, and the text caret.
- **Margin Red** (`margin-rule`): the 2px margin rule of the page. A softer red than the ink, used for that line only.

### Tertiary
- **Green Ink** (`green`, `green-tint`): the safe verdict, active status, and confirmation boxes.
- **Amber Ink** (`amber`, `amber-tint`): the suspicious verdict and boxes that must be read before acting.

### Neutral
- **Cool Paper** (`paper`): page background and the fill of margin numbers.
- **Clean Sheet** (`sheet`): fields, ghost buttons, unselected tabs, drop zone, code boxes.
- **Faded Ink** (`muted`): lede, hints, counts, metadata, placeholders, list markers.
- **Ruled Blue-Violet** (`rule`): the ruled lines of the margin.
- **Divider Violet** (`line`): hairlines between entries, tab separators, ghost button and code box borders.
- **Field Violet** (`field-line`): borders of fields and the drop zone; stronger than `line` to keep at least 3:1 against the sheet.
- **Band Line** (`band-line`): borders and separators inside the header band.
- **Highlighter** (`selection`): text selection.

### Named Rules
**The Red Pen Rule.** Red marks something wrong or risky: danger, a warning sign, an error. It is never a button fill, a heading colour or an accent. The margin rule and the caret are the only other red.

**The Never Colour Alone Rule.** A verdict always shows its word, and the result screen adds a distinct drawn mark (check, triangle, cross, question mark). Status chips carry a text label.

**The Unknown Is Ink Rule.** A link that could not be checked is written in navy, neither green nor red, and shows no risk score.

## Typography

**Body Font:** the platform sans stack (`body.fontFamily`), no web font.
**Code Font:** the platform monospace stack, for API keys and examples only.

**Character:** one plain family set heavy for verdicts and headings and regular for reading. Figures are tabular. Hierarchy comes from size and weight.

### Hierarchy
- **Display** (800, clamp 2.25rem to 3.25rem, 1.12, -0.03em): the verdict word, the largest element of the result screen.
- **Headline** (700, 1.75rem / 2.25rem, -0.02em): the page title.
- **Title** (700, 1.3125rem / 2rem): section headings, with one ruled line of space above.
- **Action** (700, 1.1875rem / 2rem): the "what to do" summary directly after the verdict.
- **Body** (400, 1.0625rem / 2rem): running text, capped at 68ch.
- **Secondary** (400, 0.9375rem): hints, metadata, counts, privacy note, footer, technical details.
- **Label** (700, body size): field labels. Navigation links and tabs use 600.
- **Button** (700, 1.125rem, 1.3): ghost buttons drop to 1rem.

Headings balance their wrapping; paragraphs use pretty wrapping. Defanged links wrap anywhere.

### Named Rules
**The Heading Speaks Rule.** A heading stands on its own, with ruled space above it.

## Layout

A single column, 44rem at most, centred. Its left padding is the gutter (3.25rem on phones, 5rem from 40.0625rem up), and a 2px margin rule runs the full height of the column, 0.875rem left of the text edge. The margin is working space: the verdict mark and the finding numbers sit in it, so words start on the text column. From the wide breakpoint, header content and footer text align to that same text edge.

Vertical rhythm follows one ruled line, `u` (2rem): body line height, space above sections and around the privacy note, with halves and quarters between related items. Headline and a few component paddings fall off that grid.

Order on the result screen: verdict, risk sentence, what to do, payment warning when relevant, warning signs, notes, link path, safety line, next check.

**Responsive:** the breakpoint is 40rem. Below it, navigation collapses behind a "Menu" text button and stacks full width under a band line; tabs form a two by two grid so no label wraps. Above it, navigation is always visible and tabs sit in one row of four. Touch targets are at least 44px; tabs 48px, buttons and single-line fields 52px.

### Named Rules
**The Ruled Margin Rule.** Ruled lines, spaced by `u`, fill the margin left of the red rule over the full height of the page. They never enter the writing column. Marks and numbers sitting in the margin have an opaque paper background.

## Elevation & Depth

Flat. There are no shadows. Depth is conveyed by the paper and sheet tones, the solid navy band, 1px hairlines between entries, and 2px borders on fields and notices. States change fill, border colour or underline.

### Named Rules
**The Flat Page Rule.** Nothing floats. A surface that needs separating gets space, a hairline or a border.

## Shapes

Gently softened corners (6px) on buttons, fields, notices, chips, code boxes and previews; 5px on tabs nested inside their 6px frame; 4px on usage bars. The only circle is the 1.625rem margin number with its 2px red ring.

Line weights: 2px for fields, buttons, notices and the margin rule; 1px for dividers; a dashed 2px border marks the drop zone. Pen marks are authored SVG strokes with round caps: the hand-drawn circle and check of the brand mark, the verdict marks, and the slightly uneven underline. The disclosure chevron is drawn from two CSS borders.

## Components

Plain, large and familiar controls. Focus is a 3px primary outline offset 2px; inside the band it uses band ink, and inside clipped controls (tabs, language switch) it is drawn inward at -5px.

### Buttons
- **Shape:** softened (6px), 52px minimum height.
- **Primary:** navy fill and matching border, white bold label. Hover uses Bright Navy.
- **Ghost:** sheet fill, primary label, divider border that turns primary on hover. In the band it is transparent with a band-line border.
- **Disabled:** 65% opacity.

### Chips
- **Status and verdict chips:** bold text in the status ink with a 1px border of the same colour, no fill.

### Cards / Containers
- **Entries:** history, campaigns and keys are ruled rows (0.875rem vertical padding, 1px divider), not cards.
- **Notices:** a 2px border in amber or green over its tint, ink text, 6px corners, 0.75rem by 1rem padding. Reserved for what must be read: payment warning, report warning, new key, confirmation.
- **Disclosure:** technical details sit between two hairlines, a 48px summary row with a chevron that flips when open.

### Inputs / Fields
- **Style:** sheet fill, 2px field-violet border, 6px corners. Textarea at least 128px, resizable vertically.
- **Hover / Focus:** border turns primary; focus adds the outline.
- **Error:** a bold red sentence under the field, announced as an alert.
- **Drop zone:** dashed field-violet border on sheet; solid primary colour for the dashes on hover and drag.

### Navigation
Navy band with the drawn mark and the product name (800, 1.4375rem), the Fr/En switch pushed right, then the links (600, no underline until hover). The switch is two 44px buttons in one band-line frame; the selected one inverts to band-ink fill. The footer repeats the band with secondary-size text.

### Tabs
A divider-colour frame with 1px gaps, sheet tabs, the selected tab filled primary. Hover underlines.

### Verdict (signature)
The verdict word in display size, in its verdict ink, with its mark in the margin. A 3px pen stroke in the same colour, 0.875rem high, is sized to the widest line of the words and draws once from left to right (0.7s after 0.15s, `cubic-bezier(0.16, 1, 0.3, 1)`); with reduced motion it is simply there. The risk score follows as a bold sentence; its progress bar exists for screen readers only.

### Warning signs (signature)
An unmarked list whose items are numbered in the margin, left of the red rule: red figure in a red ring on paper. The explanations are plain, unruled text.

## Do's and Don'ts

### Do:
- **Do** put the next action right after the verdict, before the evidence.
- **Do** pair every status colour with a word, and the result verdict with its drawn mark.
- **Do** keep ruled lines inside the margin, spaced by `u` (The Ruled Margin Rule).
- **Do** place marks and numbers in the margin so words start on the text column.
- **Do** use `field-line` for field borders and keep at least 3:1 against the sheet.
- **Do** keep touch targets at 44px or more.
- **Do** define both light and dark values for any new colour.
- **Do** show URLs defanged, as text.

### Don't:
- **Don't** imitate a bank or a Mobile Money operator, add game-like rewards, or use an alarmist tone.
- **Don't** show a score gauge or a shield emblem; the score is read as a sentence.
- **Don't** wrap history, campaign or key entries in cards.
- **Don't** use red for anything that is not wrong or risky, apart from the margin rule and caret.
- **Don't** add raster decoration; keep the page light for slow connections.
- **Don't** add shadows.
- **Don't** add motion beyond what conveys state; the verdict stroke draws once.
