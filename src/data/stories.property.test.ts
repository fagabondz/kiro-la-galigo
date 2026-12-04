// Feature: la-galigo, Property 1: Story schema round-trip integrity
// Feature: la-galigo, Property 2: Whitespace and empty text rejection
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { StorySchema } from './stories';

/**
 * Property 1: Story schema round-trip integrity
 * Validates: Requirements 3.1, 3.4
 *
 * For any valid Story object, StorySchema.parse(story) must return an object
 * structurally equal to the input within floating-point precision.
 */

const continents = [
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Oceania',
  'Nusantara/Sulawesi',
] as const;

/** Generates a string containing at least one non-whitespace character. */
const nonWhitespaceStringArb = fc
  .string({ minLength: 1 })
  .filter((s) => s.trim().length > 0);

const storyArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  locationName: nonWhitespaceStringArb,
  continent: fc.constantFrom(...continents),
  coordinates: fc.record({
    lat: fc.double({ min: -90, max: 90, noNaN: true }),
    lng: fc.double({ min: -180, max: 180, noNaN: true }),
  }),
  storyText: nonWhitespaceStringArb,
});

describe('Story schema round-trip integrity', () => {
  it('StorySchema.parse returns an object equal to the valid input', () => {
    fc.assert(
      fc.property(storyArbitrary, (story) => {
        const result = StorySchema.parse(story);
        expect(result.id).toEqual(story.id);
        // .trim() is applied by the schema, so compare trimmed values
        expect(result.locationName).toEqual(story.locationName.trim());
        expect(result.continent).toEqual(story.continent);
        expect(result.storyText).toEqual(story.storyText.trim());
        expect(result.coordinates.lat).toBeCloseTo(story.coordinates.lat, 10);
        expect(result.coordinates.lng).toBeCloseTo(story.coordinates.lng, 10);
      }),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 2: Whitespace and empty text rejection
 * Validates: Requirements 3.1, 3.5
 *
 * For any string composed entirely of whitespace characters (space, tab, newline,
 * carriage return) or the empty string, supplying it as `storyText` or `locationName`
 * must cause StorySchema.safeParse to return { success: false }.
 */

const whitespaceArbitrary = fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'));

/** A valid base story used as a template for whitespace-injection tests. */
const validBaseStory = {
  id: 'test-id',
  locationName: 'Valid Location',
  continent: 'Asia' as const,
  coordinates: { lat: 0, lng: 0 },
  storyText: 'A valid story text.',
};

describe('Whitespace and empty text rejection', () => {
  it('rejects stories where storyText is whitespace-only or empty', () => {
    fc.assert(
      fc.property(whitespaceArbitrary, (whitespace) => {
        const story = { ...validBaseStory, storyText: whitespace };
        const result = StorySchema.safeParse(story);
        expect(result.success).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it('rejects stories where locationName is whitespace-only or empty', () => {
    fc.assert(
      fc.property(whitespaceArbitrary, (whitespace) => {
        const story = { ...validBaseStory, locationName: whitespace };
        const result = StorySchema.safeParse(story);
        expect(result.success).toBe(false);
      }),
      { numRuns: 100 }
    );
  });
});
