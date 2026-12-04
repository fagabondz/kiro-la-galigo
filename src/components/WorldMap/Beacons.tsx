import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { BeaconDatum, Coordinate } from '../../types';
import { t, useLanguage } from '../../utils/i18n';
import styles from './WorldMap.module.css';

interface BeaconsProps {
  beacons: BeaconDatum[];
  project: (coord: Coordinate) => [number, number] | null;
  /** True during the 1 s target-lock pause — shockwave + reticle show. */
  locked: boolean;
  /** Dot id flickering in the scan right now (or via beacon.illuminated). */
  scanningId?: string | null;
  /** Current camera k — dots are inverse-scaled (1/k) to stay sharp. */
  cameraScale?: number;
  onBeaconClick?: (id: string) => void;
  onBeaconHover?: (id: string | null) => void;
}

/**
 * Mystical ember/sigil nodes for every story location. Unvisited embers
 * pulse; visited embers dim; the scanning ember flickers erratically; the
 * locked ember emits a spectral shockwave inside a crosshair reticle.
 * Hovering reveals the region name; clicking inspects its folklore.
 */
export default function Beacons({
  beacons,
  project,
  locked,
  scanningId = null,
  cameraScale = 1,
  onBeaconClick,
  onBeaconHover,
}: BeaconsProps) {
  const strings = t(useLanguage());
  const inverse = cameraScale > 0 ? 1 / cameraScale : 1;
  const interactive = typeof onBeaconClick === 'function';
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const setHover = (id: string | null) => {
    setHoveredId(id);
    if (onBeaconHover) onBeaconHover(id);
  };

  const onKeyDown = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (interactive) onBeaconClick(id);
    }
  };

  return (
    <g className={styles.beacons} aria-label="Story locations">
      {beacons.map((beacon, index) => {
        const point = project(beacon.coordinates);
        if (!point) return null;
        const [x, y] = point;
        const scanning = beacon.illuminated ?? beacon.id === scanningId;
        const isLocked = beacon.selected && locked;
        const hovered = hoveredId === beacon.id;
        const classes = [
          styles.beacon,
          beacon.visited ? styles.beaconVisited : '',
          beacon.selected ? styles.beaconSelected : '',
          scanning ? styles.beaconScanning : '',
          interactive ? styles.beaconInteractive : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <g
            key={beacon.id}
            className={classes}
            transform={`translate(${x} ${y}) scale(${inverse})`}
            data-inverse-scale={inverse}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={
              interactive
                ? `${strings.inspectLore}: ${beacon.label ?? beacon.id}`
                : undefined
            }
            data-testid={`beacon-${beacon.id}`}
            data-scanning={scanning ? 'true' : undefined}
            onClick={interactive ? () => onBeaconClick(beacon.id) : undefined}
            onKeyDown={interactive ? (e) => onKeyDown(e, beacon.id) : undefined}
            onMouseEnter={() => setHover(beacon.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(beacon.id)}
            onBlur={() => setHover(null)}
          >
            {interactive && (
              <circle className={styles.beaconHit} r={11} vectorEffect="non-scaling-stroke" />
            )}
            {/* Lontara sigil diamond framing every ember. */}
            <polygon
              className={styles.beaconSigil}
              points="0,-7.5 5.5,0 0,7.5 -5.5,0"
              vectorEffect="non-scaling-stroke"
            />
            {!beacon.visited && !scanning && (
              <circle
                className={styles.beaconPulse}
                r={4}
                vectorEffect="non-scaling-stroke"
                style={{ animationDelay: `${(index % 8) * 0.3}s` }}
              />
            )}
            {scanning && (
              <circle className={styles.beaconFlicker} r={6} vectorEffect="non-scaling-stroke" />
            )}
            {isLocked && (
              <>
                <circle className={styles.shockwave} r={7} vectorEffect="non-scaling-stroke" />
                <circle
                  className={styles.shockwaveDelayed}
                  r={7}
                  vectorEffect="non-scaling-stroke"
                  style={{ animationDelay: '0.35s' }}
                />
                <g className={styles.reticle} aria-hidden="true">
                  <line x1={-15} y1={0} x2={-8} y2={0} vectorEffect="non-scaling-stroke" />
                  <line x1={8} y1={0} x2={15} y2={0} vectorEffect="non-scaling-stroke" />
                  <line x1={0} y1={-15} x2={0} y2={-8} vectorEffect="non-scaling-stroke" />
                  <line x1={0} y1={8} x2={0} y2={15} vectorEffect="non-scaling-stroke" />
                  <circle className={styles.reticleRing} r={10} vectorEffect="non-scaling-stroke" />
                </g>
                <circle className={styles.beaconLock} r={5} vectorEffect="non-scaling-stroke" />
              </>
            )}
            <circle
              className={styles.beaconCore}
              r={beacon.selected ? 3.6 : 2.8}
              vectorEffect="non-scaling-stroke"
            />
            {(hovered || scanning) && beacon.label && (
              <text className={styles.beaconLabel} y={-13} textAnchor="middle">
                {beacon.label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
