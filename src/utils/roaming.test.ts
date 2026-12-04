import { describe, it, expect } from 'vitest';
import type { Story } from '../types';
import {
  selectNextDestination,
  buildRoamFrames,
  computeBearing,
  bearingToCompassPoint,
  getStoryCategory,
  formatCoordinates,
  buildCandidateHops,
  buildScanSequence,
  findNearestStory,
  TARGET_LOCK_SCALE,
  TARGET_ZOOM_K,
  IDENTITY_CAMERA,
  easeInOutCubic,
  computeCameraTransform,
  interpolateCamera,
} from './roaming';

function makeStory(id: string, lat = 0, lng = 0): Story {
  return {
    id,
    locationName: `Place ${id}`,
    continent: 'Asia',
    coordinates: { lat, lng },
    storyText: `Story of ${id}.`,
  };
}

describe('selectNextDestination', () => {
  it('never returns a visited story while unvisited ones remain', () => {
    const stories = [makeStory('a'), makeStory('b'), makeStory('c')];
    const visited = new Set(['a', 'b']);
    for (let i = 0; i < 20; i++) {
      const { story, didReset } = selectNextDestination(stories, visited);
      expect(story.id).toBe('c');
      expect(didReset).toBe(false);
    }
  });

  it('resets the tracker with didReset=true once everything is visited', () => {
    const stories = [makeStory('a'), makeStory('b')];
    const visited = new Set(['a', 'b']);
    const { story, didReset } = selectNextDestination(stories, visited);
    expect(didReset).toBe(true);
    expect(visited.size).toBe(0);
    expect(['a', 'b']).toContain(story.id);
  });
});

describe('buildRoamFrames', () => {
  it('ends at t=1 with strictly increasing t values', () => {
    const frames = buildRoamFrames([0, 0, 0], { lat: 10, lng: 20 }, 2000, 60);
    expect(frames.length).toBeGreaterThan(1);
    expect(frames[frames.length - 1].t).toBe(1.0);
    for (let i = 1; i < frames.length; i++) {
      expect(frames[i].t).toBeGreaterThan(frames[i - 1].t);
    }
  });

  it('keeps gamma at 0 so the chart stays upright', () => {
    const frames = buildRoamFrames([10, -20, 0], { lat: -30, lng: 40 }, 1000, 30);
    for (const f of frames) expect(f.rotation[2]).toBe(0);
  });

  it('preserves the legacy zoom-dip curve with default scales', () => {
    const frames = buildRoamFrames([0, 0, 0], { lat: 5, lng: 5 }, 1000, 60);
    expect(frames[0].scale).toBeCloseTo(1.0, 10);
    expect(frames[frames.length - 1].scale).toBeCloseTo(1.0, 10);
    const mid = frames[Math.floor(frames.length / 2)];
    expect(mid.scale).toBeLessThan(1.0);
  });

  it('interpolates fromScale to targetScale for the target lock', () => {
    const frames = buildRoamFrames(
      [0, 0, 0],
      { lat: 5, lng: 5 },
      1000,
      60,
      1.0,
      TARGET_LOCK_SCALE
    );
    expect(frames[0].scale).toBeCloseTo(1.0, 10);
    expect(frames[frames.length - 1].scale).toBeCloseTo(TARGET_LOCK_SCALE, 10);
  });
});

describe('computeBearing / bearingToCompassPoint', () => {
  it('computes cardinal bearings', () => {
    const origin = { lat: 0, lng: 0 };
    expect(computeBearing(origin, { lat: 10, lng: 0 })).toBeCloseTo(0, 5);
    expect(computeBearing(origin, { lat: 0, lng: 90 })).toBeCloseTo(90, 5);
    expect(computeBearing(origin, { lat: -10, lng: 0 })).toBeCloseTo(180, 5);
    expect(computeBearing(origin, { lat: 0, lng: -90 })).toBeCloseTo(270, 5);
  });

  it('maps bearings to 16-wind compass points', () => {
    expect(bearingToCompassPoint(0)).toBe('N');
    expect(bearingToCompassPoint(90)).toBe('E');
    expect(bearingToCompassPoint(180)).toBe('S');
    expect(bearingToCompassPoint(270)).toBe('W');
    expect(bearingToCompassPoint(45)).toBe('NE');
    expect(bearingToCompassPoint(360)).toBe('N');
  });
});

