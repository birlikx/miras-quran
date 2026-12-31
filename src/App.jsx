import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from './components/Header';
import Controls from './components/Controls';
import VerseCard from './components/VerseCard';
import SurahSelector from './components/SurahSelector';
import Footer from './components/Footer';
import { SURAH_LIST, loadCoreSurah, loadTranslations } from './data/quranData';
import { DEFAULT_ACTIVE_LANGUAGES, DEFAULT_AUTHORS } from './constants/languages';
import { getFluidMetrics } from './constants/theme';
import translationAvailability from './data/translationAvailability.json';

const EMPTY_SEGMENT = { verseId: null, cid: null };

function App() {
    const [activeSegment, setActiveSegment] = useState(EMPTY_SEGMENT);
    const [isDarkMode, setIsDarkMode] = useState(true);
    const [activeSurahId, setActiveSurahId] = useState(1);
    const [showControls, setShowControls] = useState(true);
    const [baseFontSize, setBaseFontSize] = useState(20);
    const [isLatin, setIsLatin] = useState(true);

    // Modular Translation State
    const [activeLanguages, setActiveLanguages] = useState(() => new Set(DEFAULT_ACTIVE_LANGUAGES));
    const [selectedAuthors, setSelectedAuthors] = useState(DEFAULT_AUTHORS);
    const [verses, setVerses] = useState([]);
    const [loadedTranslations, setLoadedTranslations] = useState({});

    // Derived availability & typography metrics
    const availableTranslations = useMemo(
        () => translationAvailability[String(activeSurahId)] || [],
        [activeSurahId]
    );
    const metrics = useMemo(() => getFluidMetrics(baseFontSize), [baseFontSize]);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    // Lazily load core Arabic + transliteration when surah changes
    useEffect(() => {
        let cancelled = false;
        setActiveSegment(EMPTY_SEGMENT);

        loadCoreSurah(activeSurahId).then((loadedVerses) => {
            if (!cancelled) {
                setVerses(loadedVerses);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [activeSurahId]);

    // Lazily load selected translations when surah or active languages/authors change
    useEffect(() => {
        let cancelled = false;

        loadTranslations(activeSurahId, Array.from(activeLanguages), selectedAuthors).then(
            (trans) => {
                if (!cancelled) {
                    setLoadedTranslations(trans);
                }
            }
        );

        return () => {
            cancelled = true;
        };
    }, [activeSurahId, activeLanguages, selectedAuthors]);

    const handleSurahChange = useCallback((surahId) => {
        if (surahId === activeSurahId) return;

        // Verse numbers repeat across surahs, and either loader can finish first.
        setVerses([]);
        setLoadedTranslations({});
        setActiveSurahId(surahId);
    }, [activeSurahId]);

    const toggleLanguage = useCallback((langCode) => {
        setActiveLanguages((prev) => {
            const next = new Set(prev);
            if (next.has(langCode)) {
                if (next.size > 1) next.delete(langCode);
            } else {
                next.add(langCode);
            }
            return next;
        });
    }, []);

    const toggleAuthor = useCallback((langCode, authorId) => {
        setSelectedAuthors((prev) => {
            const current = prev[langCode] || [];
            if (current.includes(authorId)) {
                if (current.length <= 1) return prev;
                return { ...prev, [langCode]: current.filter((id) => id !== authorId) };
            }
            return { ...prev, [langCode]: [...current, authorId] };
        });
    }, []);

    const handleHoverSegment = useCallback((verseId, cid) => {
        if (cid !== 0) setActiveSegment({ verseId, cid });
    }, []);

    const handleLeaveSegment = useCallback(() => {
        setActiveSegment(EMPTY_SEGMENT);
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
            <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
                <Header
                    showControls={showControls}
                    setShowControls={setShowControls}
                    isDarkMode={isDarkMode}
                    setIsDarkMode={setIsDarkMode}
                />

                <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800/50 flex flex-col md:flex-row gap-4 items-center justify-between max-w-7xl mx-auto">
                    <SurahSelector
                        surahList={SURAH_LIST}
                        activeSurahId={activeSurahId}
                        setActiveSurahId={handleSurahChange}
                    />

                    <Controls
                        isOpen={showControls}
                        activeLanguages={activeLanguages}
                        toggleLanguage={toggleLanguage}
                        selectedAuthors={selectedAuthors}
                        toggleAuthor={toggleAuthor}
                        baseFontSize={baseFontSize}
                        setBaseFontSize={setBaseFontSize}
                        isLatin={isLatin}
                        setIsLatin={setIsLatin}
                        availableTranslations={availableTranslations}
                    />
                </div>
            </header>

            <main
                className="container mx-auto px-4 py-4 min-h-screen transition-all duration-300"
                style={{ maxWidth: `${metrics.maxWidth}px` }}
            >
                <div
                    className="flex flex-col pb-4"
                    style={{ gap: `${metrics.verseListGap}px` }}
                >
                    {verses.map((v) => (
                        <VerseCard
                            key={v.id}
                            verse={v}
                            activeCid={activeSegment.verseId === v.id ? activeSegment.cid : null}
                            onHoverSegment={handleHoverSegment}
                            onLeaveSegment={handleLeaveSegment}
                            activeLanguages={activeLanguages}
                            selectedAuthors={selectedAuthors}
                            loadedTranslations={loadedTranslations}
                            baseFontSize={baseFontSize}
                            isLatin={isLatin}
                        />
                    ))}
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default App;
