# Requirements Document

## Introduction

La Galigo is a lightweight, interactive minimalist world terrain atlas web app built with Vite, React, and TypeScript. It presents a full-viewport dark cartographic world map with Lontara-inspired geometric accents. Users click "Explore" to trigger a smooth animated roam across the globe that locks onto a random region, then reveals a curated narrative card with local myths, folklore, or historical origin stories. All story data is static — no runtime AI calls or external APIs are needed. The app works fully offline and loads instantaneously.

## Glossary

- **App**: The La Galigo web application.
- **Atlas**: The full-viewport SVG/canvas world terrain map rendered via D3-Geo and TopoJSON.
- **Explorer**: The user interacting with the App.
- **Roaming_Animation**: The smooth camera pan and zoom sequence that traverses the globe before locking onto a destination.
- **Destination**: A specific geographic coordinate and region selected from the story dataset.
- **Narrative_Card**: The overlay panel that surfaces after the Roaming_Animation completes, displaying the region's story.
- **Story_Dataset**: The static curated JSON file at `src/data/stories.json` containing at least 25 diverse location entries.
- **Session**: A single browser session starting when the App loads and ending when the tab is closed or refreshed.
- **Visited_Tracker**: The in-memory set that records Destinations already revealed during the current Session.
- **Lontara_Accent**: Geometric decorative elements visually inspired by Lontara script geometry, applied as SVG overlays.

---

## Requirements

### Requirement 1: Full-Viewport Cartographic Landing Screen

**User Story:** As an Explorer, I want to see a full-viewport dark cartographic world terrain map when the app loads, so that I am immediately immersed in the experience.

#### Acceptance Criteria

1. THE App SHALL render the Atlas at exactly 100dvh viewport height and 100vw viewport width on initial load.
2. THE Atlas SHALL use a monochrome dark color scheme (black or near-black background with white or light-grey land/coastline strokes).
3. THE Atlas SHALL render all geographic features using D3-Geo projections and TopoJSON world-atlas data with no external API calls.
4. THE App SHALL display Lontara_Accents as decorative SVG geometric elements overlaid on the Atlas without obscuring geographic features.
5. THE App SHALL display a single centered "Explore" button on the landing screen, positioned at the visual center of the Atlas.
6. WHEN the App loads, THE App SHALL display the landing screen within 2 seconds on a standard broadband connection without requiring any network request beyond the initial page load.

---

### Requirement 2: Responsive Layout and Rendering

**User Story:** As an Explorer, I want the app to display correctly on all screen sizes and orientations, so that the experience is consistent across devices.

#### Acceptance Criteria

1. THE App SHALL use only relative units — dvh, vw, %, clamp(), CSS Grid, and Flexbox — for all layout dimensions; zero hardcoded pixel dimensions shall appear in layout or sizing rules.
2. THE Atlas SHALL use a ResizeObserver to detect container dimension changes and re-render the SVG or canvas projection to fit the new dimensions.
3. WHEN the viewport is resized, THE Atlas SHALL update its rendered output within one animation frame without layout overflow or clipping.
4. THE App SHALL maintain legibility of typography and UI controls across viewport widths from 320px to 2560px using clamp() or equivalent fluid-type techniques.

---

### Requirement 3: Story Dataset

**User Story:** As an Explorer, I want diverse stories from around the world to be available in the app, so that every exploration reveals a culturally rich narrative.

#### Acceptance Criteria

1. THE Story_Dataset SHALL contain at least 25 entries, each with a unique identifier, geographic coordinates (latitude and longitude), region name, continent, and a narrative text field.
2. THE Story_Dataset SHALL include at least one entry from each of the following continental regions: Africa, Asia, Europe, North America, South America, Oceania, and Nusantara/Sulawesi.
3. THE Story_Dataset SHALL contain at least 3 entries from Nusantara or Sulawesi specifically.
4. THE App SHALL load the Story_Dataset from `src/data/stories.json` at build time with no runtime network requests.
5. IF the Story_Dataset fails to load or contains fewer than 25 valid entries, THEN THE App SHALL display a fallback error message describing the issue rather than rendering a blank screen.

---

### Requirement 4: Explore Trigger and Roaming Animation

