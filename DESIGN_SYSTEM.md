# Design System — Valentine Photo Vault PWA

## 1. Aesthetic Direction
Editorial, intimate, and tactile—combining soft archival paper/slate surfaces with warm rose/crimson accents. Designed desktop-first for a laptop browser window (or installed desktop PWA), staying usable when the window is narrow.

## 2. Theme & Color Tokens (Tailwind `dark:` Class Strategy)
Persist user choice in `localStorage` (`theme`: `'light' | 'dark'`), initialize from `prefers-color-scheme` on first visit, and update `<meta name="theme-color">` on every toggle.

| Token Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| Canvas BG | `#FAF7F5` | `#0F0E11` | App background |
| Surface / Card | `#FFFFFF` | `#18161C` | Timeline cards, modals |
| Elevated Surface | `#F3ECE8` | `#23202A` | Pills, date inputs, note boxes |
| Primary Text | `#1C1917` | `#F5F2F7` | Headings, primary notes |
| Secondary Text | `#57534E` | `#A8A2B3` | Timestamps, EXIF hints |
| Accent | `#BE123C` | `#FB7185` | Primary CTAs, focus rings |
| Destructive | `#B91C1C` | `#F87171` | Hard-delete confirmation |
| Border | `#E7E0DC` | `#2D2936` | Card outlines, dividers |

## 3. Typography
- **Display / Opener:** Serif (`Fraunces`, `Georgia` fallback stack) for *"Happy Valentine’s Day"* and section titles.
- **UI & Notes:** Clean sans-serif (`Inter`, `-apple-system`, system-ui) with `tabular-nums` for dates/counts.
- **Minimum Contrast:** Maintain WCAG AA contrast (`>= 4.5:1`) for body copy and notes in both themes.

## 4. Layout & Components
- **Login Screen / Phrase Gate:** Centered card on the canvas background with the serif title, one form, and inline error text.
- **Top Bar:** Sticky header with app title, Replay Valentine’s button, Dark/Light toggle, Upload CTA, and Sign Out action.
- **Timeline Stream:** Responsive photo grid grouped by `Month YYYY` sticky headers; cards show the capture date and optional location tag. More photos load as you scroll.
- **Upload Review:** Modal listing each picked file with a thumbnail, rotate-left/right controls, capture date (required input where EXIF is missing), optional location, and a per-file status (waiting, uploading, done, failed + Retry).
- **Photo Detail Modal:** Large signed image preview with rotate-left/right controls, editable metadata (date, location, orientation), notes thread with author and "edited by" lines, an inline editor for any note, a composer, and a **Hard Delete** button requiring explicit confirmation.
- **Valentine’s Opener Overlay:** Full-viewport animated card triggered once per session (`sessionStorage.valentine_intro_seen`), featuring *"Will you be my Valentine?"*, a primary **Yes / Enter Vault** CTA, a playful **No** button that dodges the cursor, and a skip control.
- **Motion:** CSS animations only. Respect `prefers-reduced-motion` (no dodging or entrance animation); keep card/opener transitions under `600ms` so navigation feels snappy.
- **Later:** "On This Day" pill and milestone rose badge.
