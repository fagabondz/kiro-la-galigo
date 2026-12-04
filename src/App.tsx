/**
 * App.tsx — root component; wires the five-phase state machine.
 *
 * State machine:
 *   landing  → roaming  : user clicks "Explore" (or Space/Enter, or a beacon)
 *   roaming  → paused   : animation completes (useRoaming onComplete)
 *   paused   → reading  : 1 000 ms target-lock pause
 *   reading  → roaming  : user clicks "Explore Again"
 *   reading  → landing  : user clicks "Inspect Map" (or Esc)
 *
 * Requirements: 1.5, 4.1, 4.5, 5.1, 5.2, 6.1, 6.5, 7.3, 8.1, 8.3, 3.5
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import stories from './data/stories';
import type { AppPhase, AppState, Story, BeaconDatum, Coordinate } from './types';
import WorldMap from './components/WorldMap/WorldMap';
import ExploreButton from './components/ExploreButton/ExploreButton';
import AtlasHeader from './components/AtlasHeader/AtlasHeader';
import VoyageLog from './components/VoyageLog/VoyageLog';
import TelemetryHUD from './components/TelemetryHUD/TelemetryHUD';
import VisitedBanner from './components/VisitedBanner/VisitedBanner';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary';
import AmbientAudio from './components/AmbientAudio/AmbientAudio';
import { useRoaming } from './hooks/useRoaming';
import { useVisitedTracker } from './hooks/useVisitedTracker';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { selectNextDestination } from './utils/roaming';
import {
  LanguageContext,
  localizeStory,
  useLanguageState,
} from './utils/i18n';

// Lazy-load NarrativeCard — must NOT appear as a static import.
const NarrativeCard = React.lazy(
  () => import('./components/NarrativeCard/NarrativeCard')
);

const PAUSE_DURATION_MS = 1000;
const BANNER_DURATION_MS = 3000;
/** Covers the 900 ms camera zoom-out before the next scan begins. */
const ROAM_AGAIN_DELAY_MS = 1000;
const DIRECT_DELAY_MS = 300;