**User Story:** As an Explorer, I want clicking "Explore" to trigger a satisfying globe-roaming animation, so that the journey to a new location feels dramatic and immersive.

#### Acceptance Criteria

1. WHEN the Explorer clicks the "Explore" button, THE App SHALL select a Destination from the Story_Dataset that has not been visited in the current Session.
2. WHEN a Destination is selected, THE Roaming_Animation SHALL begin with a smooth pan-and-zoom sequence that traverses multiple intermediate global coordinates before arriving at the Destination.
3. THE Roaming_Animation SHALL decelerate using an easing function (ease-out or equivalent) as it approaches the Destination coordinates.
4. THE Roaming_Animation SHALL complete within 3 to 5 seconds of the Explorer clicking "Explore".
5. WHILE the Roaming_Animation is active, THE App SHALL disable the "Explore" button to prevent concurrent activations.

---

### Requirement 5: Dramatic Pause Before Narrative Reveal

**User Story:** As an Explorer, I want a brief dramatic pause after the map locks onto a region, so that the moment of arrival feels intentional and suspenseful.

#### Acceptance Criteria

1. WHEN the Roaming_Animation completes and the Atlas is locked onto the Destination, THE App SHALL hold the locked view for exactly 1 second before revealing the Narrative_Card.
2. WHILE the dramatic pause is active, THE Atlas SHALL remain visually static on the locked Destination without any further motion.

---

### Requirement 6: Narrative Card Display

**User Story:** As an Explorer, I want to read the local myth, folklore, or historical origin story of the region I've landed on, so that I learn something culturally meaningful about that place.

#### Acceptance Criteria

1. AFTER the dramatic pause completes, THE App SHALL reveal the Narrative_Card using a smooth entrance animation (fade-in or slide-up, completing within 400ms).
2. THE Narrative_Card SHALL display the region name, continent, and the full narrative text from the matching Story_Dataset entry.
3. THE Narrative_Card SHALL be styled in the monochrome cartographic theme consistent with the Atlas.
4. THE Narrative_Card SHALL be legible without requiring horizontal scrolling at any supported viewport width.
5. THE Narrative_Card SHALL contain an "Explore Again" button that dismisses the card and re-enables exploration.

---

### Requirement 7: Visited-Location Tracker and No-Repeat Logic

**User Story:** As an Explorer, I want consecutive explorations in the same session to never land on the same place twice, so that every spin reveals a new story.

#### Acceptance Criteria

1. THE Visited_Tracker SHALL record each Destination's unique identifier when the Narrative_Card for that Destination is displayed.
2. WHEN the Explorer clicks "Explore" or "Explore Again", THE App SHALL select a Destination whose identifier is not present in the Visited_Tracker.
3. WHEN all Destinations in the Story_Dataset have been visited in the current Session, THE App SHALL reset the Visited_Tracker and begin a new cycle, informing the Explorer with a brief in-UI message that all locations have been explored.
4. THE Visited_Tracker SHALL persist only for the duration of the Session; refreshing the page SHALL reset the Visited_Tracker.

---

### Requirement 8: "Explore Again" Flow

**User Story:** As an Explorer, I want to continue exploring immediately after reading a story, so that the experience has a satisfying loop.

#### Acceptance Criteria

1. WHEN the Explorer clicks "Explore Again", THE App SHALL dismiss the Narrative_Card and immediately trigger a new Roaming_Animation to a new, unvisited Destination.
2. WHILE the Narrative_Card is visible, THE App SHALL keep the Atlas rendered and visible behind the card.
3. THE App SHALL complete the transition from Narrative_Card dismissal to the start of the new Roaming_Animation within 300ms.

---

### Requirement 9: Offline and Zero-API-Key Operation

**User Story:** As an Explorer, I want the app to work without an internet connection after initial load, so that I can use it in offline or low-connectivity environments.

#### Acceptance Criteria

1. THE App SHALL function completely after the initial page load with no outbound network requests to external APIs or CDNs.
2. THE App SHALL bundle all map topology data (TopoJSON world-atlas), story data, and assets at build time so they are served from the same origin.
3. THE App SHALL not require any API keys, authentication tokens, or environment variables to render the Atlas or display stories.
