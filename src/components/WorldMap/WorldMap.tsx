/**
 * WorldMap — inline SVG world map (D3-Geo + TopoJSON).
 *
 * The geographic projection is STATIC and upright:
 * geoNaturalEarth1().rotate([0, 0, 0]).fitExtent(...) driven only by
 * ResizeObserver size. It is never rotated or rescaled for roaming —
 * all motion lives in a single SVG camera group
 * <g transform="translate(tx, ty) scale(k)"> (see useMapCamera).
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  geoNaturalEarth1,
  geoPath,
  geoGraticule,
  GeoPermissibleObjects,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, Objects } from 'topojson-specification';
import topology from 'world-atlas/countries-110m.json';
import type { BeaconDatum, Coordinate } from '../../types';
import LontaraAccents from '../LontaraAccents/LontaraAccents';
import Beacons from './Beacons';
import VoyageOverlay from './VoyageOverlay';
import { parallelCoordinates, quadraticArcPath } from './cartography';
import { useMapCamera } from './useMapCamera';
import styles from './WorldMap.module.css';

const topo = topology as unknown as Topology<Objects<Record<string, never>>>;
const countriesFeature = feature(topo, topo.objects['countries']);

const graticuleGen = geoGraticule();
const graticuleGeometry = graticuleGen() as GeoPermissibleObjects;
const graticuleOutlineGeometry = graticuleGen.outline() as GeoPermissibleObjects;
const equatorGeometry = {
  type: 'LineString',
  coordinates: parallelCoordinates(0),
} as unknown as GeoPermissibleObjects;
const tropicNorthGeometry = {
  type: 'LineString',
  coordinates: parallelCoordinates(23.5),
} as unknown as GeoPermissibleObjects;
const tropicSouthGeometry = {
  type: 'LineString',
  coordinates: parallelCoordinates(-23.5),
} as unknown as GeoPermissibleObjects;

export interface WorldMapProps {
  /**
   * @deprecated Ignored — projection is locked upright at rotate([0,0,0]).
   * Kept optional so legacy callers/tests still compile.
   */
  rotation?: [number, number, number];
  /** @deprecated Ignored — zoom lives in the SVG camera group (focus). */
  scale?: number;
  onReady: () => void;
  /** Story beacons (id + coordinates only — no story text here). */
  beacons?: BeaconDatum[];
  /** Visited coordinates in visiting order, for faint voyage arcs. */
  voyagePath?: Coordinate[];
  /** Scan trail coordinates for the glowing trajectory arcs. */
  trail?: Coordinate[];
  /** True while the scan animation runs (shows the trajectory). */
  roaming?: boolean;
  /** True during the 1 s target-lock pause (shockwave + reticle). */
  locked?: boolean;
  /** Dot id flickering in the scan right now. */
  scanningId?: string | null;
  /** Destination to zoom the camera to (k=3.2); null = full world. */
  focusCoordinate?: Coordinate | null;
  /** Fired once when the camera settles on focusCoordinate. */
  onZoomComplete?: () => void;
  /** Inspect a region's lore by clicking its beacon. */
  onBeaconClick?: (id: string) => void;
  onBeaconHover?: (id: string | null) => void;
}

interface ContainerSize {
  width: number;
  height: number;
}

