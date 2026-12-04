# Design Document

## Overview

La Galigo is a single-page, fully-static web application that presents a full-viewport dark cartographic world map. When a user clicks "Explore", a smooth animated camera roam traverses the globe and locks onto a randomly-selected region. After a dramatic one-second pause, a Narrative Card fades in with a curated myth or origin story for that region. All data is bundled at build time; there are no runtime API calls, no authentication, and no server-side logic.

### Design Goals

- **Zero network dependency after load**: every asset — TopoJSON topology, story JSON, fonts — is bundled by Vite and served from the same origin.
- **Responsive without pixel dimensions**: every layout dimension uses `dvh`, `vw`, `%`, or `clamp()`; a `ResizeObserver` triggers map redraws.
- **Deterministic story cycling**: the Visited Tracker guarantees no repeat destinations within a session and resets cleanly when all stories are exhausted.
- **Clear module boundaries**: map rendering, roaming logic, story data, and the narrative card are strictly separated so each can be tested in isolation.

### Tech Stack Summary

| Concern | Technology |
|---|---|
| Bundler | Vite |
| UI framework | React 18 (with hooks) |
| Language | TypeScript 5 (strict mode) |
| Map rendering | D3-Geo (`d3-geo`) + TopoJSON (`topojson-client`, `world-atlas`) |
| Rotation animation | `d3-interpolate` / `d3-geo` `geoInterpolate` + `versor` |
| Styling | CSS Modules; no CSS-in-JS |
| Testing | Vitest + React Testing Library + fast-check |
| Schema validation | Zod |

---

## Architecture

### High-Level Component Tree

```mermaid
graph TD
    App --> WorldMap
    App --> ExploreButton
    App --> NarrativeCard["NarrativeCard (lazy)"]
    App --> LontaraAccents

    App -- "uses" --> useRoaming["useRoaming (hook)"]
    App -- "uses" --> useVisitedTracker["useVisitedTracker (hook)"]

    useRoaming -- "calls" --> roaming["src/utils/roaming.ts"]
    App -- "reads" --> stories["src/data/stories.ts"]
```

### Application State Machine

The app moves through five distinct UI states. Only one is active at a time.

```mermaid
stateDiagram-v2
    [*] --> Landing : initial load
    Landing --> Roaming : user clicks Explore
    Roaming --> Paused : animation completes
    Paused --> Reading : 1-second pause expires
    Reading --> Roaming : user clicks Explore Again
    Reading --> [*] : tab closed / refresh
```

| State | Atlas visible | Button visible | Card visible |
|---|---|---|---|
| `Landing` | Yes | "Explore" enabled | No |
| `Roaming` | Yes (animating) | "Explore" disabled | No |
| `Paused` | Yes (locked) | Hidden | No |
| `Reading` | Yes (locked, behind card) | Hidden | Yes |

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant useRoaming
    participant roaming.ts
    participant WorldMap

    User->>App: clicks "Explore"
    App->>useRoaming: startRoam()
    useRoaming->>roaming.ts: selectNextDestination(visited, stories)
    roaming.ts-->>useRoaming: destination + keyframes[]
    useRoaming->>WorldMap: stream rotation frames via RAF
    WorldMap-->>App: onAnimationComplete callback
    App->>App: set state = Paused
    App->>App: setTimeout 1000ms → state = Reading
    App->>NarrativeCard: render with story
    User->>App: clicks "Explore Again"
    App->>useRoaming: startRoam() (cycle continues)
