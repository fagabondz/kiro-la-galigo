import { geoInterpolate } from 'd3-geo';
import type {
  Story,
  Coordinate,
  RoamFrame,
  StoryCategory,
  CameraTransform,
  CameraViewport,
} from '../types';

/** Camera zoom level once the target lock snaps on (2x = intimate chart view). */
export const TARGET_LOCK_SCALE = 2.0;

/** SVG camera zoom factor at target lock (spec: k animates 1 -> 3.2). */
export const TARGET_ZOOM_K = 3.2;

/** Identity camera — full normal world map (k=1, tx=0, ty=0). */
export const IDENTITY_CAMERA: CameraTransform = { tx: 0, ty: 0, k: 1 };

/** Duration of the dot-illumination scan (camera stays at k=1). */
export const SCAN_DURATION_MS = 2800;

/** Duration of the smooth camera zoom-in to the locked target. */
export const CAMERA_ZOOM_DURATION_MS = 1500;

/** Duration of the smooth camera zoom-out back to the full world. */
export const CAMERA_RESET_DURATION_MS = 900;

/** Number of candidate hops drawn as the glowing trajectory arc. */
export const TRAIL_HOP_COUNT = 6;

/** Number of dots ignited in the spirit-board scan before target lock. */
export const SCAN_STEP_COUNT = 14;

/**
 * Select the next unvisited story, or reset the tracker if all have been visited.
 * Returns the selected story and a boolean indicating whether the tracker was reset.
 *
 * Requirements: 4.1, 7.1, 7.2, 7.3
 */
export function selectNextDestination(
  stories: Story[],
  visited: Set<string>
): { story: Story; didReset: boolean } {
  const unvisited = stories.filter((s) => !visited.has(s.id));

  if (unvisited.length === 0) {
    // All stories have been visited — reset the tracker and pick from the full list.
    visited.clear();
    const story = stories[Math.floor(Math.random() * stories.length)];
    return { story, didReset: true };
  }

  const story = unvisited[Math.floor(Math.random() * unvisited.length)];
  return { story, didReset: false };
}

/**
 * Ease-out cubic: maps linear t ∈ [0,1] to a value that decelerates towards 1.
 * eased = 1 - (1 - t)^3
 */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Build the sequence of RoamFrame keyframes for the animation from
 * the current projection rotation to the target destination.
 * Uses geoInterpolate for great-circle intermediate waypoints and
 * an ease-out cubic curve for time→progress mapping.
 *
 * The camera pans (rotation interpolation) and zooms (scale interpolation)
 * simultaneously: it eases from `fromScale` down toward a mid-flight dip and
 * then up to `targetScale` so the destination snaps into a locked chart view.
 * Defaults (1 → 1) reproduce the exact legacy zoom-dip curve.
 *
 * Requirements: 4.2, 4.3, 4.4
 */
export function buildRoamFrames(
  fromRotation: [number, number, number],
  toCoordinates: Coordinate,
  durationMs: number,
  fps: number,
  fromScale = 1.0,
  targetScale = 1.0
): RoamFrame[] {
  const totalFrames = Math.max(2, Math.round((durationMs / 1000) * fps));

  // fromRotation is [-lng, -lat, gamma], so the source lon/lat is:
  const fromLng = -fromRotation[0];
  const fromLat = -fromRotation[1];
  const toLng = toCoordinates.lng;
  const toLat = toCoordinates.lat;

  // geoInterpolate takes [lng, lat] pairs and returns great-circle interpolant.
  const interpolate = geoInterpolate([fromLng, fromLat], [toLng, toLat]);

  const frames: RoamFrame[] = [];

  for (let i = 0; i < totalFrames; i++) {
    // Linear t for this frame; last frame is always exactly 1.
    const linearT = i === totalFrames - 1 ? 1.0 : i / (totalFrames - 1);
    const easedT = easeOutCubic(linearT);

    // Interpolate the geographic position along the great circle.
    const [lng, lat] = interpolate(easedT);
    // Gamma stays 0 so the NaturalEarth1 chart remains crisp and upright.
    const rotation: [number, number, number] = [-lng, -lat, 0];

    // Smooth zoom: lerp fromScale → targetScale, minus a mid-flight dip so the
    // camera pulls back while travelling and pushes in for the target lock.
    // With defaults this is exactly 1 - 0.1 * 4 * t * (1 - t).
    const baseScale = fromScale + (targetScale - fromScale) * easedT;
    const dip = 0.1 * 4 * linearT * (1 - linearT);
    const scale = Math.max(0.5, baseScale - dip);

    frames.push({ rotation, scale, t: linearT });
  }

  return frames;
}

