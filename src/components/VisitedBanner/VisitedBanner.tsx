import { t, useLanguage } from '../../utils/i18n';
import styles from './VisitedBanner.module.css';

/** Toast shown for 3 s when the tracker resets after a full voyage cycle. */
export default function VisitedBanner() {
  const strings = t(useLanguage());
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="visited-banner"
      className={styles.banner}
    >
      {strings.bannerReset}
    </div>
  );
}