```

---

## Components and Interfaces

### `<WorldMap>`

**Location:** `src/components/WorldMap/WorldMap.tsx`

Renders the globe as an inline SVG. It applies the current projection transform on every animation frame but owns no animation state itself.

```typescript
interface WorldMapProps {
  /** Current D3-Geo projection rotation [lambda, phi, gamma] */
  rotation: [number, number, number];
  /** Current scale factor (base = 1.0) */
  scale: number;
  onReady: () => void;
}
```

Responsibilities:
- Mount a `ResizeObserver` on its container div; update projection dimensions on resize.
- Use `geoNaturalEarth1` projection, configured to fit the container.
- Render `<path>` elements for land (from `countries` feature) and a graticule overlay.
- Apply `rotation` and `scale` props to the projection on each render; React reconciliation handles diffing.
- Render `<LontaraAccents>` as an SVG overlay layer.

### `<LontaraAccents>`

**Location:** `src/components/LontaraAccents/LontaraAccents.tsx`

Renders small, rhombus/diamond SVG motifs at fixed corners of the viewport. Purely decorative — receives no props other than an optional `className`.

### `<ExploreButton>`

**Location:** `src/components/ExploreButton/ExploreButton.tsx`

```typescript
interface ExploreButtonProps {
  disabled: boolean;
  onClick: () => void;
}
```

A single `<button>` element styled to sit at the visual center of the Atlas. Disabled during animation.

### `<NarrativeCard>` (lazy-loaded)

**Location:** `src/components/NarrativeCard/NarrativeCard.tsx`

```typescript
interface NarrativeCardProps {
  story: Story;
  onExploreAgain: () => void;
}
```

Responsibilities:
- Display `story.locationName`, `story.continent`, and `story.storyText`.
- Animate entrance with a CSS `@keyframes` fade-in + slide-up over 400 ms.
- Contain the "Explore Again" button that calls `onExploreAgain`.
- Scroll internally if content overflows; never causes horizontal overflow.

### `useRoaming` Hook

**Location:** `src/hooks/useRoaming.ts`

```typescript
interface RoamingControls {
  startRoam: (destination: Story) => void;
  currentRotation: [number, number, number];
  currentScale: number;
  isAnimating: boolean;
}

function useRoaming(onComplete: () => void): RoamingControls;
```

Drives the `requestAnimationFrame` loop. Calls `buildRoamFrames()` from `roaming.ts` to get the keyframe sequence, then advances through frames on each RAF tick, calling `onComplete` when the last frame is reached.

### `useVisitedTracker` Hook

**Location:** `src/hooks/useVisitedTracker.ts`

```typescript
interface VisitedTracker {
  visited: Set<string>;
  markVisited: (id: string) => void;
  reset: () => void;
  allVisited: (total: number) => boolean;
}

function useVisitedTracker(): VisitedTracker;
```

Maintains in-memory `Set<string>` of visited story IDs. Resets on explicit call or when the page reloads (session-scoped, never persisted to `localStorage`).

---

## Data Models

### `Story`

```typescript
interface Coordinate {
  lat: number;   // -90 to 90
  lng: number;   // -180 to 180
}

interface Story {
  id: string;           // unique slug, e.g. "sulawesi-lagaligo"
  locationName: string; // display name of the region
  continent: string;    // one of the seven required continents
  coordinates: Coordinate;
  storyText: string;    // full narrative; plain text, may include newlines
}
```

### `RoamFrame`

Used internally by `roaming.ts` and `useRoaming`; never serialised.

```typescript
interface RoamFrame {
  rotation: [number, number, number]; // [lambda, phi, gamma] for D3-Geo
  scale: number;                      // multiplier applied to base projection scale
  t: number;                          // normalised time [0, 1]
}
```

### `AppState`

```typescript
type AppPhase = 'landing' | 'roaming' | 'paused' | 'reading';

interface AppState {
  phase: AppPhase;
  currentStory: Story | null;
  allStoriesVisited: boolean;
}
```

### `stories.json` schema (validated via Zod at import)

```typescript
// src/data/stories.ts
import { z } from 'zod';

const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const StorySchema = z.object({
  id: z.string().min(1),
  locationName: z.string().min(1),
  continent: z.enum(['Africa', 'Asia', 'Europe', 'North America',
                     'South America', 'Oceania', 'Nusantara/Sulawesi']),
  coordinates: CoordinateSchema,
  storyText: z.string().min(1),
});

