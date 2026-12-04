import type { RoamTelemetry } from '../../types';
import { t, useLanguage } from '../../utils/i18n';
import styles from './TelemetryHUD.module.css';

interface TelemetryHUDProps {
  visible: boolean;
  /** True during the 1 s target-lock pause — snaps the lock readout on. */
  locking: boolean;
  telemetry: RoamTelemetry;
  targetName: string;
}

function formatTick(value: number, width: number): string {
  const sign = value >= 0 ? '+' : '−';
  return `${sign}${Math.abs(value).toFixed(4).padStart(width, '0')}°`;
}

/**
 * Minimalist telemetry HUD: ticking coordinates, region name and compass
 * bearing while roaming, then a sharp target-lock pulse on arrival.
 * Not a live region — the 60 fps ticking would spam screen readers.
 */
export default function TelemetryHUD({
  visible,
  locking,
  telemetry,
  targetName,
}: TelemetryHUDProps) {
  const strings = t(useLanguage());
  if (!visible) return null;

  return (
    <section className={styles.hud} aria-label="Voyage telemetry">
      {locking ? (
        <p className={styles.lock} data-testid="target-lock">
          <span className={styles.lockSigil} aria-hidden="true">
            ◉
          </span>{' '}
          {strings.targetLock} — {targetName}
        </p>
      ) : (
        <>
          <p className={styles.row} data-testid="telemetry-coords">
            <span>
              LAT <span className={styles.tick}>{formatTick(telemetry.lat, 7)}</span>
            </span>
            <span>
              LNG <span className={styles.tick}>{formatTick(telemetry.lng, 8)}</span>
            </span>
          </p>
          <p className={styles.row} data-testid="telemetry-region">
            <span className={styles.dim}>{strings.region}</span>{' '}
            {telemetry.regionName || '···'}
          </p>
          <p className={styles.row} data-testid="telemetry-bearing">
            <span className={styles.dim}>{strings.bearing}</span>{' '}
            <span
              className={styles.needle}
              aria-hidden="true"
              style={{ transform: `rotate(${telemetry.bearing}deg)` }}
            >
              ↑
            </span>{' '}
            {telemetry.bearing.toFixed(1)}° {telemetry.compassPoint}
          </p>
        </>
      )}
    </section>
  );
}
