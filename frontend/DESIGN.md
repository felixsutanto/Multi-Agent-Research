# Design system

The frontend's visual system. Tokens live in `src/styles/globals.css`; components use only the token names listed here. The rules come from [impeccable.style](https://impeccable.style/) and its list of patterns to avoid (impeccable.style/slop). Product context is in `PRODUCT.md`.

## Direction

The product is a research desk: you write a question, watch a run, and read a cited report. The look borrows from printed research material. Pages are paper with ink text, rules instead of boxes, a reading serif for the report, and monospace for machine output such as the run log. One blue marks everything you can act on. A highlighter yellow marks evidence and nothing else, so a citation is the one warm spot on the page.

## Color

Colors are in OKLCH. Neutrals lean slightly green-gray, so the page reads as paper rather than pure white or beige. Dark mode uses the same hues at its own lightness steps, not an inversion.

| Token | Role | Light | Dark |
|---|---|---|---|
| `paper` | Page background | `oklch(0.985 0.003 165)` | `oklch(0.18 0.01 225)` |
| `surface` | Raised panels, inputs, dialogs | `oklch(1 0 0)` | `oklch(0.215 0.012 225)` |
| `sunken` | Hover fills, meter tracks, code | `oklch(0.955 0.006 165)` | `oklch(0.155 0.01 225)` |
| `line` | Dividers between rows and sections | `oklch(0.9 0.007 165)` | `oklch(0.3 0.012 225)` |
| `line-strong` | Control borders, the pipeline track | `oklch(0.64 0.012 165)` | `oklch(0.52 0.014 225)` |
| `ink` | Body text and headings | `oklch(0.23 0.014 210)` | `oklch(0.93 0.006 200)` |
| `ink-muted` | Secondary text | `oklch(0.45 0.014 210)` | `oklch(0.76 0.01 210)` |
| `ink-faint` | Step numbers, timestamps, hostnames | `oklch(0.55 0.012 210)` | `oklch(0.66 0.012 210)` |
| `action` | Buttons, links, focus ring, the critic | `oklch(0.47 0.15 257)` | `oklch(0.75 0.11 255)` |
| `action-tint` | The review-loop note | `oklch(0.95 0.025 257)` | `oklch(0.28 0.05 257)` |
| `mark` / `mark-ink` | Citation marks, text selection | `oklch(0.93 0.11 100)` / `oklch(0.26 0.03 100)` | `oklch(0.42 0.07 95)` / `oklch(0.96 0.03 100)` |
| `success`, `warning`, `danger` | Status text and icons, each with a `-tint` background | see `globals.css` | see `globals.css` |

Contrast in light mode: ink on paper 16.1:1, ink-muted 7.1:1, ink-faint 4.6:1, action 6.7:1, button text 6.7:1, citation mark 12.7:1, status colors 5.4 to 5.8:1, control borders 3.2:1. Dark mode is at or above these. All text passes WCAG AA, and control borders pass the 3:1 rule.

Rules:

- Blue is for actions only. A heading or a decoration never uses it.
- Yellow is for evidence only.
- Status always comes with an icon and a word (`ApprovalStatus`), never color alone.
- Text on a colored background uses ink or the matching `-ink` token, never gray.
- No gradients, glows or purple.

## Type

Three variable fonts from Fontsource, each with one job: Instrument Sans for the interface and headings, Source Serif 4 for the report title and body, JetBrains Mono for machine output (run log, step numbers, scores, source hostnames, the language switch).

The scale has a ratio of about 1.2 on a 16px base.

| Token | Size / line height | Used for |
|---|---|---|
| `text-xs` | 13 / 20 | Hints, timestamps, run log details. Nothing is smaller. |
| `text-sm` | 14 / 22 | Secondary text, buttons, form labels |
| `text-base` | 16 / 24 | Interface body text |
| `text-lg` | 19 / 28 | Intro paragraphs, list titles |
| `text-xl` | 23 / 30 | Section headings in the report, page titles on the research page |
| `text-2xl` | 28 / 36 | Section headings on home, the report title on phones |
| `text-3xl` | 34 / 42 | Page titles, the report title, the overall score |
| `text-4xl` | 40 / 48 | The home headline only |
| `text-reading` | 18 / 29 | Report body in the serif |

