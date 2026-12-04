# La Galigo — Project Structure

## Directory Layout

```
src/
  components/       # React UI components
  data/             # Static datasets
  utils/            # Pure logic helpers
  types/            # Shared TypeScript types
  styles/           # Global CSS / design tokens
  App.tsx
  main.tsx
public/             # Static assets served as-is
```

## Separation of Concerns

Each of the four core concerns must live in its own module; never mix them inside a single file.

### 1. Map Rendering — `src/components/WorldMap/`

Responsible for: D3-Geo projection setup, TopoJSON feature rendering, SVG output, ResizeObserver binding, pan/zoom transform application.

- Accepts the current viewport transform (pan + zoom level) as props.
- Knows nothing about story data or animation sequencing.

### 2. Coordinate Roaming Engine — `src/utils/roaming.ts`

Responsible for: selecting a random unvisited story location, generating the animation keyframe sequence (easing curve, intermediate coordinates), and signalling completion.

- Pure functions only — no React hooks, no DOM access.
- Receives the visited-set and the full story list; returns a sequence of coordinate frames and the selected story index.

### 3. Story Dataset — `src/data/stories.json` + `src/data/stories.ts`

- `stories.json` is the single source of truth for all narrative content.
- `stories.ts` imports the JSON, validates it against the `Story[]` type (or Zod schema), and re-exports a typed array.
- Nothing outside `src/data/` imports `stories.json` directly — always go through `stories.ts`.

### 4. Narrative Card UI — `src/components/NarrativeCard/`

Responsible for: displaying the region name, continent, and story text; housing the "Explore Again" button; managing its own entrance animation (fade-in / slide-up).

- Receives a `Story` object as a prop; performs no data fetching or coordinate logic.
- Lazy-loaded via `React.lazy` — do not include it in the initial bundle.

## UI / Visual Standards

- **Monochrome palette only**: backgrounds in near-black (`#0a0a0a`–`#111`), land fills and UI chrome in grey tones, text in off-white. No colour accents.
- **Lontara-inspired geometric accents**: use small diamond/rhombus or angular motifs (SVG or CSS `clip-path`) as decorative elements on the card border and landing screen. These must remain subtle — never more prominent than the content they frame.
- **Typography**: a single serif or geometric sans-serif web font for headings; a legible monospaced or humanist sans for body copy. Load only the weights actually used.
- **No decorative frameworks**: no Bootstrap, Tailwind, or Material UI. All visual styling is hand-authored CSS.

## Naming Conventions

- React components: PascalCase (`WorldMap`, `NarrativeCard`, `ExploreButton`).
- Utility functions: camelCase (`selectNextLocation`, `buildRoamFrames`).
- CSS files: match their component name (`WorldMap.module.css`).
- Story fields: camelCase (`locationName`, `coordinates`, `storyText`).

## File Size Budget

- Keep each component file under 200 lines. Extract sub-components or hooks if a file grows beyond that.
- Keep utility functions pure and unit-testable in isolation.
