import { useState, useCallback } from 'react';

export interface VisitedTracker {
  visited: Set<string>;
  markVisited: (id: string) => void;
  reset: () => void;
  allVisited: (total: number) => boolean;
}

/**
 * Tracks which story destinations have been visited during the current session.
 * State is in-memory only — never persisted to localStorage.
 *
 * Requirements: 7.1, 7.2, 7.3, 7.4
 */
export function useVisitedTracker(): VisitedTracker {
  const [visited, setVisited] = useState<Set<string>>(() => new Set());

  const markVisited = useCallback((id: string) => {
    setVisited((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setVisited(new Set());
  }, []);

  const allVisited = useCallback(
    (total: number) => visited.size >= total,
    [visited],
  );

  return { visited, markVisited, reset, allVisited };
}
