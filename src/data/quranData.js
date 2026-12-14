import { LANGUAGES, DEFAULT_AUTHORS } from '../constants/languages';
import surahIndex from './surahIndex.json';

// Lazy per-surah YAML loaders (keeps initial bundle compact instead of eagerly embedding all 6,236 verses)
const coreModules = import.meta.glob('./core/*.yaml');
const translationModules = import.meta.glob('./translations/**/*.yaml');

export const SURAH_LIST = surahIndex;

const SURAH_BY_ID = new Map(SURAH_LIST.map((surah) => [surah.id, surah]));

// In-memory module caches for instant back-and-forth surah switching
const coreCache = new Map();
const translationCache = new Map();

function recoverFromStaleChunk() {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
    const lastReload = Number(sessionStorage.getItem('miras_chunk_reload') || 0);
    if (Date.now() - lastReload > 15000) {
        sessionStorage.setItem('miras_chunk_reload', String(Date.now()));
        const url = new URL(window.location.href);
        url.searchParams.set('v', String(Date.now()));
        window.location.replace(url.toString());
    }
}

async function loadYamlModule(loader, modulePath) {
    try {
        const mod = await loader();
        return mod.default;
    } catch (err) {
        console.error(`Failed to load YAML module: ${modulePath}`, err);
        recoverFromStaleChunk();
        return null;
    }
}

/**
 * Lazily load and cache core Arabic + transliteration verses for a surah.
 */
export async function loadCoreSurah(surahId) {
    if (coreCache.has(surahId)) {
        return coreCache.get(surahId);
    }

    const surah = SURAH_BY_ID.get(surahId);
    if (!surah) return [];

    const corePath = `./core/${surah.file}`;
    const loader = coreModules[corePath];
    if (!loader) return [];

    const data = await loadYamlModule(loader, corePath);
    if (!data?.verses) return [];

    const verses = data.verses.map((verse) => ({
        id: verse.verse,
        ...verse,
    }));
    coreCache.set(surahId, verses);
    return verses;
}

/**
 * Lazily load and cache selected translations for a surah.
 * Returns { [langCode]: { [authorId]: { [verseNumber]: segments } } } for O(1) verse lookup.
 */
export async function loadTranslations(surahId, activeLanguages, selectedAuthors) {
    const surah = SURAH_BY_ID.get(surahId);
    if (!surah) return {};

    const translations = {};
    const promises = [];

    for (const langCode of activeLanguages) {
        const langConfig = LANGUAGES[langCode];
        if (!langConfig || langConfig.isCore) continue;

        const authors = selectedAuthors[langCode] || DEFAULT_AUTHORS[langCode] || [];
        translations[langCode] = {};

        for (const authorId of authors) {
            const transPath = `./translations/${langCode}/${authorId}/${surah.file}`;

            if (translationCache.has(transPath)) {
                translations[langCode][authorId] = translationCache.get(transPath);
                continue;
            }

            const loader = translationModules[transPath];
            if (loader) {
                promises.push(
                    loadYamlModule(loader, transPath).then((data) => {
                        if (!data?.verses) return;
                        const verseMap = Object.fromEntries(
                            data.verses.map((v) => [v.verse, v.segments])
                        );
                        translationCache.set(transPath, verseMap);
                        translations[langCode][authorId] = verseMap;
                    })
                );
            }
        }
    }

    await Promise.all(promises);
    return translations;
}
