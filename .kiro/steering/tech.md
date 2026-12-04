# La Galigo — Tech Standards

## Stack

| Layer | Technology |
|---|---|
| Bundler | Vite |
| UI framework | React |
| Language | TypeScript (strict mode) |
| Map rendering | D3-Geo + TopoJSON (`world-atlas`) |
| Styling | CSS Modules or plain CSS; no CSS-in-JS runtime |

## Responsive Layout — Non-Negotiable Rules

- **Never hardcode fixed pixel dimensions** (e.g. `width: 1924px`, `height: 712px`). Any occurrence of a hardcoded pixel dimension for layout sizing is a bug.
- Use only relative units for layout: `100dvh`, `100vw`, `%`, `clamp()`, `em`/`rem`.
- Use CSS Grid or Flexbox for all structural layouts.
- Attach a `ResizeObserver` to every SVG or Canvas element that renders the map; redraw or resize the projection whenever the observed dimensions change.
- The layout must be functional and visually correct from 320 px wide (mobile) through 2560 px wide (large desktop).
- Use `clamp()` for fluid typography and spacing so text scales continuously rather than jumping at breakpoints.

## Map Rendering

- Use D3-Geo projections (e.g. `geoNaturalEarth1`) with TopoJSON world data from the `world-atlas` package.
- The map must render as an inline SVG, sized via `viewBox` and `preserveAspectRatio`, never with fixed `width`/`height` attributes.
- All geographic features (land, graticules, borders) must be rendered as SVG `<path>` elements styled with CSS — no raster tiles, no external map API.

## Offline & Zero-API-Key

- No outbound network requests after the initial page load.
- No environment variables containing API keys — the app needs none.
- TopoJSON world data and all story content must be bundled at build time.

## TypeScript

- Enable `strict: true` in `tsconfig.json`.
- Define explicit types for all story entries (`Story`, `Coordinate`, etc.); avoid `any`.
- Validate `stories.json` shape at import time (e.g. via a Zod schema or inline type guard).

## Performance

- Aim for < 2 s first contentful paint on a mid-range device over a typical broadband connection.
- Lazy-load the narrative card component; it is not needed until after the first roam completes.
