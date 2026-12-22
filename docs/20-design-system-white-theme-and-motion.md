# 20 · Design System: White Theme & Motion Engine

TACTICA's web OS ships a **white (light) theme** with a championship tricolor accent
(Crimson `#CE1126` · Gold `#FCD116` · Pitch Green `#006B3F`) and a global motion engine.

## Colour tokens (`apps/web/tailwind.config.ts`)

Token names are stable, so components never hard-code colours. To re-theme, edit the tokens only.

| Token | Value | Use |
|---|---|---|
| `canvas` | `#FFFFFF` | Page background |
| `charcoal` | `#F7F8FA` | Subtle panels / chips |
| `surface` / `surfaceAlt` | `#FFFFFF` / `#F1F4F8` | Cards, inputs |
| `border` | `#E3E8EF` | Hairlines |
| `ink` | `#0B0F14` | Primary text |
| `muted` | `#5B6675` | Secondary text (AA on white) |
| `gold` | `#B98A00` | Gold **text** (darkened for contrast on white) |
| `goldBright` | `#FCD116` | Gold fills / highlights |
| `crimson`, `pitch`, `emeraldAccent`, `cobalt` | brand | Actions & data series |

Rules: new code should use `text-ink` for text and reserve `text-white` for solid brand fills (`bg-crimson`, `bg-pitch`). Legacy `text-white` / `text-canvas` usages are mapped to ink by a contrast layer in `globals.css`.

## Motion engine

| Piece | File | What it does |
|---|---|---|
| `MotionLayer` | `src/components/MotionLayer.tsx` | Auto scroll-reveal with stagger (sections, headings, cards, list items, tables), scroll progress bar, cursor spotlight, football cursor, 3D card tilt + spotlight, magnetic CTAs, click ripples, numeric count-up, floating tricolor particles |
| Route transitions | `src/app/template.tsx` | Blur/slide-in on every navigation |
| Global CSS rules | `src/app/globals.css` | Animated H1 entrance, living gradient on highlighted headline words, CTA shine sweep, drifting hero glows, floating stat tiles, animated grid + tricolor bar, nav underline, crest spin, icon wiggle, focus glows, press feedback |
| Opt-in helpers | `src/app/globals.css` | `tactica-gradient-text`, `tactica-shine`, `tactica-magnetic`, `tactica-float`, `tactica-shimmer`, `tactica-aurora` |
| Tailwind utilities | `tailwind.config.ts` | `animate-fade-up`, `animate-fade-in`, `animate-scale-in`, `animate-float`, `animate-spin-slow`, `animate-marquee` |

### Opting in / out
- Add `data-reveal` (`""`, `"left"`, `"right"`, `"zoom"`) to any element for manual control.
- Wrap anything in `.no-reveal` to exclude it from auto-reveal.
- Add `.tactica-card-hover` for tilt + spotlight, `.tactica-magnetic` for magnetic buttons.

### Accessibility & performance
- **`prefers-reduced-motion: reduce` disables every animation**, cursor effect and particle.
- Cursor/spotlight are hidden on touch devices (`hover: none`).
- Effects are transform/opacity based; pointer & scroll listeners are passive and rAF-throttled.
- Print styles strip all motion layers.
