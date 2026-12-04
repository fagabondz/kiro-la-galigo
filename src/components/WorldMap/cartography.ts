import type { Coordinate } from '../../types';

/** Longitude/latitude pairs tracing a parallel around the whole globe. */
export function parallelCoordinates(lat: number, step = 3): number[][] {
  const coords: number[][] = [];
  for (let lng = -180; lng <= 180; lng += step) {
    coords.push([lng, lat]);
  }
  return coords;
}

export interface LineGeometry {
  type: 'LineString';
  coordinates: number[][];
}

/** @deprecated Spherical LineString — kept for compat; arcs are used instead. */
export function lineGeometry(coords: Coordinate[]): LineGeometry {
  return {
    type: 'LineString',
    coordinates: coords.map((c) => [c.lng, c.lat]),
  };
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/**
 * Clean projected-2D arc path through [x, y] points: one quadratic Bezier
 * per segment, control point bulged perpendicular to the segment. All
 * geometry lives in projected SVG space, so lines never streak across
 * the screen the way unclipped spherical paths do.
 */
export function quadraticArcPath(points: Array<[number, number]>): string {
  if (points.length < 2) return '';
  let d = `M ${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) continue;
    // Perpendicular unit vector; bulge capped so long arcs stay on-chart.
    const nx = -dy / dist;
    const ny = dx / dist;
    const bulge = Math.min(dist * 0.18, 56);
    const cx = (x1 + x2) / 2 + nx * bulge;
    const cy = (y1 + y2) / 2 + ny * bulge;
    d += ` Q ${fmt(cx)} ${fmt(cy)} ${fmt(x2)} ${fmt(y2)}`;
  }
  return d;
}
