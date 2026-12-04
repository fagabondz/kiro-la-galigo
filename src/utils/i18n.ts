import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Story } from '../types';

export type Language = 'en' | 'id';

export const LANGUAGE_STORAGE_KEY = 'la-galigo-language';

export const LanguageContext = createContext<Language>('en');

/** Current UI language (defaults to English outside a provider, e.g. tests). */
export function useLanguage(): Language {
  return useContext(LanguageContext);
}

function readStoredLanguage(): Language {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'id' ? 'id' : 'en';
  } catch {
    return 'en';
  }
}

/** Language state persisted in localStorage, defaulting to English. */
export function useLanguageState(): [Language, (lang: Language) => void] {
  const [language, setLanguageState] = useState<Language>(() =>
    typeof window === 'undefined' ? 'en' : readStoredLanguage()
  );
  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      /* storage unavailable — language stays session-only */
    }
  }, [language]);
  const setLanguage = useCallback((lang: Language) => setLanguageState(lang), []);
  return [language, setLanguage];
}

export interface UiStrings {
  atlasSubtitle: string;
  voyageLog: string;
  closeLog: string;
  regions: string;
  voyageLogEmpty: string;
  closeVoyageLog: string;
  revisit: string;
  explore: string;
  exploreHint: string;
  exploreAria: string;
  region: string;
  bearing: string;
  targetLock: string;
  folkloreType: string;
  originEra: string;
  omen: string;
  extendedLore: string;
  archivalVisual: string;
  archivalIllustration: string;
  inspectMap: string;
  inspectMapAria: string;
  exploreAgain: string;
  exploreAgainAria: string;
  prevStory: string;
  prevStoryAria: string;
  nextStory: string;
  nextStoryAria: string;
  visitedStories: string;
  bannerReset: string;
  inspectLore: string;
  discoveredTitle: (discovered: number, total: number) => string;
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  en: {
    atlasSubtitle: 'Atlas of World Myths & Lore',
    voyageLog: 'Voyage Log',
    closeLog: 'Close Log',
    regions: 'regions',
    voyageLogEmpty: 'No regions discovered yet — press Explore to begin the voyage.',
    closeVoyageLog: 'Close voyage log',
    revisit: 'Revisit',
    explore: 'Explore',
    exploreHint: 'Space / Enter',
    exploreAria: 'Explore the world',
    region: 'REGION',
    bearing: 'BEARING',
    targetLock: 'Target lock',
    folkloreType: 'Folklore type',
    originEra: 'Origin era',
    omen: 'Omen',
    extendedLore: 'Extended lore',
    archivalVisual: 'Archival visual',
    archivalIllustration: 'Archival illustration for',
    inspectMap: 'Inspect Map',
    inspectMapAria: 'Close story and inspect the map',
    exploreAgain: 'Explore Again',
    exploreAgainAria: 'Explore another location',
    prevStory: 'Prev',
    prevStoryAria: 'Previous visited story',
    nextStory: 'Next',
    nextStoryAria: 'Next visited story',
    visitedStories: 'Visited stories',
    bannerReset: "You've explored every location — starting a new journey!",
    inspectLore: 'Inspect lore',
    discoveredTitle: (d, t) => `${d} of ${t} regions discovered`,
  },
  id: {
    atlasSubtitle: 'Atlas Mitos & Cerita Rakyat Dunia',
    voyageLog: 'Catatan Pelayaran',
    closeLog: 'Tutup Catatan',
    regions: 'wilayah',
    voyageLogEmpty:
      'Belum ada wilayah yang ditemukan — tekan Jelajahi untuk memulai pelayaran.',
    closeVoyageLog: 'Tutup catatan pelayaran',
    revisit: 'Kunjungi lagi',
    explore: 'Jelajahi',
    exploreHint: 'Spasi / Enter',
    exploreAria: 'Jelajahi dunia',
    region: 'WILAYAH',
    bearing: 'ARAH',
    targetLock: 'Target terkunci',
    folkloreType: 'Jenis Cerita Rakyat',
    originEra: 'Era Asal',
    omen: 'Pertanda',
    extendedLore: 'Arsip Lanjutan',
    archivalVisual: 'Visual Arsip',
    archivalIllustration: 'Ilustrasi arsip untuk',
    inspectMap: 'Lihat Peta',
    inspectMapAria: 'Tutup cerita dan lihat peta',
    exploreAgain: 'Jelajahi Lagi',
    exploreAgainAria: 'Jelajahi lokasi lain',
    prevStory: 'Sebelumnya',
    prevStoryAria: 'Cerita sebelumnya yang telah dikunjungi',
    nextStory: 'Berikutnya',
    nextStoryAria: 'Cerita berikutnya yang telah dikunjungi',
    visitedStories: 'Cerita yang telah dikunjungi',
    bannerReset: 'Anda telah menjelajahi semua lokasi — memulai perjalanan baru!',
    inspectLore: 'Lihat cerita',
    discoveredTitle: (d, t) => `${d} dari ${t} wilayah ditemukan`,
  },
};

export function t(lang: Language): UiStrings {
  return UI_STRINGS[lang];
}

const CONTINENT_NAMES: Record<string, Record<Language, string>> = {
  Africa: { en: 'Africa', id: 'Afrika' },
  Asia: { en: 'Asia', id: 'Asia' },
  Europe: { en: 'Europe', id: 'Eropa' },
  'North America': { en: 'North America', id: 'Amerika Utara' },
  'South America': { en: 'South America', id: 'Amerika Selatan' },
  Oceania: { en: 'Oceania', id: 'Oseania' },
  'Nusantara/Sulawesi': { en: 'Nusantara/Sulawesi', id: 'Nusantara/Sulawesi' },
};

export function translateContinent(continent: string, lang: Language): string {
  return CONTINENT_NAMES[continent]?.[lang] ?? continent;
}

const CATEGORY_NAMES: Record<string, Record<Language, string>> = {
  Myth: { en: 'Myth', id: 'Mitos' },
  Folklore: { en: 'Folklore', id: 'Cerita Rakyat' },
  Origin: { en: 'Origin', id: 'Asal-usul' },
};

export function translateCategory(category: string, lang: Language): string {
  return CATEGORY_NAMES[category]?.[lang] ?? category;
}

export interface LocalizedStory {
  locationName: string;
  subtitle?: string;
  folkloreType?: string;
  originEra?: string;
  omenNote?: string;
  storyText: string;
  extendedLore?: string[];
}

function pick(
  idValue: string | undefined,
  enValue: string | undefined,
  lang: Language
): string | undefined {
  if (lang === 'id' && idValue && idValue.trim().length > 0) return idValue;
  return enValue;
}

/** Resolve a story's display fields for a language, falling back to English. */
export function localizeStory(story: Story, lang: Language): LocalizedStory {
  const extended =
    lang === 'id' && story.extendedLoreId && story.extendedLoreId.length > 0
      ? story.extendedLoreId
      : story.extendedLore;
  return {
    locationName: pick(story.locationNameId, story.locationName, lang) ?? story.locationName,
    subtitle: pick(story.subtitleId, story.subtitle, lang),
    folkloreType: pick(story.folkloreTypeId, story.folkloreType, lang),
    originEra: pick(story.originEraId, story.originEra, lang),
    omenNote: pick(story.omenNoteId, story.omenNote, lang),
    storyText: pick(story.storyTextId, story.storyText, lang) ?? story.storyText,
    extendedLore: extended,
  };
}
