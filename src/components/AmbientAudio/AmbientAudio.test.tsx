import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AmbientAudio from './AmbientAudio';

describe('AmbientAudio (headless)', () => {
  it('renders no visible button or AMBIENT AUDIO text', () => {
    const { container } = render(<AmbientAudio />);
    expect(container.querySelector('button')).toBeNull();
    expect(container.textContent).not.toContain('AMBIENT AUDIO');
    expect(screen.queryByTestId('ambient-toggle')).not.toBeInTheDocument();
  });

  it('points its audio element at the local mystic-ambient track', () => {
    render(<AmbientAudio />);
    const audio = screen.getByTestId('ambient-audio');
    expect(audio.getAttribute('src')).toBe('/audio/mystic-ambient.mp3');
    expect(audio.hasAttribute('loop')).toBe(true);
  });
});
