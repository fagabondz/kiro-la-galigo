import type { Story } from '../../types/index';
import { formatCoordinates, getStoryCategory } from '../../utils/roaming';
import {
  localizeStory,
  t,
  translateCategory,
  translateContinent,
  useLanguage,
} from '../../utils/i18n';
import type { Language } from '../../utils/i18n';
import styles from './NarrativeCard.module.css';

function hasText(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Archival visual: monochrome figure when imageUrl is set, otherwise a
 * compact Lontara-sigil crest with continent + coordinates. Designed to
 * fill its pinned pane (full height on desktop, banner on mobile).
 */
export function ArchivalVisual({
  story,
  language,
}: {
  story: Story;
  language: Language;
}) {
  const strings = t(language);
  const localized = localizeStory(story, language);
  if (hasText(story.imageUrl)) {
    return (
      <figure className={styles.visualFrame}>
        <img
          className={styles.visualImage}
          src={story.imageUrl}
          alt={`${strings.archivalIllustration} ${localized.locationName}`}
          loading="lazy"
        />
        <figcaption className={styles.visualCaption}>
          {strings.archivalVisual} · {localized.locationName}
        </figcaption>
      </figure>
    );
  }
  return (
    <div className={styles.crest} data-testid="archival-crest">
      <span className={styles.crestDiamond} aria-hidden="true" />
      <span className={styles.crestText}>
        <span className={styles.crestContinent}>
          {translateContinent(story.continent, language)}
        </span>
        <span className={styles.crestCoords}>
          {formatCoordinates(story.coordinates)}
        </span>
      </span>
      <span className={styles.crestDiamond} aria-hidden="true" />
    </div>
  );
}

/**
 * Structured dossier: folklore type always resolves (localized manual
 * folkloreType or translated derived category); origin era, omen, and
 * extended lore appear only when authored.
 */
export default function DossierSections({ story }: { story: Story }) {
  const language = useLanguage();
  const strings = t(language);
  const localized = localizeStory(story, language);
  const lore = localized.extendedLore?.filter((p) => p.trim().length > 0) ?? [];
  const typeLabel = hasText(localized.folkloreType)
    ? (localized.folkloreType as string)
    : translateCategory(getStoryCategory(story), language);

  return (
    <div className={styles.dossier}>
      <dl className={styles.metaGrid}>
        <div className={styles.metaItem}>
          <dt>{strings.folkloreType}</dt>
          <dd>{typeLabel}</dd>
        </div>
        {hasText(localized.originEra) && (
          <div className={styles.metaItem}>
            <dt>{strings.originEra}</dt>
            <dd>{localized.originEra}</dd>
          </div>
        )}
      </dl>

      {hasText(localized.omenNote) && (
        <blockquote className={styles.omen}>
          <h3 className={styles.sectionTitle}>{strings.omen}</h3>
          <p className={styles.omenText}>{localized.omenNote}</p>
        </blockquote>
      )}

      {lore.length > 0 && (
        <section className={styles.extended} aria-label={strings.extendedLore}>
          <h3 className={styles.sectionTitle}>{strings.extendedLore}</h3>
          {lore.map((paragraph, i) => (
            <p key={i} className={styles.loreText}>
              {paragraph}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
