# La Galigo — Product Identity

La Galigo is an interactive minimalist world terrain atlas. It randomly roams global coordinates and, after locking onto a location, reveals a curated local myth, folklore entry, or regional history drawn entirely from a static local dataset.

## Core Purpose

- Surprise and delight users by surfacing lesser-known cultural stories tied to real geographic coordinates.
- Every session feels like an expedition: land somewhere unexpected, read something you did not know.

## Absolute Constraints

- **Zero runtime AI API calls.** No LLM inference, no external enrichment services, no dynamic story generation at runtime.
- **All stories come from `src/data/stories.json`**, a curated, hand-authored dataset bundled at build time.
- The app must work fully offline after the initial asset load — no network dependency during use.

## Content Rules

- The dataset must include at least 25 diverse locations spanning all continents, with a minimum of 3 entries representing Nusantara/Sulawesi.
- Each story entry must carry: a location name, continent, geographic coordinates, and a narrative (myth, folklore, or historical origin).
- Stories must feel authored, not templated — varied in tone, length, and subject matter.

## Session Behaviour

- Consecutive spins within a session must never land on the same location twice.
- Once all locations have been visited, the tracker resets with a visible notice to the user.
- Visited state is session-scoped only; it does not persist across page reloads.
