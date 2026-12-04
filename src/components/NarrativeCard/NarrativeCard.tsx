import type { Story } from '../../types/index';
import { formatCoordinates, getStoryCategory } from '../../utils/roaming';
import {
  localizeStory,
  t,
  translateCategory,
  translateContinent,
  useLanguage,
} from '../../utils/i18n';
import { LontaraDivider } from '../LontaraAccents/LontaraAccents';
import DossierSections, { ArchivalVisual } from './DossierSections';
import styles from './NarrativeCard.module.css';

interface NarrativeCardProps {
  story: Story;
  onExploreAgain: () => void;
  /** Dismiss the dossier to inspect the chart (Esc does the same). */
  onInspectMap?: () => void;
  /** Step to the previously discovered story without closing the card. */
  onPrevStory?: () => void;
  /** Step to the next discovered story without closing the card. */
  onNextStory?: () => void;
  /** 1-based position inside the session's visited list. */
  visitedPosition?: { current: number; total: number };
}

function hasText(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export default function NarrativeCard({
  story,
  onExploreAgain,
  onInspectMap,
  onPrevStory,
  onNextStory,
  visitedPosition,
}: NarrativeCardProps) {
  const language = useLanguage();
  const strings = t(language);
  const localized = localizeStory(story, language);
  const typeLabel = hasText(localized.folkloreType)
    ? (localized.folkloreType as string)
    : translateCategory(getStoryCategory(story), language);
  const showStepNav =
    visitedPosition !== undefined &&
    visitedPosition.total > 0 &&
    (onPrevStory !== undefined || onNextStory !== undefined);
  const canPrev = onPrevStory !== undefined && (visitedPosition?.current ?? 1) > 1;
  const canNext =
    onNextStory !== undefined &&
    (visitedPosition?.current ?? 1) < (visitedPosition?.total ?? 1);

  return (
    <div
      className={styles.overlay}
      aria-modal="true"
      role="dialog"
      aria-labelledby="narrative-card-title"
    >
      <article className={styles.card}>
        <div className={styles.layout}>
          {/* Left / main column: independently scrollable narrative. */}
          <div className={styles.body}>
            <header className={styles.header}>
              <div className={styles.badges}>
                <span className={styles.badge}>
                  {translateContinent(story.continent, language)}
                </span>
                <span className={styles.badge}>{typeLabel}</span>
              </div>
              <h2 id="narrative-card-title" className={styles.locationName}>
                {localized.locationName}
              </h2>
              {hasText(localized.subtitle) && (
                <p className={styles.subtitle}>{localized.subtitle}</p>
              )}
              <p className={styles.coordinates} data-testid="story-coordinates">
                {formatCoordinates(story.coordinates)}
              </p>
              <LontaraDivider />
            </header>

            <p className={styles.storyText}>{localized.storyText}</p>

            <LontaraDivider className={styles.dossierDivider} />
            <DossierSections story={story} />
          </div>

          {/* Right column: pinned full-height archival visual. */}
          <aside className={styles.visualPane}>
            <ArchivalVisual story={story} language={language} />
          </aside>
        </div>

        <footer className={styles.footer}>
          {showStepNav && visitedPosition && (
            <nav className={styles.stepNav} aria-label={strings.visitedStories}>
              <button
                type="button"
                className={styles.stepButton}
                onClick={onPrevStory}
                disabled={!canPrev}
                aria-label={strings.prevStoryAria}
              >
                ← {strings.prevStory}
              </button>
              <span className={styles.position} data-testid="visited-position">
                {visitedPosition.current} / {visitedPosition.total}
              </span>
              <button
                type="button"
                className={styles.stepButton}
                onClick={onNextStory}
                disabled={!canNext}
                aria-label={strings.nextStoryAria}
              >
                {strings.nextStory} →
              </button>
            </nav>
          )}
          <div className={styles.actions}>
            {onInspectMap && (
              <button
                type="button"
                className={styles.inspectButton}
                onClick={onInspectMap}
                aria-label={strings.inspectMapAria}
              >
                {strings.inspectMap}
              </button>
            )}
            <button
              type="button"
              className={styles.exploreAgainButton}
              onClick={onExploreAgain}
              aria-label={strings.exploreAgainAria}
            >
              {strings.exploreAgain}
            </button>
          </div>
        </footer>
      </article>
    </div>
  );
}
