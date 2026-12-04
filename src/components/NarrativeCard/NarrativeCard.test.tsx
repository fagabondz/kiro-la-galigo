import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { Story } from '../../types';
import NarrativeCard from './NarrativeCard';
import { LanguageContext } from '../../utils/i18n';
import { formatCoordinates, getStoryCategory } from '../../utils/roaming';

const story: Story = {
  id: 'sulawesi-lagaligo',
  locationName: 'Sulawesi',
  continent: 'Nusantara/Sulawesi',
  coordinates: { lat: -1.43, lng: 121.4456 },
  storyText: 'In the beginning, the heavens were empty.\n\nThen the voyage began.',
};

describe('NarrativeCard', () => {
  it('renders region, continent, story text, coordinates and category', () => {
    render(<NarrativeCard story={story} onExploreAgain={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Sulawesi')).toBeInTheDocument();
    // Continent shows in both the crest banner and the header badge.
    expect(
      screen.getAllByText('Nusantara/Sulawesi').length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(/In the beginning, the heavens were empty\./)
    ).toBeInTheDocument();
    expect(screen.getByText(/Then the voyage began\./)).toBeInTheDocument();
    // Coordinates show in both the crest banner and under the title.
    expect(screen.getByTestId('story-coordinates')).toHaveTextContent(
      formatCoordinates(story.coordinates)
    );
    expect(
      screen.getAllByText(formatCoordinates(story.coordinates)).length
    ).toBeGreaterThan(0);
    // Category shows in both the header badge and the metadata grid.
    expect(
      screen.getAllByText(getStoryCategory(story)).length
    ).toBeGreaterThan(0);
  });

  it('fires Explore Again when clicked', () => {
    const onExploreAgain = vi.fn();
    render(<NarrativeCard story={story} onExploreAgain={onExploreAgain} />);
    fireEvent.click(screen.getByRole('button', { name: 'Explore another location' }));
    expect(onExploreAgain).toHaveBeenCalledTimes(1);
  });

  it('renders cleanly without optional fields: crest + derived category, no dev text', () => {
    const { container } = render(
      <NarrativeCard story={story} onExploreAgain={() => {}} />
    );
    // Compact archival crest with continent + coordinates replaces the old box.
    const crest = screen.getByTestId('archival-crest');
    expect(crest).toBeInTheDocument();
    expect(crest).toHaveTextContent('Nusantara/Sulawesi');
    expect(crest).toHaveTextContent(formatCoordinates(story.coordinates));
    // Derived folklore category still fills the metadata grid + badge.
    expect(screen.getAllByText(getStoryCategory(story)).length).toBeGreaterThan(0);
    // No raw developer instructions anywhere in the card.
    expect(container.textContent).not.toContain('stories.json');
    expect(container.textContent).not.toContain('not yet recorded');
    expect(container.textContent).not.toContain('ARCHIVAL VISUAL PLACEHOLDER');
    expect(
      screen.queryByTestId('archival-visual-placeholder')
    ).not.toBeInTheDocument();
    // Empty optional sections are simply omitted.
    expect(screen.queryByText('Omen')).not.toBeInTheDocument();
    expect(screen.queryByText('Extended lore')).not.toBeInTheDocument();
    expect(screen.queryByText('Origin era')).not.toBeInTheDocument();
  });

  it('renders populated dossier fields and image instead of the crest', () => {
    const rich: Story = {
      ...story,
      imageUrl: '/images/sulawesi.jpg',
      subtitle: 'The First Descent',
      folkloreType: 'Cursed Legend',
      originEra: 'Bugis epic tradition',
      omenNote: 'Beware the pale light.',
      extendedLore: ['Deeper lore paragraph.'],
    };
    render(<NarrativeCard story={rich} onExploreAgain={() => {}} />);
    expect(screen.getByText('The First Descent')).toBeInTheDocument();
    expect(screen.getAllByText('Cursed Legend').length).toBeGreaterThan(0);
    expect(screen.getByText('Bugis epic tradition')).toBeInTheDocument();
    expect(screen.getByText('Beware the pale light.')).toBeInTheDocument();
    expect(screen.getByText('Deeper lore paragraph.')).toBeInTheDocument();
    expect(screen.getByAltText(/Archival illustration/)).toHaveAttribute(
      'src',
      '/images/sulawesi.jpg'
    );
    expect(screen.queryByTestId('archival-crest')).not.toBeInTheDocument();
  });

  it('fires Inspect Map when provided and clicked', () => {
    const onInspectMap = vi.fn();
    render(
      <NarrativeCard
        story={story}
        onExploreAgain={() => {}}
        onInspectMap={onInspectMap}
      />
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Close story and inspect the map' })
    );
    expect(onInspectMap).toHaveBeenCalledTimes(1);
  });

  it('steps through visited stories with Prev / Next and shows position', () => {
    const onPrevStory = vi.fn();
    const onNextStory = vi.fn();
    render(
      <NarrativeCard
        story={story}
        onExploreAgain={() => {}}
        onPrevStory={onPrevStory}
        onNextStory={onNextStory}
        visitedPosition={{ current: 2, total: 3 }}
      />
    );
    expect(screen.getByTestId('visited-position')).toHaveTextContent('2 / 3');
    fireEvent.click(
      screen.getByRole('button', { name: 'Previous visited story' })
    );
    expect(onPrevStory).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Next visited story' }));
    expect(onNextStory).toHaveBeenCalledTimes(1);
  });

  it('renders Indonesian fields and UI labels under the ID language', () => {
    const idStory: Story = {
      ...story,
      locationNameId: 'Sulawesi',
      storyTextId: 'Pada mulanya, langit masih kosong.\n\nLalu pelayaran dimulai.',
      subtitleId: 'Keturunan Pertama',
      folkloreTypeId: 'Legenda Terkutuk',
      originEraId: 'Tradisi epos Bugis',
      omenNoteId: 'Waspadai cahaya pucat.',
      extendedLoreId: ['Paragraf arsip lanjutan.'],
    };
    render(
      <LanguageContext.Provider value="id">
        <NarrativeCard
          story={idStory}
          onExploreAgain={() => {}}
          onInspectMap={() => {}}
        />
      </LanguageContext.Provider>
    );
    expect(screen.getByText(/Pada mulanya, langit masih kosong\./)).toBeInTheDocument();
    expect(screen.getByText('Keturunan Pertama')).toBeInTheDocument();
    expect(screen.getAllByText('Legenda Terkutuk').length).toBeGreaterThan(0);
    expect(screen.getByText('Jenis Cerita Rakyat')).toBeInTheDocument();
    expect(screen.getByText('Era Asal')).toBeInTheDocument();
    expect(screen.getByText('Pertanda')).toBeInTheDocument();
    expect(screen.getByText('Arsip Lanjutan')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Jelajahi lokasi lain' })
    ).toHaveTextContent('Jelajahi Lagi');
    expect(
      screen.getByRole('button', { name: 'Tutup cerita dan lihat peta' })
    ).toHaveTextContent('Lihat Peta');
  });

  it('disables Prev at the first story and Next at the last', () => {
    const onPrevStory = vi.fn();
    const onNextStory = vi.fn();
    render(
      <NarrativeCard
        story={story}
        onExploreAgain={() => {}}
        onPrevStory={onPrevStory}
        onNextStory={onNextStory}
        visitedPosition={{ current: 1, total: 1 }}
      />
    );
    const prev = screen.getByRole('button', { name: 'Previous visited story' });
    const next = screen.getByRole('button', { name: 'Next visited story' });
    expect(prev).toBeDisabled();
    expect(next).toBeDisabled();
    fireEvent.click(prev);
    fireEvent.click(next);
    expect(onPrevStory).not.toHaveBeenCalled();
    expect(onNextStory).not.toHaveBeenCalled();
  });
});
