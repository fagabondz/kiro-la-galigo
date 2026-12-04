import { describe, it, expect } from 'vitest';
import { quadraticArcPath } from './cartography';

describe('quadraticArcPath (projected 2D arcs, no spherical streaks)', () => {
  it('returns empty for fewer than two points', () => {
    expect(quadraticArcPath([])).toBe('');
    expect(quadraticArcPath([[10, 20]])).toBe('');
  });

  it('builds M + quadratic Bezier segments through projected points', () => {
    const d = quadraticArcPath([
      [0, 0],
      [100, 40],
      [220, 10],
    ]);
    expect(d.startsWith('M 0 0')).toBe(true);
    expect(d.match(/Q/g)).toHaveLength(2);
    expect(d).toContain('100 40');
    expect(d).toContain('220 10');
    // No straight-line or spherical path commands that streak across screen.
    expect(d).not.toContain(' L ');
  });

  it('keeps control points near the segment (bounded bulge)', () => {
    const d = quadraticArcPath([
      [0, 250],
      [800, 250],
    ]);
    const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    // Control point coords are numbers 3 and 4 — bulge capped at 56 units.
    expect(Math.abs(nums[3] - 250)).toBeLessThanOrEqual(56.01);
  });
});