export const StoriesSchema = z.array(StorySchema).min(25);
export type Story = z.infer<typeof StorySchema>;
```

If Zod validation fails at import time, `stories.ts` throws, which Vite catches and renders a fallback error boundary in `App.tsx`.

### `roaming.ts` pure functions

```typescript
// src/utils/roaming.ts

/**
 * Select the next unvisited story, or reset the tracker if all have been visited.
 * Returns the selected story and a boolean indicating whether the tracker was reset.
 */
function selectNextDestination(
  stories: Story[],
  visited: Set<string>
): { story: Story; didReset: boolean };

/**
 * Build the sequence of RoamFrame keyframes for the animation from
 * the current projection rotation to the target destination.
 * Uses geoInterpolate for great-circle intermediate waypoints and
 * an ease-out cubic curve for time→scale mapping.
 */
function buildRoamFrames(
  fromRotation: [number, number, number],
  toCoordinates: Coordinate,
  durationMs: number,
  fps: number
): RoamFrame[];
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Story schema round-trip integrity

*For any* valid `Story` object (with coordinates in legal bounds, non-empty strings, and a recognised continent), serialising it to a plain JSON-compatible object and deserialising it through the Zod `StorySchema` SHALL produce a structurally equivalent object with the same field values and coordinates preserved within floating-point precision. This subsumes the coordinate-bounds invariant because Zod enforces `lat ∈ [-90, 90]` and `lng ∈ [-180, 180]` during parse.

**Validates: Requirements 3.1, 3.4**

---

### Property 2: Whitespace and empty text rejection

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines) or the empty string, supplying it as the `storyText` or `locationName` field SHALL cause `StorySchema.safeParse` to return `success: false`, leaving the valid story list unmodified.

**Validates: Requirements 3.1, 3.5**

---

### Property 3: No-repeat destination selection within a session

*For any* story list of length N ≥ 1 and any subset of already-visited IDs of size K where 0 ≤ K < N, calling `selectNextDestination(stories, visited)` SHALL return a story whose `id` is not present in the visited set.

**Validates: Requirements 4.1, 7.1, 7.2**

---

### Property 4: Full-cycle tracker reset

*For any* story list of length N ≥ 1, after calling `selectNextDestination` exactly N times and accumulating each returned story's `id` in the visited set, the next call SHALL return `{ didReset: true }` alongside a valid story, and the new story's `id` SHALL be a member of the original story list.

**Validates: Requirements 7.3**

---

### Property 5: Roam-frame sequence temporal ordering

*For any* valid start rotation, destination coordinate, and duration in the range [1000, 5000] ms, `buildRoamFrames` SHALL return a non-empty sequence where: (a) every frame's `t` value is strictly greater than the preceding frame's `t` value, and (b) the final frame has `t = 1.0`.

**Validates: Requirements 4.2, 4.4**

---

### Property 6: Roam-frame ease-out deceleration

*For any* valid input, the `buildRoamFrames` output SHALL satisfy the ease-out condition: the per-frame increment `Δt[i] = t[i+1] − t[i]` is non-increasing across the second half of the sequence (i.e., `Δt[j] ≥ Δt[j+1]` for all indices j in the upper 50% of the frame array).

**Validates: Requirements 4.3**

---

### Property 7: Narrative card renders all required fields

*For any* `Story` object, shallowly rendering `<NarrativeCard story={story} onExploreAgain={() => {}} />` SHALL produce a React tree whose text content includes the `story.locationName`, `story.continent`, and `story.storyText` values verbatim.

**Validates: Requirements 6.2**

---

## Error Handling

### Story dataset load failure

If `stories.json` is missing, malformed, or contains fewer than 25 valid entries, the Zod validation in `stories.ts` throws at module-evaluation time. `App.tsx` wraps the import in a React Error Boundary that renders a full-viewport error message describing the problem instead of a blank screen (Requirement 3.5).

