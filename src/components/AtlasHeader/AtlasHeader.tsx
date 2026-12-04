import type { Language } from '../../utils/i18n';
import { t } from '../../utils/i18n';
import styles from './AtlasHeader.module.css';

interface AtlasHeaderProps {
  discovered: number;
  total: number;
  logOpen: boolean;
  onToggleLog: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

/** Minimal chart header: title, EN|ID switcher, counter, log toggle. */
export default function AtlasHeader({
  discovered,
  total,
  logOpen,
  onToggleLog,
  language,
  onLanguageChange,
}: AtlasHeaderProps) {
  const strings = t(language);
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>
        <span className={styles.titleStrong}>La Galigo</span>
        <span className={styles.titleSep} aria-hidden="true">
          {' — '}
        </span>
        <span className={styles.titleSub}>{strings.atlasSubtitle}</span>
      </h1>
      <div className={styles.controls}>
        <div
          className={styles.langToggle}
          role="group"
          aria-label="Language / Bahasa"
        >
          {(['en', 'id'] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              className={
                language === lang ? styles.langActive : styles.langButton
              }
              onClick={() => onLanguageChange(lang)}
              aria-pressed={language === lang}
              data-testid={`language-${lang}`}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>
        <span
          className={styles.counter}
          title={strings.discoveredTitle(discovered, total)}
        >
          <span aria-hidden="true">◈ </span>
          {discovered} / {total}
        </span>
        <button
          type="button"
          className={styles.toggle}
          onClick={onToggleLog}
          aria-expanded={logOpen}
          aria-controls="voyage-log"
        >
          {logOpen ? strings.closeLog : strings.voyageLog}
        </button>
      </div>
    </header>
  );
}
