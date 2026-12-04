import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraTransform, CameraViewport, Coordinate } from '../../types';
import {
  IDENTITY_CAMERA,
  TARGET_ZOOM_K,
  CAMERA_ZOOM_DURATION_MS,
  CAMERA_RESET_DURATION_MS,
  computeCameraTransform,
  interpolateCamera,
} from '../../utils/roaming';

interface UseMapCameraArgs {
  /** Destination to centre on, or null for the full-world identity view. */
  focus: Coordinate | null;
  viewport: CameraViewport;
  project: (coord: Coordinate) => [number, number] | null;
  /** Fired once when a focus (zoom-in) animation settles on the target. */
  onZoomComplete?: () => void;
}

/**
 * SVG camera rig: smooth requestAnimationFrame cubic ease-in-out
 * interpolation of (tx, ty, k). The geographic projection is never
 * touched — only this transform moves. k=1/tx=0/ty=0 is the full world.
 */
export function useMapCamera({
  focus,
  viewport,
  project,
  onZoomComplete,
}: UseMapCameraArgs) {
  const [camera, setCamera] = useState<CameraTransform>(IDENTITY_CAMERA);
  const cameraRef = useRef<CameraTransform>(IDENTITY_CAMERA);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const onZoomCompleteRef = useRef(onZoomComplete);
  useEffect(() => {
    onZoomCompleteRef.current = onZoomComplete;
  }, [onZoomComplete]);

  const cancel = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startRef.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const animateTo = useCallback(
    (to: CameraTransform, durationMs: number, notify: boolean) => {
      cancel();
      const from = cameraRef.current;
      if (durationMs <= 0) {
        cameraRef.current = to;
        setCamera(to);
        if (notify) onZoomCompleteRef.current?.();
        return;
      }
      const step = (now: number) => {
        if (startRef.current === null) startRef.current = now;
        const t = Math.min(1, (now - startRef.current) / durationMs);
        const next = interpolateCamera(from, to, t);
        cameraRef.current = next;
        setCamera(next);
        if (t >= 1) {
          rafRef.current = null;
          startRef.current = null;
          if (notify) onZoomCompleteRef.current?.();
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [cancel]
  );

  // React to focus / viewport changes: zoom in, zoom out, or re-centre.
  const focusKey = focus ? `${focus.lat},${focus.lng}` : 'identity';
  const handledRef = useRef<string>('');
  useEffect(() => {
    const key = `${focusKey}|${viewport.width}x${viewport.height}`;
    if (handledRef.current === key) return;
    const isResizeOnly =
      handledRef.current.split('|')[0] === focusKey && handledRef.current !== '';
    handledRef.current = key;

    if (!focus) {
      if (cameraRef.current.k === 1 && cameraRef.current.tx === 0) return;
      animateTo(IDENTITY_CAMERA, CAMERA_RESET_DURATION_MS, false);
      return;
    }
    const point = project(focus);
    if (!point) {
      if (!isResizeOnly) onZoomCompleteRef.current?.();
      return;
    }
    const target = computeCameraTransform(viewport, point, TARGET_ZOOM_K);
    if (isResizeOnly) {
      // Keep the locked target centred after a resize — snap, don't replay.
      cancel();
      cameraRef.current = target;
      setCamera(target);
      return;
    }
    animateTo(target, CAMERA_ZOOM_DURATION_MS, true);
  }, [focus, focusKey, viewport, project, animateTo, cancel]);

  return { camera, isIdentity: camera.k === 1 && camera.tx === 0 && camera.ty === 0 };
}
