import type { Story } from '../../types';
import {
  localizeStory,
  t,
  translateContinent,
  useLanguage,
} from '../../utils/i18n';
import { LontaraDivider } from '../LontaraAccents/LontaraAccents';
import styles from './VoyageLog.module.css';

interface VoyageLogProps {
  open: boolean;
  /** Visited stories in visiting order. */
  visited: Story[];
  total: number;
  onClose: () => void;
  /** Revisit a discovered region (roams the camera back to it). */
  onSelect?: (id: string) => void;
}

/** Compact toggleable drawer listing discovered regions vs. total. */
export default function VoyageLog({
  open,
  visited,
  total,
  onClose,
  onSelect,
}: VoyageLogProps) {
  const language = useLanguage();
  const strings = t(language);
  if (!open) return null;

  return (
    <aside
      id="voyage-log"
      className={styles.drawer}
      role="complementary"
      aria-label={strings.voyageLog}
    >
      <div className={styles.head}>
        <h2 className={styles.title}>{strings.voyageLog}</h2>
        <span className={styles.count}>
          {visited.length} / {total} {strings.regions}
        </span>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label={strings.closeVoyageLog}
        >
          ✕
        </button>
      </div>

      <LontaraDivider />

      {visited.length === 0 ? (
        <p className={styles.empty}>{strings.voyageLogEmpty}</p>
      ) : (
        <ol className={styles.list}>
          {visited.map((story, index) => {
            const localized = localizeStory(story, language);
            return (
              <li key={story.id} className={styles.item}>
                <button
                  type="button"
                  className={styles.entry}
                  onClick={onSelect ? () => onSelect(story.id) : undefined}
                  disabled={!onSelect}
                  aria-label={`${strings.revisit} ${localized.locationName}`}
                >
                  <span className={styles.index} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className={styles.names}>
                    <span className={styles.name}>{localized.locationName}</span>
                    <span className={styles.continent}>
                      {translateContinent(story.continent, language)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