/**
 * Initial compass bearing from `from` to `to`, in degrees [0, 360).
 * Pure great-circle math — no DOM, no network.
 */
export function computeBearing(from: Coordinate, to: Coordinate): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** 16-wind compass point for a bearing in degrees. */
export function bearingToCompassPoint(bearing: number): string {
  const points = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ];
  const normalized = ((bearing % 360) + 360) % 360;
  return points[Math.round(normalized / 22.5) % 16];
}

/**
 * Deterministic display category derived from the story id (offline, zero AI).
 * Evenly spreads the atlas across Myth / Folklore / Origin.
 */
export function getStoryCategory(story: { id: string }): StoryCategory {
  const categories: StoryCategory[] = ['Myth', 'Folklore', 'Origin'];
  let hash = 0;
  for (let i = 0; i < story.id.length; i++) {
    hash = (hash * 31 + story.id.charCodeAt(i)) >>> 0;
  }
  return categories[hash % categories.length];
}

/** Human-readable exact coordinates, e.g. "1.4300° S · 121.4456° E". */
export function formatCoordinates(coord: Coordinate): string {
  const latHemi = coord.lat >= 0 ? 'N' : 'S';
  const lngHemi = coord.lng >= 0 ? 'E' : 'W';
  return (
    `${Math.abs(coord.lat).toFixed(4)}° ${latHemi} · ` +
    `${Math.abs(coord.lng).toFixed(4)}° ${lngHemi}`
  );
}

/**
 * Pick `count` distinct candidate hop coordinates from the story list,
 * excluding the final target. Drawn as the glowing trajectory arc.
 * Pure apart from Math.random (same convention as selectNextDestination).
 */
export function buildCandidateHops(
  stories: Story[],
  excludeId: string,
  count: number = TRAIL_HOP_COUNT
): Coordinate[] {
  const pool = stories.filter((s) => s.id !== excludeId);
  const hops: Coordinate[] = [];
  const used = new Set<string>();
  const target = Math.min(count, pool.length);
  let guard = 0;
  while (hops.length < target && guard < pool.length * 4 + 8) {
    guard += 1;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (used.has(pick.id)) continue;
    used.add(pick.id);
    hops.push(pick.coordinates);
  }
  return hops;
}

/** Equirectangular distance approximation (good enough for nearest-region). */
function approxDistance(a: Coordinate, b: Coordinate): number {
  const dLat = a.lat - b.lat;
  const dLng = a.lng - b.lng;
  return dLat * dLat + dLng * dLng;
}

/**
 * Build the haunted scan sequence: distinct random story ids that ignite in
 * turn, always ending on the chosen destination. Combine with an ease-out
 * time mapping (see useRoaming) so ignitions start rapid and decelerate.
 * Pure apart from Math.random (same convention as selectNextDestination).
 */
export function buildScanSequence(
  stories: Story[],
  targetId: string,
  count: number = SCAN_STEP_COUNT
): string[] {
  const pool = stories.map((s) => s.id).filter((id) => id !== targetId);
  // Fisher–Yates shuffle of a copy — never mutates the caller's list.
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const intermediates = shuffled.slice(0, Math.max(0, count - 1));
  return [...intermediates, targetId];
}

/** Cubic ease-in-out: slow start, fast middle, slow settle (camera moves). */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Camera that centres projected point [x, y] in the viewport at zoom k:
 * tx = width/2 - x*k, ty = height/2 - y*k.
 */
export function computeCameraTransform(
  viewport: CameraViewport,
  point: [number, number],
  k: number = TARGET_ZOOM_K
): CameraTransform {
  return {
    tx: viewport.width / 2 - point[0] * k,
    ty: viewport.height / 2 - point[1] * k,
    k,
  };
}

/** Interpolate (tx, ty, k) with cubic ease-in-out applied to t. */
export function interpolateCamera(
  from: CameraTransform,
  to: CameraTransform,
  t: number
): CameraTransform {
  const e = easeInOutCubic(Math.min(1, Math.max(0, t)));
  return {
    tx: from.tx + (to.tx - from.tx) * e,
    ty: from.ty + (to.ty - from.ty) * e,
    k: from.k + (to.k - from.k) * e,
  };
}

/** Nearest story to a coordinate — feeds the telemetry HUD region readout. */
export function findNearestStory(stories: Story[], coord: Coordinate): Story {
  let best = stories[0];
  let bestDist = Infinity;
  for (const story of stories) {
    const d = approxDistance(story.coordinates, coord);
    if (d < bestDist) {
      bestDist = d;
      best = story;
    }
  }
  return best;
}
