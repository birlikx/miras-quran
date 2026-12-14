import React, { memo, useState } from 'react';
import LangBadge from './LangBadge';
import CollapsibleCommentary from './CollapsibleCommentary';
import {
    COLORS,
    CONCEPT_COLOR_COUNT,
    THEMES,
    HOVER_STYLES,
    LAYOUT_STYLES,
    getFluidMetrics,
} from '../constants/theme';
import { LANGUAGES } from '../constants/languages';
import { transliterate, transliterateCrh } from '../utils/transliteration';
import { parseCommentaryBlocks } from '../utils/commentary';

function formatScriptText(rawText, langCode, langConfig, isLatin) {
    const segText = String(rawText ?? '');
    if (langConfig.scriptSource === 'cyrillic' && isLatin) {
        return transliterate(segText, langCode);
    }
    if (langConfig.scriptSource === 'latin' && !isLatin) {
        return transliterateCrh(segText, true);
    }
    return segText;
}

const VerseCard = memo(function VerseCard({
    verse,
    activeCid,
    onHoverSegment,
    onLeaveSegment,
    activeLanguages,
    loadedTranslations,
    selectedAuthors,
    baseFontSize,
    isLatin,
}) {
    // Track which commentaries are expanded (key: "langCode-authorId-segIdx-parenIdx")
    const [expandedCommentaries, setExpandedCommentaries] = useState({});

    const { internalVerticalGap, horizontalGap, cardPadding } = getFluidMetrics(baseFontSize);

    const toggleCommentary = (key) => {
        setExpandedCommentaries((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const renderTextWithCommentary = (text, keyPrefix) => {
        const blocks = parseCommentaryBlocks(text);
        if (blocks.length === 1 && blocks[0].type === 'text') {
            return blocks[0].value;
        }
        return blocks.map((block, idx) => {
            if (block.type === 'text') {
                return <React.Fragment key={idx}>{block.value}</React.Fragment>;
            }
            const key = `${keyPrefix}-${block.parenIdx}`;
            return (
                <CollapsibleCommentary
                    key={key}
                    text={block.value}
                    isExpanded={Boolean(expandedCommentaries[key])}
                    onToggle={() => toggleCommentary(key)}
                />
            );
        });
    };

    const getSegmentClass = (cid) => {
        if (cid === 0) return 'text-slate-500 dark:text-slate-400 mx-0.5';
        const isActive = activeCid !== null && activeCid === cid;
        const colorClass = COLORS[((cid - 1) % CONCEPT_COLOR_COUNT) + 1] || COLORS.default;
        return `${HOVER_STYLES} ${
            isActive
                ? `${colorClass} shadow-sm`
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
        }`;
    };

    const renderSegments = (segments, formatContent) =>
        segments.map((seg, idx) => (
            <span
                key={idx}
                onMouseEnter={() => onHoverSegment(verse.id, seg.cid)}
                onMouseLeave={onLeaveSegment}
                className={getSegmentClass(seg.cid)}
            >
                {formatContent ? formatContent(seg, idx) : seg.text}
            </span>
        ));

    const activeLangEntries = Object.entries(LANGUAGES).filter(([code]) =>
        activeLanguages.has(code)
    );

    const isFirstVisible = (langCode) => activeLangEntries[0]?.[0] === langCode;

    const getStackStyle = (isFirst) => ({
        paddingTop: isFirst ? '0px' : `${internalVerticalGap}px`,
        gap: `${horizontalGap}px`,
        borderTopWidth: isFirst ? '0px' : '1px',
    });

    return (
        <div className={LAYOUT_STYLES.card}>
            <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                <span className="text-xs font-bold text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                    {verse.verse}
                </span>
            </div>

            <div className="absolute bottom-1 right-1 z-10">
                <span className="text-[10px] font-mono text-emerald-500/70 bg-slate-50/80 dark:bg-slate-800/80 px-1 rounded">
                    {activeCid || ''}
                </span>
            </div>

            <div className="flex-1 min-w-0" style={{ padding: `${cardPadding}px` }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${internalVerticalGap}px` }}>
                    {activeLangEntries.map(([langCode, lang]) => {
                        const theme = THEMES[lang.themeKey];

                        if (lang.isCore) {
                            const segments = verse.segments[langCode];
                            if (!segments) return null;
                            const isFirst = isFirstVisible(langCode);

                            if (langCode === 'ar') {
                                return (
                                    <div
                                        key={langCode}
                                        className="text-right pl-2"
                                        dir="rtl"
                                        style={{
                                            marginBottom:
                                                isFirst && activeLangEntries.length > 1
                                                    ? `${internalVerticalGap}px`
                                                    : '0px',
                                        }}
                                    >
                                        <p
                                            className="font-serif text-slate-800 dark:text-slate-100 break-words"
                                            style={{ fontSize: `${baseFontSize * 2.0}px`, lineHeight: '1.7' }}
                                        >
                                            {renderSegments(segments)}
                                        </p>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={langCode}
                                    className="flex items-start border-slate-50 dark:border-slate-800/50"
                                    style={getStackStyle(isFirst)}
                                >
                                    <LangBadge code={lang.label} colorClass={theme} tooltip={lang.name} />
                                    <div style={{ fontSize: `${baseFontSize}px` }} className="flex-1 min-w-0">
                                        <p
                                            className={`${
                                                langCode === 'ar-lat' ? 'font-mono' : 'font-sans'
                                            } text-slate-700 dark:text-slate-200 leading-relaxed break-words`}
                                        >
                                            {renderSegments(segments)}
                                        </p>
                                    </div>
                                </div>
                            );
                        }

                        // Non-core translations (multiple authors possible)
                        const authors = selectedAuthors[langCode] || [];
                        const langLoaded = loadedTranslations[langCode] || {};

                        return authors.map((authorId, aIdx) => {
                            const segments = langLoaded[authorId]?.[verse.id];
                            if (!segments) return null;

                            const isFirst = isFirstVisible(langCode) && aIdx === 0;
                            const authorLabel =
                                lang.translations.find((t) => t.id === authorId)?.author || authorId;

                            return (
                                <div
                                    key={`${langCode}-${authorId}`}
                                    className="flex items-start border-slate-50 dark:border-slate-800/50"
                                    style={getStackStyle(isFirst)}
                                >
                                    <LangBadge code={lang.label} colorClass={theme} tooltip={authorLabel} />
                                    <div style={{ fontSize: `${baseFontSize}px` }} className="flex-1 min-w-0">
                                        <p className="font-sans text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                                            {renderSegments(segments, (seg, idx) => {
                                                const text = formatScriptText(
                                                    seg.text,
                                                    langCode,
                                                    lang,
                                                    isLatin
                                                );
                                                return renderTextWithCommentary(
                                                    text,
                                                    `${langCode}-${authorId}-${idx}`
                                                );
                                            })}
                                        </p>
                                    </div>
                                </div>
                            );
                        });
                    })}
                </div>
            </div>
        </div>
    );
});

export default VerseCard;
