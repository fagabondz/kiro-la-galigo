/**
 * Core shared TypeScript types for La Galigo.
 */

export interface Coordinate {
  lat: number; // -90 to 90
  lng: number; // -180 to 180
}

export interface Story {
  id: string;
  locationName: string;
  continent: string;
  coordinates: Coordinate;
  storyText: string;
  /** Optional manual fields — see StorySchema in src/data/stories.ts. */
  imageUrl?: string;
  subtitle?: string;
  folkloreType?: string;
  originEra?: string;
  omenNote?: string;
  extendedLore?: string[];
  /** Optional Indonesian translations (fallback to English when absent). */
  locationNameId?: string;
  subtitleId?: string;
  folkloreTypeId?: string;
  originEraId?: string;
  omenNoteId?: string;
  storyTextId?: string;
  extendedLoreId?: string[];
}

export interface RoamFrame {
  rotation: [number, number, number]; // [lambda, phi, gamma] for D3-Geo
  scale: number;
  t: number; // normalised time [0, 1]
}

export type AppPhase = 'landing' | 'roaming' | 'paused' | 'reading';

export interface AppState {
  phase: AppPhase;
  currentStory: Story | null;
  allStoriesVisited: boolean;
}

/** Deterministic display category for a story (derived offline, no AI). */
export type StoryCategory = 'Myth' | 'Folklore' | 'Origin';

/**
 * Map-agnostic beacon datum. WorldMap renders these as pulsing dots but never
 * sees story text — separation of concerns is preserved.
 */
export interface BeaconDatum {
  id: string;
  coordinates: Coordinate;
  visited: boolean;
  selected: boolean;
  /** Human-readable label for accessibility (location name). */
  label?: string;
  /** True while this node is the one flickering in the scan sequence. */
  illuminated?: boolean;
}

/** SVG camera transform applied to the single map camera group. */
export interface CameraTransform {
  tx: number;
  ty: number;
  k: number;
}

/** Viewport size in SVG user units (from ResizeObserver). */
export interface CameraViewport {
  width: number;
  height: number;
}

/** Live telemetry snapshot emitted by the roaming engine each frame. */
export interface RoamTelemetry {
  lat: number;
  lng: number;
  /** Compass bearing in degrees [0, 360) toward the destination. */
  bearing: number;
  /** 16-wind compass point (N, NNE, …). */
  compassPoint: string;
  /** Nearest known region name to the current camera position. */
  regionName: string;
}
