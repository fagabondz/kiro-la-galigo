/**
 * LontaraAccents — decorative SVG rhombus/diamond motifs at viewport corners.
 *
 * Rendered as an SVG <g> inside WorldMap's <svg>. Uses nested <svg> anchors
 * with percentage-based positions so the accents stay pinned to corners
 * regardless of the outer viewBox size. All offsets are unitless SVG user
 * units (no pixel literals) to honor the relative-units-only rule.
 *
 * Also exports LontaraDivider, an HTML geometric divider for the manuscript.
 *
 * Requirements: 1.4
 */

import styles from './LontaraAccents.module.css';

interface LontaraAccentsProps {
  className?: string;
}

/**
 * Build the SVG polygon `points` string for a rhombus centred at (cx, cy)
 * with half-widths rx (horizontal) and ry (vertical).
 */
function rhombusPoints(cx: number, cy: number, rx: number, ry: number): string {
  return [
    `${cx},${cy - ry}`, // top
    `${cx + rx},${cy}`, // right
    `${cx},${cy + ry}`, // bottom
    `${cx - rx},${cy}`, // left
  ].join(' ');
}

/** Configuration for each corner accent */
interface CornerConfig {
  /** SVG `x` of the nested anchor <svg> as a percentage string */
  x: string;
  /** SVG `y` of the nested anchor <svg> as a percentage string */
  y: string;
  /** Centre of the diamond within the 60×60 local coordinate space */
  cx: number;
  cy: number;
}

const CORNERS: CornerConfig[] = [
  { x: '0%', y: '0%', cx: 30, cy: 30 }, // top-left
  { x: '100%', y: '0%', cx: 30, cy: 30 }, // top-right
  { x: '0%', y: '100%', cx: 30, cy: 30 }, // bottom-left
  { x: '100%', y: '100%', cx: 30, cy: 30 }, // bottom-right
];

/**
 * Unitless offsets shifting each 60×60 anchor box inward so the diamond
 * centre lands ~30 units from the corner edges.
 */
const ANCHOR_OFFSETS: Array<[number, number]> = [
  [0, 0], // top-left
  [-60, 0], // top-right
  [0, -60], // bottom-left
  [-60, -60], // bottom-right
];

export default function LontaraAccents({ className }: LontaraAccentsProps) {
  return (
    <g className={className} aria-hidden="true">
      {CORNERS.map((corner, i) => {
        const [ox, oy] = ANCHOR_OFFSETS[i];
        const { cx, cy } = corner;

        // Outer diamond: half-widths 20×14
        const outerPoints = rhombusPoints(cx, cy, 20, 14);
        // Inner diamond: half-widths 12×8 — concentric, slightly smaller
        const innerPoints = rhombusPoints(cx, cy, 12, 8);

        return (
          <svg
            key={i}
            x={corner.x}
            y={corner.y}
            width={60}
            height={60}
            viewBox="0 0 60 60"
            overflow="visible"
          >
            <g transform={`translate(${ox} ${oy})`}>
              <polygon className={styles.diamond} points={outerPoints} />
              <polygon className={styles.diamondInner} points={innerPoints} />
            </g>
          </svg>
        );
      })}
    </g>
  );
}

/** Horizontal hairline divider with a central Lontara diamond (HTML). */
export function LontaraDivider({ className }: { className?: string }) {
  const classes = [styles.divider, className].filter(Boolean).join(' ');
  return (
    <div className={classes} aria-hidden="true">
      <span className={styles.dividerLine} />
      <span className={styles.dividerDiamond} />
      <span className={styles.dividerLine} />
    </div>
  );
}
