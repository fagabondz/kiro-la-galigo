import { t, useLanguage } from '../../utils/i18n';
import styles from './ExploreButton.module.css';

interface ExploreButtonProps {
  disabled: boolean;
  onClick: () => void;
}

/**
 * ExploreButton — monochrome astrolabe/compass trigger centred over the
 * Atlas. Disabled during animation (Requirement 4.5). Space/Enter works
 * via the global keyboard shortcut.
 */
export default function ExploreButton({ disabled, onClick }: ExploreButtonProps) {
  const strings = t(useLanguage());
  return (
    <button
      className={styles.button}
      disabled={disabled}
      onClick={onClick}
      aria-label={strings.exploreAria}
    >
      <span className={styles.ring} aria-hidden="true" />
      <span className={styles.reticle} data-corner="tl" aria-hidden="true" />
      <span className={styles.reticle} data-corner="tr" aria-hidden="true" />
      <span className={styles.reticle} data-corner="bl" aria-hidden="true" />
      <span className={styles.reticle} data-corner="br" aria-hidden="true" />
      <span className={styles.diamond} aria-hidden="true" />
      <span className={styles.label}>{strings.explore}</span>
      <span className={styles.hint}>{strings.exploreHint}</span>
    </button>
  );
}
