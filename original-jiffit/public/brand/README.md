# Jiffit brand assets

Copied from the brand package (`Logos + Fonts/PNGs`). The full original export
is kept verbatim under `source/` so nothing is lost; the files below are the
named variants the dashboard actually references.

| File | Original | Use |
| --- | --- | --- |
| `jiffit-wordmark-white.png` | `-12` | Full wordmark, solid white. Sidebar (expanded), any dark brand surface. |
| `jiffit-wordmark-purple.png` | `-08` | Full wordmark, solid Clean-digo. Light surfaces, print, documents. |
| `jiffit-wordmark-on-dark.png` | `-02` | White `jiff` + purple `IT`. Dark neutral backgrounds only — the purple `IT` disappears on a purple ground. |
| `jiffit-mark-plum.png` | `-22` | `d` mark alone, Ripe Plum. Light surfaces. |
| `jiffit-mark-black.png` | `-13` | `d` mark alone, black with purple star. Monochrome contexts. |
| `jiffit-icon.png` | `-29` | Rounded-square app icon, white `d` on purple. Sidebar (collapsed), favicon, avatars. |

## Colour reference

| Name | Hex | Role |
| --- | --- | --- |
| Clean-digo | `#470066` | Primary |
| Squeaky Blue | `#66ADFF` | Info / charts |
| Ripe Plum | `#803BA3` | Accent |
| Sunny Day | `#F0A202` | Warning |

These live in code at `constants/brand.ts`, which is the source of truth —
add colours there, not here.

## Usage note

Pick the variant by the background it sits on, not by the theme name. The
sidebar is a purple brand surface in *both* light and dark mode, so it always
takes the white wordmark.