export default function WorldMap({
  onReady,
  beacons = [],
  voyagePath = [],
  trail = [],
  roaming = false,
  locked = false,
  scanningId = null,
  focusCoordinate = null,
  onZoomComplete,
  onBeaconClick,
  onBeaconHover,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<ContainerSize>({ width: 800, height: 500 });
  const onReadyFiredRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  // ResizeObserver — debounced by one requestAnimationFrame.
  const handleResize = useCallback((entries: ResizeObserverEntry[]) => {
    const entry = entries[0];
    if (!entry) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(handleResize);
    observer.observe(el);
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setSize({ width: rect.width, height: rect.height });
    }
    return () => {
      observer.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [handleResize]);

  useEffect(() => {
    if (!onReadyFiredRef.current) {
      onReadyFiredRef.current = true;
      onReady();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // STATIC upright projection — rotate([0,0,0]) once, fitted to container.
  // Never call .rotate()/.scale() from rotation or roaming state again.
  const { width, height } = size;
  const projection = geoNaturalEarth1()
    .rotate([0, 0, 0])
    .fitExtent(
      [
        [0, 0],
        [width, height],
      ],
      { type: 'Sphere' }
    );
  const pathGen = geoPath(projection);
  const project = useCallback(
    (coord: Coordinate): [number, number] | null => {
      const point = projection([coord.lng, coord.lat]);
      return point ? [point[0], point[1]] : null;
    },
    // Static projection is rebuilt from size only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, height]
  );

  const { camera } = useMapCamera({
    focus: focusCoordinate,
    viewport: size,
    project,
    onZoomComplete,
  });

  // Projected-2D Bezier arcs (no spherical LineString streaks).
  const toPoints = (coords: Coordinate[]): Array<[number, number]> =>
    coords
      .map((c) => project(c))
      .filter((p): p is [number, number] => p !== null);
  const voyageD =
    voyagePath.length >= 2 ? quadraticArcPath(toPoints(voyagePath)) || null : null;
  const showTrail = roaming && trail.length >= 2;
  const trailPoints = showTrail ? toPoints(trail) : [];
  const trailD = showTrail ? quadraticArcPath(trailPoints) || null : null;

  const spherePath = pathGen({ type: 'Sphere' }) ?? '';
  const graticulePath = pathGen(graticuleGeometry) ?? '';
  const graticuleOutlinePath = pathGen(graticuleOutlineGeometry) ?? '';
  const equatorPath = pathGen(equatorGeometry) ?? '';
  const tropicNorthPath = pathGen(tropicNorthGeometry) ?? '';
  const tropicSouthPath = pathGen(tropicSouthGeometry) ?? '';

  return (
    <div ref={containerRef} className={styles.container}>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-label="World map"
        role="img"
      >
        <defs>
          <radialGradient id="lg-vignette" cx="50%" cy="46%" r="75%">
            <stop offset="0%" stopColor="#000" stopOpacity="0" />
            <stop offset="62%" stopColor="#000" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.62" />
          </radialGradient>
        </defs>

        {/* Single SVG camera group — the only thing that ever moves. */}
        <g
          data-testid="map-camera"
          data-k={camera.k}
          data-tx={camera.tx}
          data-ty={camera.ty}
          transform={`translate(${camera.tx} ${camera.ty}) scale(${camera.k})`}
        >
          <path className={styles.sphere} d={spherePath} vectorEffect="non-scaling-stroke" />
          <path className={styles.graticule} d={graticulePath} vectorEffect="non-scaling-stroke" />
          <path className={styles.tropics} d={tropicNorthPath} vectorEffect="non-scaling-stroke" />
          <path className={styles.tropics} d={tropicSouthPath} vectorEffect="non-scaling-stroke" />
          <path className={styles.equator} d={equatorPath} vectorEffect="non-scaling-stroke" />

          {'features' in countriesFeature
            ? countriesFeature.features.map((f, i) => {
                const d = pathGen(f);
                if (!d) return null;
                return (
                  <path
                    key={f.id != null ? String(f.id) : i}
                    className={styles.land}
                    d={d}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })
            : null}

          <path className={styles.graticule} d={graticuleOutlinePath} vectorEffect="non-scaling-stroke" />

          <VoyageOverlay
            voyageD={voyageD}
            trailD={trailD}
            trailPoints={trailPoints}
            roaming={roaming}
            cameraScale={camera.k}
          />

          <Beacons
            beacons={beacons}
            project={project}
            locked={locked}
            scanningId={scanningId}
            cameraScale={camera.k}
            onBeaconClick={onBeaconClick}
            onBeaconHover={onBeaconHover}
          />
        </g>

        {/* Screen-space vignette + Lontara corners (never zoomed). */}
        <rect
          className={styles.vignette}
          x={0}
          y={0}
          width={width}
          height={height}
          fill="url(#lg-vignette)"
        />
        <LontaraAccents />
      </svg>
    </div>
  );
}
