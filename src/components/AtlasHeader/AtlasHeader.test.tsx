import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AtlasHeader from './AtlasHeader';

describe('AtlasHeader language switcher', () => {
  it('renders EN | ID beside the counter and fires language changes', () => {
    const onLanguageChange = vi.fn();
    render(
      <AtlasHeader
        discovered={3}
        total={27}
        logOpen={false}
        onToggleLog={() => {}}
        language="en"
        onLanguageChange={onLanguageChange}
      />
    );
    expect(screen.getByText('3 / 27')).toBeInTheDocument();
    expect(screen.getByText('Voyage Log')).toBeInTheDocument();
    const en = screen.getByTestId('language-en');
    const id = screen.getByTestId('language-id');
    expect(en).toHaveAttribute('aria-pressed', 'true');
    expect(id).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(id);
    expect(onLanguageChange).toHaveBeenCalledWith('id');
  });

  it('shows Indonesian header labels in ID mode', () => {
    render(
      <AtlasHeader
        discovered={0}
        total={27}
        logOpen={false}
        onToggleLog={() => {}}
        language="id"
        onLanguageChange={() => {}}
      />
    );
    expect(screen.getByText('Catatan Pelayaran')).toBeInTheDocument();
    expect(
      screen.getByText('Atlas Mitos & Cerita Rakyat Dunia')
    ).toBeInTheDocument();
  });
});