function AppInner() {
  const [appState, setAppState] = useState<AppState>({
    phase: 'landing',
    currentStory: null,
    allStoriesVisited: false,
  });
  const [showBanner, setShowBanner] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [visitedOrder, setVisitedOrder] = useState<string[]>([]);
  /** Camera focus: destination coordinate to zoom to, null = full world. */
  const [focusCoordinate, setFocusCoordinate] = useState<Coordinate | null>(null);
  const pendingStoryRef = useRef<Story | null>(null);
  const zoomPendingRef = useRef(false);

  const [language, setLanguage] = useLanguageState();

  const { visited, markVisited } = useVisitedTracker();
  const visitedRef = useRef<Set<string>>(visited);
  useEffect(() => {
    visitedRef.current = visited;
  }, [visited]);

  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roamAgainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAllTimers = useCallback(() => {
    for (const ref of [pauseTimerRef, bannerTimerRef, roamAgainTimerRef]) {
      if (ref.current !== null) {
        clearTimeout(ref.current);
        ref.current = null;
      }
    }
  }, []);
  useEffect(() => clearAllTimers, [clearAllTimers]);

  // Scan complete → aim the camera at the destination (k stays 1 until now).
  const handleScanComplete = useCallback(() => {
    const story = pendingStoryRef.current;
    if (!story) return;
    zoomPendingRef.current = true;
    setFocusCoordinate(story.coordinates);
  }, []);

  // Camera settled on target → Paused (1 s lock) → Reading.
  const handleZoomComplete = useCallback(() => {
    if (!zoomPendingRef.current) return;
    zoomPendingRef.current = false;
    setAppState((prev) => ({ ...prev, phase: 'paused' }));
    pauseTimerRef.current = setTimeout(() => {
      pauseTimerRef.current = null;
      setAppState((prev) => ({ ...prev, phase: 'reading' }));
    }, PAUSE_DURATION_MS);
  }, []);

  const { startRoam, isAnimating, trail, telemetry, target, activeScanId } =
    useRoaming(handleScanComplete, stories);

  // Lookups + map-agnostic beacon data (no story text leaks into WorldMap).
  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), []);
  const visitedStories = useMemo(
    () =>
      visitedOrder
        .map((id) => storyById.get(id))
        .filter((s) => s !== undefined),
    [visitedOrder, storyById]
  );
  const beacons: BeaconDatum[] = useMemo(
    () =>
      stories.map((s) => ({
        id: s.id,
        coordinates: s.coordinates,
        visited: visited.has(s.id),
        selected: appState.currentStory?.id === s.id,
        label: localizeStory(s, language).locationName,
        illuminated: isAnimating && s.id === activeScanId,
      })),
    [visited, appState.currentStory, isAnimating, activeScanId, language]
  );
  const localizedTelemetry = useMemo(() => {
    const regionStory = stories.find(
      (s) => s.locationName === telemetry.regionName
    );
    return regionStory
      ? {
          ...telemetry,
          regionName: localizeStory(regionStory, language).locationName,
        }
      : telemetry;
  }, [telemetry, language]);
  const voyagePath = useMemo(
    () => visitedStories.map((s) => s.coordinates),
    [visitedStories]
  );

  // Pick the next destination. `direct` (dot click) skips the scan and
  // zooms straight to the dot; otherwise the scan runs at full-world k=1.
  const beginRoam = useCallback(
    (explicitTarget?: Story, direct = false) => {
      let story: Story;
      let didReset = false;
      if (explicitTarget) {
        story = explicitTarget;
      } else {
        const result = selectNextDestination(stories, visitedRef.current);
        story = result.story;
        didReset = result.didReset;
        if (didReset) {
          setAppState((prev) => ({ ...prev, allStoriesVisited: true }));
          setShowBanner(true);
          if (bannerTimerRef.current !== null) clearTimeout(bannerTimerRef.current);
          bannerTimerRef.current = setTimeout(() => {
            bannerTimerRef.current = null;
            setShowBanner(false);
          }, BANNER_DURATION_MS);
        }
      }
      pendingStoryRef.current = story;
      setVisitedOrder((prev) =>
        didReset ? [story.id] : prev.includes(story.id) ? prev : [...prev, story.id]
      );
      startRoam(story, { scan: !direct });
      markVisited(story.id);
      setAppState((prev) => ({ ...prev, phase: 'roaming', currentStory: story }));
    },
    [startRoam, markVisited]
  );

  const handleExplore = useCallback(() => {
    if (appState.phase !== 'landing') return;
    beginRoam();
  }, [appState.phase, beginRoam]);

  const delayedTargetedRoam = useCallback(
    (story: Story) => {
      // Camera stays zoomed on the old target and pans straight to the new
      // dot (animateTo starts from the current camera transform).
      setAppState((prev) => ({ ...prev, phase: 'roaming', currentStory: null }));
      if (roamAgainTimerRef.current !== null) clearTimeout(roamAgainTimerRef.current);
      roamAgainTimerRef.current = setTimeout(() => {
        roamAgainTimerRef.current = null;
        beginRoam(story, true);
      }, DIRECT_DELAY_MS);
    },
    [beginRoam]
  );

  const handleExploreAgain = useCallback(() => {
    // Zoom back out to the full world first, then scan for the next target.
    zoomPendingRef.current = false;
    setFocusCoordinate(null);
    setAppState((prev) => ({ ...prev, phase: 'roaming', currentStory: null }));
    if (roamAgainTimerRef.current !== null) clearTimeout(roamAgainTimerRef.current);
    roamAgainTimerRef.current = setTimeout(() => {
      roamAgainTimerRef.current = null;
      beginRoam();
    }, ROAM_AGAIN_DELAY_MS);
  }, [beginRoam]);

  // Dismiss the manuscript to inspect the full map (camera zooms out).
  const handleInspectMap = useCallback(() => {
    zoomPendingRef.current = false;
    setFocusCoordinate(null);
    setAppState((prev) => ({ ...prev, phase: 'landing', currentStory: null }));
  }, []);

  // Step through previously discovered myths without closing the card:
  // swap the story and pan the (zoomed) camera to its dot. Phase stays
  // reading and zoomPending stays clear, so the settle callback is ignored.
  const stepToVisitedStory = useCallback(
    (offset: number) => {
      const current = appState.currentStory;
      if (!current) return;
      const index = visitedStories.findIndex((s) => s.id === current.id);
      if (index < 0) return;
      const next = visitedStories[index + offset];
      if (!next) return;
      zoomPendingRef.current = false;
      pendingStoryRef.current = next;
      setFocusCoordinate(next.coordinates);
      setAppState((prev) => ({ ...prev, currentStory: next }));
    },
    [appState.currentStory, visitedStories]
  );
  const handlePrevStory = useCallback(() => stepToVisitedStory(-1), [stepToVisitedStory]);
  const handleNextStory = useCallback(() => stepToVisitedStory(1), [stepToVisitedStory]);
  const currentVisitedIndex = appState.currentStory
    ? visitedStories.findIndex((s) => s.id === appState.currentStory?.id)
    : -1;

  // Clicking a beacon roams the camera to that region's lore.
  const handleBeaconClick = useCallback(
    (id: string) => {
      const phase = appState.phase;
      if (phase !== 'landing' && phase !== 'reading') return;
      const story = storyById.get(id);
      if (!story) return;
      if (phase === 'reading' && appState.currentStory?.id === id) return;
      if (phase === 'reading') delayedTargetedRoam(story);
      else beginRoam(story, true);
    },
    [appState.phase, appState.currentStory, storyById, beginRoam, delayedTargetedRoam]
  );

  const handleLogSelect = useCallback(
    (id: string) => {
      setLogOpen(false);
      handleBeaconClick(id);
    },
    [handleBeaconClick]
  );

  useKeyboardShortcuts({
    phase: appState.phase,
    logOpen,
    onExplore: handleExplore,
    onCloseCard: handleInspectMap,
    onCloseLog: () => setLogOpen(false),
  });

  // Derived visibility flags.
  const phase: AppPhase = appState.phase;
  const showButton = phase === 'landing' || phase === 'roaming';
  const buttonDisabled = phase === 'roaming';
  const showCard = phase === 'reading' && appState.currentStory !== null;
  const showHUD =
    isAnimating || phase === 'paused' || (phase === 'roaming' && focusCoordinate !== null);
  const beaconsInteractive = phase === 'landing' || phase === 'reading';

  return (
    <LanguageContext.Provider value={language}>
    <div
      style={{ position: 'relative', width: '100%', height: '100dvh' }}
      data-testid="app-root"
    >
      <WorldMap
        onReady={() => {}}
        beacons={beacons}
        voyagePath={voyagePath}
        trail={trail}
        roaming={isAnimating}
        locked={phase === 'paused'}
        scanningId={isAnimating ? activeScanId : null}
        focusCoordinate={focusCoordinate}
        onZoomComplete={handleZoomComplete}
        onBeaconClick={beaconsInteractive ? handleBeaconClick : undefined}
      />

      {/* CSS fog / grain / mist-vignette atmosphere (no assets, offline) */}
      <div className="horror-atmosphere" aria-hidden="true" />

      <AmbientAudio />

      <AtlasHeader
        discovered={visited.size}
        total={stories.length}
        logOpen={logOpen}
        onToggleLog={() => setLogOpen((v) => !v)}
        language={language}
        onLanguageChange={setLanguage}
      />

      <TelemetryHUD
        visible={showHUD}
        locking={phase === 'paused'}
        telemetry={localizedTelemetry}
        targetName={target ? localizeStory(target, language).locationName : ''}
      />

      {showButton && (
        <ExploreButton disabled={buttonDisabled} onClick={handleExplore} />
      )}

      {showBanner && <VisitedBanner />}

      <VoyageLog
        open={logOpen}
        visited={visitedStories}
        total={stories.length}
        onClose={() => setLogOpen(false)}
        onSelect={beaconsInteractive ? handleLogSelect : undefined}
      />

      {showCard && (
        <React.Suspense fallback={null}>
          <NarrativeCard
            key={(appState.currentStory as Story).id}
            story={appState.currentStory as Story}
            onExploreAgain={handleExploreAgain}
            onInspectMap={handleInspectMap}
            onPrevStory={handlePrevStory}
            onNextStory={handleNextStory}
            visitedPosition={
              currentVisitedIndex >= 0
                ? {
                    current: currentVisitedIndex + 1,
                    total: visitedStories.length,
                  }
                : undefined
            }
          />
        </React.Suspense>
      )}
    </div>
    </LanguageContext.Provider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