Headings are weight 600 with slight negative tracking (at most -0.015em). Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty`, which prevents single-word last lines. Report text is held to 68 characters a line and interface paragraphs to about 60. Numbers that line up, such as scores and counts, use tabular figures. Italic display type and all-caps labels are not used.

## Space and layout

Spacing follows Tailwind's 4px steps, but the rhythm changes by level: 4 to 8px inside a group (a label and its field), 16 to 24px between groups, 48 to 80px between page sections. Sections are separated by a rule (`border-line`) rather than by putting each one in a card, and nothing is a card inside a card.

Content is at most 76rem wide with 20px side padding on phones and 32px from the `sm` breakpoint. The research page is a two-column workspace from `lg`: a 22rem column with the form and the run log, and the report beside it. On smaller screens the columns stack in that order.

## Shape

Corners are nearly square, like paper and index cards: `rounded-xs` 2px for marks and meter bars, `rounded-sm` 3px for small controls, `rounded-md` 4px for buttons and inputs, `rounded-lg` 6px for panels and dialogs. There are no pill shapes.

There are no shadows. Depth comes from the difference between `paper`, `surface` and `sunken`, and from `line` borders. Dialogs sit on a dimmed ink overlay with a `line-strong` border.

## Motion

Motion only shows a change of state. Color and background transitions take 150ms with `--ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`). Dialogs fade and scale from 95% over 200ms. There is no bounce or overshoot, no pulsing dot, no spinner standing in for progress, and no entry animation on content. Under `prefers-reduced-motion` every transition and animation is cut to 1ms.

## Components

| Component | Notes |
|---|---|
| `Button` (`ui/button`) | Variants: `default` (action fill), `outline` (surface with strong border), `ghost` (muted text, sunken on hover), `secondary`, `destructive`, `link`. Sizes: `sm` 32px, `default` 36px, `lg` 44px, `icon`, `icon-sm`. |
| `Textarea` (`ui/textarea`) | Surface fill, strong border, action border on focus, danger border when `aria-invalid`. Always has a visible label and a hint linked with `aria-describedby`. |
| `Dialog` (`ui/dialog`) | Left-aligned header, no shadow, used for the example questions. |
| `ApprovalStatus` (`shared/`) | Icon and word for the critic's verdict, in success or warning color. |
| `BrandMark` (`layout/`) | Five squares on a line with an arc from the fifth back to the fourth: the critic returning a draft. The critic's square is the only blue one. |
| `PageLayout` (`layout/`) | Navbar plus the shared content width and padding. |
| `LanguageToggle` (`layout/`) | Two visible options, EN and ID, with `aria-pressed`, instead of a menu behind an icon. |
| `AgentPipeline` (home) | The five agents on one track with the handoff each one produces, and the review loop as a note under the last two steps. |
| `AgentTimeline` (research) | The run log as a ruled list: agent, time, action and scalar details in monospace. |
| `QualityScores` and `ScoreMeter` (research) | The overall score and three labelled meters. The number is always printed beside the bar, and the bar has `role="meter"`. |
| `CitationList` (research) | Footnote-style list: number, title link, hostname. Inline citation marks are small yellow numbers that link to the source. |
| `SessionRow` (history) | One row per saved run, with the question as a link, a plain-text preview and the run's facts on one line. |

## States

| State | Treatment |
|---|---|
| Empty research page | A dashed outline with a heading and one sentence. |
| Running | Static panel, elapsed clock, agent order, `aria-live="polite"`. The submit button reads "Running" and is disabled. |
| Connection error | `role="alert"` box in `danger-tint` with an icon, the error message in monospace and a hint about `VITE_API_URL`. |
| Not scored | One sentence in place of the meters, saying how to get scores. |
| Not approved | Warning icon and "Not approved by the critic" in the report header and the history row. |
| History loading | Three placeholder rows in `sunken`, with no animation. |
| History empty | Heading, one sentence and a button to start research. |
| Focus | A 2px outline in `action`, offset 2px, on every focusable element. |

## Accessibility checks in this design

Every page has one `h1` and no skipped heading levels. The `lang` attribute on `<html>` follows the chosen language. Icons that carry meaning have text beside them; icon-only buttons have screen-reader labels. Step numbers in the run log are read out even though only the position shows them visually.
