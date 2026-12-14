# עשר תודות · Design System

**Brand:** עשר תודות — „עוצרים. מתבוננים. מודים.”
Calm, editorial, Jewish-minimal. One signature motif: an orb of light ringed by ten points.

## Tokens (`src/index.css` → `@theme`)
| Token | Value | Use |
|---|---|---|
| ivory | #F8F6F0 | App background |
| cream | #EFE9DD | Raised surfaces, secondary buttons |
| sage | #A5AD98 | Decorative only (contrast < 3:1) |
| olive | #454D3B | Primary actions (8.2:1 on ivory) |
| gold | #B49A65 | Lines, progress, marks (decorative) |
| gold-ink | #7D6738 | Gold-toned small text (AA 5:1) |
| charcoal | #292B27 | Primary text (13:1) |
| muted | #5F6158 | Secondary text (AA 5.8:1) |
| line | #E4DDCF | Hairlines |

**Type:** Heebo 300/400/500 for UI; Frank Ruhl Libre for journal entries & prayers (voweled text).
Scale: display 36 · title 28 · heading 20 · body-lg 18 · body 16 · caption 14 · micro 13.

**Spacing:** 4px base. Gutter 24px · section 40px · element 16px.
**Radius:** sm 10 · md 16 (buttons) · lg 24 (groups, cards) · xl 32 (sheets).
**Motion:** `--ease-calm`; 320–520ms; all disabled under `prefers-reduced-motion`.

## Components (`src/components/ui.tsx`)
Wordmark · Ornament · LightRing (home progress) · StepLine (10-segment progress) · TenMarks · GoldCheck ·
TopBar · TabBar · Page · PageTitle · SectionLabel · Toggle · Segmented · AudioPlayer · LiveWaveform ·
Toast · Sheet (confirmations) · EmptyState · ErrorState · LoadingScreen · Skeleton.
Buttons: `btn-primary` · `btn-secondary` · `btn-outline` · `btn-text` · `icon-btn`.

## Principles
- No dashboards, no gamification: numbers are phrased as reflection ("ערבים של הודיה").
- Gender-neutral Hebrew throughout.
- Gold and sage never carry small text; olive carries action.
- Every screen has loading, empty and error states.