### All stories visited

When `selectNextDestination` detects that all entries have been visited, it resets the `Visited_Tracker` and returns a story from the full list. The App displays an in-UI banner ("You've explored every location — starting a new journey!") for 3 seconds before the new roam begins.

### Resize race condition

The `ResizeObserver` callback is debounced by one animation frame using `requestAnimationFrame`. This prevents redraws during rapid resize events (window drag) from stacking up and degrading performance.

### Animation frame cancellation

`useRoaming` stores the current `requestAnimationFrame` ID in a ref. On component unmount or when a new roam is triggered mid-animation, the in-flight RAF is cancelled via `cancelAnimationFrame` before a new loop starts, preventing state updates on unmounted components.

### NarrativeCard lazy-load failure

`React.lazy` is wrapped in a `Suspense` boundary with a minimal spinner fallback. If the chunk fails to load (network offline after initial load), the Error Boundary catches the render error and shows the story text in a simplified plain-text overlay.

---

## Testing Strategy

### Dual Testing Approach

The project uses both example-based unit tests and property-based tests (via [fast-check](https://github.com/dubzzz/fast-check)), which are complementary:

- **Unit/example tests** cover specific rendering scenarios, integration between React components, and known edge cases.
- **Property tests** verify universal invariants across generated inputs — particularly for the pure functions in `roaming.ts`, the Zod-validated data layer, and the Visited Tracker logic.

### Unit and Integration Tests

**Tool**: Vitest + React Testing Library

| Area | What to test |
|---|---|
| `stories.ts` | Valid JSON loads; schema rejects invalid entries; min-25 check |
| `<WorldMap>` | Renders SVG; calls `onReady` once; ResizeObserver triggers redraw |
| `<NarrativeCard>` | Displays region name, continent, story text; "Explore Again" calls handler |
| `<ExploreButton>` | Disabled state prevents click; accessible label present |
| `useVisitedTracker` | markVisited accumulates; allVisited correct at boundary; reset clears set |
| App state machine | Each phase transition renders expected UI elements |
| Error boundary | Missing/invalid stories.json shows error message, not blank screen |

### Property-Based Tests

**Tool**: [fast-check](https://github.com/dubzzz/fast-check) with Vitest

Minimum **100 iterations** per property test. Each test is tagged with a comment in the format:

```
// Feature: la-galigo, Property N: <property text>
```

| Property | fast-check arbitraries used |
|---|---|
| P1: Story round-trip integrity | `fc.record({ id: fc.string({ minLength: 1 }), locationName: fc.string({ minLength: 1 }), ... })` |
| P2: Whitespace rejection | `fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'))` |
| P3: No-repeat selection | `fc.array(storyArb, { minLength: 1 })` + `fc.uniqueArray` of visited IDs |
| P4: Full-cycle reset | `fc.array(storyArb, { minLength: 1, maxLength: 50 })` |
| P5: Frame temporal ordering | `fc.tuple(rotationArb, coordinateArb, fc.integer({ min: 1000, max: 5000 }))` |
| P6: Ease-out deceleration | same arbitraries as P5 |
| P7: Card renders all fields | `fc.record(storyArb)` → React Testing Library `render` + `getByText` assertions |

### Test Configuration

```json
// vitest.config.ts (excerpt)
{
  "test": {
    "environment": "jsdom",
    "globals": true,
    "setupFiles": ["./src/test/setup.ts"]
  }
}
```

Property tests run with `numRuns: 100` (fast-check default). The seed is fixed in CI via `FC_SEED` environment variable for reproducibility.

### What is NOT property-tested

- Map SVG rendering (depends on D3 DOM manipulation; use snapshot tests instead)
- CSS animation timing (not computable from pure functions; test visually)
- ResizeObserver behaviour (integration test with mock observer)
