# Implementation Plan: La Galigo

## Overview

Implement the La Galigo interactive world terrain atlas as a Vite + React + TypeScript single-page application. Tasks progress from project scaffolding and type definitions through the data layer, map rendering, roaming animation engine, narrative card UI, and final wiring. Property-based tests (fast-check) accompany each pure-logic module; example-based tests (Vitest + React Testing Library) cover components and hooks.

---

## Tasks

- [x] 1. Scaffold project structure and shared TypeScript types
  - Initialise a Vite + React + TypeScript project at the workspace root with `strict: true` in `tsconfig.json`.
  - Create the directory skeleton: `src/components/`, `src/data/`, `src/utils/`, `src/hooks/`, `src/types/`, `src/styles/`, `src/test/`.
  - Define `Coordinate`, `Story`, `RoamFrame`, `AppPhase`, and `AppState` interfaces in `src/types/index.ts` exactly as specified in the design.
  - Add `src/test/setup.ts` with any global test setup (e.g. `@testing-library/jest-dom` matchers).
  - Install runtime dependencies: `react`, `react-dom`, `d3-geo`, `topojson-client`, `world-atlas`, `d3-interpolate`, `versor`, `zod`.
  - Install dev dependencies: `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `fast-check`, plus relevant `@types/*` packages.
  - Configure `vitest.config.ts` with `environment: 'jsdom'`, `globals: true`, and `setupFiles`.
  - _Requirements: 1.3, 2.1, 9.2_

- [x] 2. Implement the story data layer
  - [x] 2.1 Author `src/data/stories.json` with at least 25 entries covering Africa, Asia, Europe, North America, South America, Oceania, and Nusantara/Sulawesi (minimum 3 Nusantara entries). Each entry must include `id`, `locationName`, `continent`, `coordinates`, and `storyText`.
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 2.2 Implement `src/data/stories.ts`: define Zod `CoordinateSchema`, `StorySchema`, and `StoriesSchema` (min 25); import `stories.json`, run `StoriesSchema.parse()`, and re-export a typed `Story[]` array. If validation fails, throw with a descriptive error message.
    - _Requirements: 3.1, 3.4, 3.5_

  - [x] 2.3 Write property test for Story schema round-trip integrity
    - **Property 1: Story schema round-trip integrity**
    - **Validates: Requirements 3.1, 3.4**
    - Use `fc.record` to generate valid `Story` objects; assert that `StorySchema.parse(story)` equals the input within floating-point precision.

  - [x] 2.4 Write property test for whitespace and empty text rejection
    - **Property 2: Whitespace and empty text rejection**
    - **Validates: Requirements 3.1, 3.5**
    - Use `fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'))` as `storyText`/`locationName`; assert `StorySchema.safeParse` returns `success: false`.

  - [ ]* 2.5 Write unit tests for `stories.ts`
    - Verify that the real `stories.json` loads and passes schema validation.
    - Verify that a payload with fewer than 25 entries throws.
    - Verify that a payload with an out-of-bounds coordinate throws.
    - _Requirements: 3.1, 3.4, 3.5_

- [x] 3. Implement the coordinate roaming engine
  - [x] 3.1 Implement `selectNextDestination` in `src/utils/roaming.ts`
    - Accept `stories: Story[]` and `visited: Set<string>`.
    - Filter out visited IDs; if none remain, reset visited, return `{ story, didReset: true }`.
    - Otherwise return a randomly-selected unvisited story with `didReset: false`.
    - _Requirements: 4.1, 7.1, 7.2, 7.3_

  - [x] 3.2 Implement `buildRoamFrames` in `src/utils/roaming.ts`
    - Accept `fromRotation`, `toCoordinates`, `durationMs`, and `fps`.
    - Use `d3.geoInterpolate` for great-circle interpolation; apply an ease-out cubic (`t → 1-(1-t)^3`) for the time mapping.
    - Return a `RoamFrame[]` where frames have strictly increasing `t` values, the final frame has `t = 1.0`, and the ease-out condition holds in the second half.
    - _Requirements: 4.2, 4.3, 4.4_

  - [ ]* 3.3 Write property test for roam-frame temporal ordering
    - **Property 5: Roam-frame sequence temporal ordering**
    - **Validates: Requirements 4.2, 4.4**
    - Use `fc.tuple(rotationArb, coordinateArb, fc.integer({ min: 1000, max: 5000 }))` and assert every `t[i] < t[i+1]` and `t[last] === 1.0`.

  - [ ]* 3.4 Write property test for ease-out deceleration
    - **Property 6: Roam-frame ease-out deceleration**
    - **Validates: Requirements 4.3**
    - Using the same arbitraries as Property 5, compute `Δt[i] = t[i+1] − t[i]` and assert the increments are non-increasing across the upper 50% of the frame array.

  - [ ]* 3.5 Write property test for no-repeat destination selection
    - **Property 3: No-repeat destination selection within a session**
    - **Validates: Requirements 4.1, 7.1, 7.2**
    - Use `fc.array(storyArb, { minLength: 1 })` and a subset of visited IDs; assert the returned story's `id` is not in the visited set.

  - [ ]* 3.6 Write property test for full-cycle tracker reset
    - **Property 4: Full-cycle tracker reset**
    - **Validates: Requirements 7.3**
    - Use `fc.array(storyArb, { minLength: 1, maxLength: 50 })`; call `selectNextDestination` N times, then assert the N+1th call returns `didReset: true` and a valid story.

- [x] 4. Checkpoint — verify data layer and roaming logic
  - Ensure all tests written so far pass. Run `vitest --run` and confirm zero failures before proceeding.

- [x] 5. Implement the `useVisitedTracker` hook
  - [x] 5.1 Implement `src/hooks/useVisitedTracker.ts`
    - Maintain `Set<string>` in `useState`.
    - Expose `visited`, `markVisited(id)`, `reset()`, and `allVisited(total: number)`.
    - Never persist to `localStorage`; state is session-scoped only.
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ]* 5.2 Write unit tests for `useVisitedTracker`
    - `markVisited` accumulates IDs correctly.
    - `allVisited` returns `true` exactly when `visited.size >= total`.
    - `reset` clears the set.
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 6. Implement the `useRoaming` hook
  - [x] 6.1 Implement `src/hooks/useRoaming.ts`
    - Accept `onComplete: () => void` callback.
    - Expose `startRoam(destination: Story)`, `currentRotation`, `currentScale`, and `isAnimating`.
    - Call `buildRoamFrames` to get keyframes; drive them through a `requestAnimationFrame` loop.
    - Store the RAF ID in a `ref`; cancel on unmount or when a new roam starts to prevent state updates on unmounted components.
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 8.1_

  - [ ]* 6.2 Write unit tests for `useRoaming`
    - `isAnimating` is `true` while running and `false` after completion.
    - `onComplete` fires exactly once when the last frame is consumed.
    - Starting a new roam while one is in progress cancels the previous RAF.
    - _Requirements: 4.2, 4.5_

- [x] 7. Implement the `<WorldMap>` component
  - [x] 7.1 Implement `src/components/WorldMap/WorldMap.tsx` and `WorldMap.module.css`
    - Render an inline SVG that fills its container via `viewBox` and `preserveAspectRatio="xMidYMid meet"`. Do not use fixed `width`/`height` attributes.
    - Use `geoNaturalEarth1` projection fitted to the container dimensions.
    - Mount a `ResizeObserver` on the container `div`; update projection dimensions and re-render on change, debounced by one `requestAnimationFrame`.
    - Render land `<path>` elements from TopoJSON `countries` feature and a graticule overlay, all styled via CSS.
    - Apply `rotation` and `scale` props to the projection on each render.
    - Render `<LontaraAccents>` as an SVG child layer.
    - Call `onReady()` once after the first render.
    - _Requirements: 1.1, 1.2, 1.3, 2.2, 2.3, 9.1, 9.2_

  - [ ]* 7.2 Write unit tests for `<WorldMap>`
    - Component renders an `<svg>` element.
    - `onReady` is called exactly once on mount.
    - ResizeObserver callback triggers a re-render (use mock observer).
    - _Requirements: 1.1, 2.2, 2.3_

- [x] 8. Implement `<LontaraAccents>` and `<ExploreButton>` components
  - [x] 8.1 Implement `src/components/LontaraAccents/LontaraAccents.tsx` and its CSS module
    - Render small rhombus/diamond SVG motifs at fixed corners; purely decorative. Accept an optional `className` prop only.
    - _Requirements: 1.4_

  - [x] 8.2 Implement `src/components/ExploreButton/ExploreButton.tsx` and its CSS module
    - Render a single `<button>` centred over the Atlas using absolute positioning.
    - Accept `disabled: boolean` and `onClick: () => void` props.
    - When `disabled`, the button must be non-interactive and visually indicate its state.
    - Include an accessible `aria-label`.
    - _Requirements: 1.5, 4.5_

  - [ ]* 8.3 Write unit tests for `<ExploreButton>`
    - Clicking fires `onClick` when enabled.
    - Clicking does not fire `onClick` when disabled.
    - `aria-label` is present.
    - _Requirements: 1.5, 4.5_

- [x] 9. Implement the `<NarrativeCard>` component (lazy-loaded)
  - [x] 9.1 Implement `src/components/NarrativeCard/NarrativeCard.tsx` and `NarrativeCard.module.css`
    - Accept `story: Story` and `onExploreAgain: () => void` props.
    - Display `story.locationName`, `story.continent`, and `story.storyText`.
    - Animate entrance with a CSS `@keyframes` fade-in + slide-up completing within 400 ms.
    - Include an "Explore Again" button calling `onExploreAgain`.
    - Use `overflow-y: auto` on the card body; prevent horizontal overflow at all viewport widths.
    - Style in the monochrome cartographic theme consistent with the Atlas.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 9.2 Write property test for Narrative Card field rendering
    - **Property 7: Narrative card renders all required fields**
    - **Validates: Requirements 6.2**
    - Use `fc.record(storyArb)`; shallowly render `<NarrativeCard>` and assert text content includes `locationName`, `continent`, and `storyText`.

  - [ ]* 9.3 Write unit tests for `<NarrativeCard>`
    - Region name, continent, and story text are present in the rendered output.
    - Clicking "Explore Again" calls `onExploreAgain`.
    - _Requirements: 6.2, 6.5_

- [x] 10. Implement global styles and design tokens
  - Author `src/styles/global.css` with the monochrome palette (`#0a0a0a`–`#111` backgrounds, grey-tone land fills, off-white text), fluid typography via `clamp()`, and CSS reset.
  - Load a single serif or geometric sans-serif web font for headings and a legible sans for body copy (bundled at build time, only used weights).
  - Apply `font-size: clamp(...)` and `line-height` rules that keep text legible from 320 px to 2560 px viewport widths.
  - _Requirements: 2.1, 2.4, 1.2_

- [x] 11. Implement `App.tsx` — state machine and wiring
  - [x] 11.1 Implement `src/App.tsx` with the five-phase state machine (`landing → roaming → paused → reading`)
    - Use `useState<AppState>` for `phase`, `currentStory`, and `allStoriesVisited`.
    - On "Explore" click: call `selectNextDestination`, call `startRoam(destination)`, transition to `'roaming'`, call `markVisited(story.id)`.
    - On animation complete: transition to `'paused'`, start a 1 000 ms `setTimeout`, then transition to `'reading'`.
    - On "Explore Again": dismiss the card, transition to `'roaming'`, trigger a new roam within 300 ms.
    - When `didReset` is `true`, display the "You've explored every location — starting a new journey!" banner for 3 seconds.
    - Lazy-load `NarrativeCard` via `React.lazy` wrapped in `Suspense`.
    - Wrap the import of `stories.ts` in a React Error Boundary that renders a full-viewport error message on failure.
    - _Requirements: 1.5, 4.1, 4.5, 5.1, 5.2, 6.1, 6.5, 7.3, 8.1, 8.3, 3.5_

  - [ ]* 11.2 Write unit tests for App state machine transitions
    - Landing state: "Explore" button visible and enabled; card not visible.
    - After clicking "Explore": button is disabled; map is animating.
    - After animation complete + 1 s pause: `NarrativeCard` appears.
    - After clicking "Explore Again": card is dismissed and a new roam starts within 300 ms.
    - _Requirements: 1.5, 4.5, 5.1, 6.1, 8.1, 8.3_

  - [ ]* 11.3 Write unit test for Error Boundary
    - When `stories.ts` throws, the Error Boundary renders a descriptive error message instead of a blank screen.
    - _Requirements: 3.5_

- [x] 12. Implement `src/main.tsx` and `index.html`
  - Create `src/main.tsx` that mounts `<App>` into `#root`.
  - Create `index.html` with the `#root` div, correct charset and viewport meta, and a link to the global CSS.
  - Confirm Vite `vite.config.ts` is correctly configured for a React + TypeScript project.
  - _Requirements: 1.1, 9.2_

- [x] 13. Final checkpoint — full test suite and build verification
  - Run `vitest --run` and confirm all tests pass with zero failures.
  - Run `vite build` and confirm the build completes without errors or TypeScript diagnostics.
  - Verify the output bundle contains no references to external CDNs or API endpoints.
  - Ensure all requirements are traceable to at least one passing test or passing build check.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP, but each maps to a named correctness property or covers a critical edge case.
- Property tests run with `numRuns: 100` (fast-check default). Fix the seed in CI via `FC_SEED` for reproducibility.
- The `<NarrativeCard>` lazy-load chunk must be excluded from the initial bundle — do not add a static import in `App.tsx`.
- Never import `stories.json` directly outside `src/data/stories.ts`.
- Keep each component file under 200 lines; extract sub-components or hooks if needed.
- All layout sizing must use relative units only — any hardcoded pixel dimension in layout rules is a bug.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["2.3", "2.4", "2.5"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["3.3", "3.4", "3.5", "3.6"] },
    { "id": 7, "tasks": ["4"] },
    { "id": 8, "tasks": ["5.1"] },
    { "id": 9, "tasks": ["5.2", "6.1"] },
    { "id": 10, "tasks": ["6.2", "7.1"] },
    { "id": 11, "tasks": ["7.2", "8.1", "8.2"] },
    { "id": 12, "tasks": ["8.3", "9.1", "10"] },
    { "id": 13, "tasks": ["9.2", "9.3"] },
    { "id": 14, "tasks": ["11.1"] },
    { "id": 15, "tasks": ["11.2", "11.3", "12"] },
    { "id": 16, "tasks": ["13"] }
  ]
}
```
