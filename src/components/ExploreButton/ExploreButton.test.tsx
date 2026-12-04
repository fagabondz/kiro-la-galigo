import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ExploreButton from './ExploreButton';

describe('ExploreButton', () => {
  it('fires onClick when enabled', () => {
    const onClick = vi.fn();
    render(<ExploreButton disabled={false} onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Explore the world' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire onClick when disabled', () => {
    const onClick = vi.fn();
    render(<ExploreButton disabled={true} onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Explore the world' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('exposes an accessible label and keyboard hint', () => {
    render(<ExploreButton disabled={false} onClick={() => {}} />);
    expect(
      screen.getByRole('button', { name: 'Explore the world' })
    ).toBeInTheDocument();
    expect(screen.getByText('Space / Enter')).toBeInTheDocument();
  });
});