describe('getStoryCategory', () => {
  it('returns a valid category deterministically', () => {
    const first = getStoryCategory({ id: 'sulawesi-lagaligo' });
    expect(['Myth', 'Folklore', 'Origin']).toContain(first);
    expect(getStoryCategory({ id: 'sulawesi-lagaligo' })).toBe(first);
  });

  it('spreads ids across all three categories', () => {
    const seen = new Set(
      Array.from({ length: 30 }, (_, i) => getStoryCategory({ id: `story-${i}` }))
    );
    expect(seen.size).toBe(3);
  });
});

describe('formatCoordinates', () => {
  it('formats exact coordinates with hemispheres', () => {
    expect(formatCoordinates({ lat: -1.43, lng: 121.4456 })).toBe(
      '1.4300° S · 121.4456° E'
    );
    expect(formatCoordinates({ lat: 51.5, lng: -0.125 })).toBe(
      '51.5000° N · 0.1250° W'
    );
  });
});

describe('buildCandidateHops', () => {
  it('returns distinct hops excluding the target', () => {
    const stories = Array.from({ length: 10 }, (_, i) =>
      makeStory(`s${i}`, i, i * 2)
    );
    const hops = buildCandidateHops(stories, 's0', 6);
    expect(hops).toHaveLength(6);
    const target = stories[0].coordinates;
    for (const hop of hops) {
      expect(hop).not.toEqual(target);
    }
    const keys = new Set(hops.map((h) => `${h.lat},${h.lng}`));
    expect(keys.size).toBe(hops.length);
  });

  it('caps at the available pool size', () => {
    const stories = [makeStory('a'), makeStory('b')];
    expect(buildCandidateHops(stories, 'a', 6)).toHaveLength(1);
  });
});

describe('buildScanSequence', () => {
  it('ends on the target with distinct intermediates', () => {
    const stories = Array.from({ length: 20 }, (_, i) => makeStory(`s${i}`));
    for (let run = 0; run < 20; run++) {
      const seq = buildScanSequence(stories, 's7', 14);
      expect(seq[seq.length - 1]).toBe('s7');
      expect(new Set(seq).size).toBe(seq.length);
      expect(seq.length).toBe(14);
    }
  });

  it('caps at the available stories and handles a single story', () => {
    const stories = [makeStory('a'), makeStory('b')];
    expect(buildScanSequence(stories, 'a', 14)).toEqual(['b', 'a']);
    expect(buildScanSequence([makeStory('only')], 'only')).toEqual(['only']);
  });
});

describe('camera helpers (static projection, SVG camera only)', () => {
  it('centres the target point with tx = w/2 - x*k, ty = h/2 - y*k at k=3.2', () => {
    expect(TARGET_ZOOM_K).toBe(3.2);
    const cam = computeCameraTransform({ width: 800, height: 500 }, [100, 50]);
    expect(cam.k).toBe(3.2);
    expect(cam.tx).toBeCloseTo(800 / 2 - 100 * 3.2, 10);
    expect(cam.ty).toBeCloseTo(500 / 2 - 50 * 3.2, 10);
  });

  it('identity camera is the full-world reset state', () => {
    expect(IDENTITY_CAMERA).toEqual({ tx: 0, ty: 0, k: 1 });
    expect(interpolateCamera(IDENTITY_CAMERA, IDENTITY_CAMERA, 0.5)).toEqual(
      IDENTITY_CAMERA
    );
  });

  it('easeInOutCubic is symmetric and interpolateCamera eases mid-flight', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 10);
    const target = computeCameraTransform({ width: 800, height: 500 }, [200, 100]);
    const mid = interpolateCamera(IDENTITY_CAMERA, target, 0.5);
    expect(mid.k).toBeCloseTo(1 + (3.2 - 1) * 0.5, 10);
    const end = interpolateCamera(IDENTITY_CAMERA, target, 1);
    expect(end).toEqual(target);
  });
});

describe('findNearestStory', () => {
  it('picks the geographically nearest story', () => {
    const stories = [
      makeStory('far', 60, 60),
      makeStory('near', 1, 1),
      makeStory('mid', 20, 20),
    ];
    expect(findNearestStory(stories, { lat: 0, lng: 0 }).id).toBe('near');
  });
});
