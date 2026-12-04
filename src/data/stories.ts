import { z } from 'zod';
import storiesJson from './stories.json';

export const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const StorySchema = z.object({
  id: z.string().min(1),
  locationName: z.string().trim().min(1, { message: 'locationName must not be empty or whitespace-only' }),
  continent: z.enum([
    'Africa',
    'Asia',
    'Europe',
    'North America',
    'South America',
    'Oceania',
    'Nusantara/Sulawesi',
  ]),
  coordinates: CoordinateSchema,
  storyText: z.string().trim().min(1, { message: 'storyText must not be empty or whitespace-only' }),
  // Optional manual dossier fields — existing entries stay valid without them.
  // Edit them directly in stories.json at any time; empty/missing fields are
  // simply omitted and the card falls back to its crest + derived category.
  imageUrl: z.string().optional(),
  subtitle: z.string().optional(),
  folkloreType: z.string().optional(),
  originEra: z.string().optional(),
  omenNote: z.string().optional(),
  extendedLore: z.array(z.string()).optional(),
  // Optional Indonesian translations — existing entries stay valid without them.
  locationNameId: z.string().optional(),
  subtitleId: z.string().optional(),
  folkloreTypeId: z.string().optional(),
  originEraId: z.string().optional(),
  omenNoteId: z.string().optional(),
  storyTextId: z.string().optional(),
  extendedLoreId: z.array(z.string()).optional(),
});

export const StoriesSchema = z.array(StorySchema).min(25);

export type Story = z.infer<typeof StorySchema>;
export type Coordinate = z.infer<typeof CoordinateSchema>;

function loadStories(): Story[] {
  const result = StoriesSchema.safeParse(storiesJson);
  if (!result.success) {
    const summary = result.error.issues
      .slice(0, 5)
      .map((issue) => `[${issue.path.join('.')}] ${issue.message}`)
      .join('; ');
    throw new Error(
      `Failed to load story dataset: ${summary}${result.error.issues.length > 5 ? ` (and ${result.error.issues.length - 5} more)` : ''}`
    );
  }
  return result.data;
}

const stories: Story[] = loadStories();

export default stories;
