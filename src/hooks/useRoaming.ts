import { useState, useRef, useCallback, useEffect } from 'react';
import type { Story, RoamTelemetry, Coordinate } from '../types';
import {
  buildCandidateHops,
  buildScanSequence,
  computeBearing,
  bearingToCompassPoint,
  SCAN_DURATION_MS,
} from '../utils/roaming';

/** Ease-out cubic — scan ignitions decelerate as progress approaches 1. */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export interface StartRoamOptions {
  /** Run the dot-illumination scan (default) or jump straight to lock. */
  scan?: boolean;
}

export interface RoamingControls {
  startRoam: (destination: Story, options?: StartRoamOptions) => void;
  /** @deprecated Static [0,0,0] — projection never rotates anymore. */
  currentRotation: [number, number, number];
  /** @deprecated Static 1 — zoom now lives in the SVG camera group. */
  currentScale: number;
  isAnimating: boolean;
  /** Candidate-hop trail (scan coordinates) + final target appended. */
  trail: Coordinate[];
  /** Live per-frame telemetry for the HUD + compass. */
  telemetry: RoamTelemetry;
  /** Destination of the in-flight (or just completed) roam. */
  target: Story | null;
  /** Ordered dot ids ignited during the spirit-board scan. */
  scanSequence: string[];
  /** Dot id flickering right now (last entry = target on lock). */
  activeScanId: string | null;
}

const INITIAL_TELEMETRY: RoamTelemetry = {
  lat: 0,
  lng: 0,
  bearing: 0,
  compassPoint: 'N',
  regionName: '',
};

const STATIC_ROTATION: [number, number, number] = [0, 0, 0];

/**
 * Scan engine: while the camera holds the full world (k=1), random story
 * dots ignite in sequence, decelerating onto the destination. Completion
 * (onComplete) means "scan finished — start the camera zoom"; the map
 * camera itself is animated by WorldMap/useMapCamera, never by rotating
 * or rescaling the geographic projection.
 */
export function useRoaming(
  onComplete: () => void,
  stories: Story[] = []
): RoamingControls {
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [trail, setTrail] = useState<Coordinate[]>([]);
  const [telemetry, setTelemetry] = useState<RoamTelemetry>(INITIAL_TELEMETRY);
  const [target, setTarget] = useState<Story | null>(null);
  const [scanSequence, setScanSequence] = useState<string[]>([]);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);

  const storiesRef = useRef<Story[]>(stories);
  useEffect(() => {
    storiesRef.current = stories;
  }, [stories]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const rafIdRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const cancelRaf = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  useEffect(() => cancelRaf, [cancelRaf]);

  const finish = useCallback((destination: Story) => {
    setActiveScanId(destination.id);
    setTelemetry({
      lat: destination.coordinates.lat,
      lng: destination.coordinates.lng,
      bearing: 0,
      compassPoint: 'N',
      regionName: destination.locationName,
    });
    setIsAnimating(false);
    rafIdRef.current = null;
    startTimeRef.current = null;
    onCompleteRef.current();
  }, []);

  const startRoam = useCallback(
    (destination: Story, options?: StartRoamOptions) => {
      cancelRaf();
      const pool = storiesRef.current;
      const sequence = buildScanSequence(pool, destination.id);
      setScanSequence(sequence);
      setTarget(destination);

      // Trail = coordinates the scan jumps across, target appended last.
      const byId = new Map(pool.map((s) => [s.id, s]));
      const scanCoords = sequence
        .map((id) => byId.get(id)?.coordinates)
        .filter((c): c is Coordinate => c !== undefined);
      setTrail(
        scanCoords.length > 0
          ? scanCoords
          : [...buildCandidateHops(pool, destination.id), destination.coordinates]
      );

      if (options?.scan === false) {
        // Direct dot lock — no scan, zoom starts immediately.
        setActiveScanId(destination.id);
        setIsAnimating(false);
        onCompleteRef.current();
        return;
      }

      setIsAnimating(true);
      setActiveScanId(sequence[0] ?? destination.id);

      const tick = (now: number) => {
        if (startTimeRef.current === null) startTimeRef.current = now;
        const progress = Math.min(1, (now - startTimeRef.current) / SCAN_DURATION_MS);

        // Ignite current dot: ease-out => rapid early, lingering late.
        const idx =
          sequence.length > 0
            ? Math.min(
                sequence.length - 1,
                Math.floor(easeOutCubic(progress) * sequence.length)
              )
            : 0;
        const litId = sequence[idx] ?? destination.id;
        setActiveScanId(litId);

        const lit = byId.get(litId) ?? destination;
        const bearing = computeBearing(lit.coordinates, destination.coordinates);
        setTelemetry({
          lat: lit.coordinates.lat,
          lng: lit.coordinates.lng,
          bearing,
          compassPoint: bearingToCompassPoint(bearing),
          regionName: lit.locationName,
        });

        if (progress >= 1) {
          finish(destination);
          return;
        }
        rafIdRef.current = requestAnimationFrame(tick);
      };
      rafIdRef.current = requestAnimationFrame(tick);
    },
    [cancelRaf, finish]
  );

  return {
    startRoam,
    currentRotation: STATIC_ROTATION,
    currentScale: 1,
    isAnimating,
    trail,
    telemetry,
    target,
    scanSequence,
    activeScanId,
  };
}
