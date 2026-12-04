import { Component } from 'react';
import type { ReactNode, CSSProperties } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Catches render-time failures (e.g. stories.ts Zod validation throwing at
 * import) and renders a descriptive full-viewport message. No external
 * reporting — offline-first. Requirements: 3.5
 */
export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred.';
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: { componentStack?: string | null }) {
    console.error('[La Galigo] ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const box: CSSProperties = {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0a0a',
        color: '#e8e8e8',
        padding: '2rem',
        textAlign: 'center',
        gap: '1rem',
      };
      return (
        <div style={box} role="alert">
          <h1
            style={{
              fontSize: 'clamp(1.25rem, 3vw, 2rem)',
              fontFamily: 'Georgia, serif',
            }}
          >
            Failed to load story data
          </h1>
          <p style={{ color: '#888', maxWidth: '36rem' }}>
            {this.state.message || 'Please refresh the page to try again.'}
          </p>
          <p style={{ color: '#888', fontSize: '0.875rem' }}>
            Please refresh the page.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
