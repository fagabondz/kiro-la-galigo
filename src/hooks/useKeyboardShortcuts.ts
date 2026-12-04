import { useEffect } from 'react';
import type { AppPhase } from '../types';

export interface KeyboardShortcuts {
  phase: AppPhase;
  logOpen: boolean;
  onExplore: () => void;
  onCloseCard: () => void;
  onCloseLog: () => void;
}

/**
 * Global keyboard shortcuts: Space/Enter to Explore from landing,
 * Esc to close the story card (or the Voyage Log when idle).
 * Skips Space/Enter when a button already has focus so the native
 * button activation is not double-fired.
 */
export function useKeyboardShortcuts({
  phase,
  logOpen,
  onExplore,
  onCloseCard,
  onCloseLog,
}: KeyboardShortcuts) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (phase === 'reading') {
          event.preventDefault();
          onCloseCard();
        } else if (logOpen) {
          event.preventDefault();
          onCloseLog();
        }
        return;
      }

      if (event.key === ' ' || event.key === 'Enter') {
        if (phase !== 'landing') return;
        const active = document.activeElement;
        if (active && active.tagName === 'BUTTON') return; // native click handles it
        event.preventDefault();
        onExplore();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, logOpen, onExplore, onCloseCard, onCloseLog]);
}
