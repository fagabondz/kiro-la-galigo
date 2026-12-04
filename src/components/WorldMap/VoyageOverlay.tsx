import styles from './WorldMap.module.css';

interface VoyageOverlayProps {
  /** Projected-2D quadratic Bezier path for visited voyage arcs (or null). */
  voyageD: string | null;
  /** Projected-2D quadratic Bezier path for the scan trajectory (or null). */
  trailD: string | null;
  /** Pre-projected hop points along the trajectory. */
  trailPoints: Array<[number, number]>;
  roaming: boolean;
  /** Current camera k — hop dots inverse-scale (1/k) to stay sharp. */
  cameraScale?: number;
}

/**
 * Faint Bezier voyage arcs between visited locations plus the glowing
 * scan trajectory. All paths are projected 2D — never spherical lines.
 */
export default function VoyageOverlay({
  voyageD,
  trailD,
  trailPoints,
  roaming,
  cameraScale = 1,
}: VoyageOverlayProps) {
  const inverse = cameraScale > 0 ? 1 / cameraScale : 1;
  return (
    <g className={styles.voyageOverlay} aria-hidden="true">
      {voyageD && (
        <path
          className={styles.voyageLine}
          d={voyageD}
          data-testid="voyage-line"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {roaming && trailD && (
        <path
          className={styles.trajectory}
          d={trailD}
          data-testid="roam-trajectory"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {roaming &&
        trailPoints.map(([x, y], i) => (
          <circle
            key={i}
            className={i === trailPoints.length - 1 ? styles.hopTarget : styles.hopDot}
            cx={x}
            cy={y}
            r={(i === trailPoints.length - 1 ? 4 : 2.2) * inverse}
            vectorEffect="non-scaling-stroke"
          />
        ))}
    </g>
  );
}
