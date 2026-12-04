import { describe, it, expect } from 'vitest';
import stories from '../data/stories';
import type { Story } from '../types';
import { localizeStory, t, translateContinent } from './i18n';

const base: Story = {
  id: 'x',
  locationName: 'Sulawesi',
  continent: 'Nusantara/Sulawesi',
  coordinates: { lat: 0, lng: 0 },
  storyText: 'English text.',
};

describe('i18n', () => {
  it('provides EN and ID UI strings for the listed labels', () => {
    expect(t('en').explore).toBe('Explore');
    expect(t('id').explore).toBe('Jelajahi');
    expect(t('id').voyageLog).toBe('Catatan Pelayaran');
    expect(t('id').region).toBe('WILAYAH');
    expect(t('id').bearing).toBe('ARAH');
    expect(t('id').folkloreType).toBe('Jenis Cerita Rakyat');
    expect(t('id').originEra).toBe('Era Asal');
    expect(t('id').omen).toBe('Pertanda');
    expect(t('id').extendedLore).toBe('Arsip Lanjutan');
    expect(t('id').archivalVisual).toBe('Visual Arsip');
    expect(t('id').inspectMap).toBe('Lihat Peta');
    expect(t('id').exploreAgain).toBe('Jelajahi Lagi');
    expect(translateContinent('Europe', 'id')).toBe('Eropa');
  });

  it('localizeStory prefers ID fields and falls back to English', () => {
    const withId: Story = { ...base, storyTextId: 'Teks Indonesia.' };
    expect(localizeStory(withId, 'id').storyText).toBe('Teks Indonesia.');
    expect(localizeStory(withId, 'en').storyText).toBe('English text.');
    expect(localizeStory(base, 'id').storyText).toBe('English text.');
  });

  it('populates Indonesian name + story for every dataset entry', () => {
    expect(stories.length).toBeGreaterThanOrEqual(25);
    for (const story of stories) {
      expect(story.locationNameId?.trim().length).toBeGreaterThan(0);
      expect(story.storyTextId?.trim().length).toBeGreaterThan(0);
      const localized = localizeStory(story, 'id');
      expect(localized.storyText).toBe(story.storyTextId);
      expect(localized.locationName).toBe(story.locationNameId);
    }
  });
});
