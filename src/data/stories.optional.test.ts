import { describe, it, expect } from 'vitest';
import { StorySchema } from './stories';
import stories from './stories';

const base = {
  id: 'test-id',
  locationName: 'Valid Location',
  continent: 'Asia' as const,
  coordinates: { lat: 0, lng: 0 },
  storyText: 'A valid story text.',
};

describe('StorySchema optional dossier fields', () => {
  it('keeps existing stories valid without any optional fields', () => {
    const result = StorySchema.safeParse(base);
    expect(result.success).toBe(true);
  });

  it('accepts populated optional fields', () => {
    const result = StorySchema.parse({
      ...base,
      imageUrl: '/images/example.jpg',
      subtitle: 'A subtitle',
      folkloreType: 'Cursed Legend',
      originEra: 'Oral tradition',
      omenNote: 'Beware the mist.',
      extendedLore: ['First paragraph.', 'Second paragraph.'],
    });
    expect(result.folkloreType).toBe('Cursed Legend');
    expect(result.extendedLore).toHaveLength(2);
  });

  it('populates 2-3 sample entries including Sulawesi / La Galigo', () => {
    const populated = stories.filter((s) => s.subtitle && s.folkloreType);
    expect(populated.length).toBeGreaterThanOrEqual(2);
    expect(populated.length).toBeLessThanOrEqual(3);
    const sulawesi = stories.find((s) => s.id === 'sulawesi-lagaligo');
    expect(sulawesi?.subtitle).toBeTruthy();
    expect(sulawesi?.extendedLore?.length).toBeGreaterThan(0);
    expect(stories.length).toBeGreaterThanOrEqual(25);
  });
});
