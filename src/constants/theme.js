export const CONCEPT_COLOR_COUNT = 6;

export const COLORS = {
    1: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30",
    2: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30",
    3: "text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30",
    4: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30",
    5: "text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/30",
    6: "text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30",
    default: "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800",
};

export const HOVER_STYLES = "cursor-pointer transition-colors duration-150 rounded px-0.5 mx-0.5";

export const THEMES = {
    arabic: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700",
    translit: "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/30",
    english: "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30",
    crh: "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/30",
    turkish: "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/30",
    russian: "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30",
    ukrainian: "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-violet-900/30",
    neutral: "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

export const LAYOUT_STYLES = {
    header: "flex flex-col shrink-0 z-30 shadow-sm bg-white dark:bg-slate-900",
    headerContent: "px-6 py-3 flex justify-between items-center",
    footer: "text-center text-slate-400 text-sm py-8 border-t border-slate-200 dark:border-slate-800 mt-8",
    card: "bg-white dark:bg-slate-900 rounded-none sm:rounded-xl shadow-sm border-y sm:border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors duration-300 flex flex-col relative",
};

/**
 * Compute coordinated fluid typography & density metrics from baseFontSize (14..32px).
 */
export function getFluidMetrics(baseFontSize) {
    const delta = Math.max(0, baseFontSize - 14);
    return {
        maxWidth: Math.max(896, 1200 + (baseFontSize - 14) * 35),
        verseListGap: delta * 2.0,
        internalVerticalGap: delta * 1.8,
        cardPadding: Math.max(2, (baseFontSize - 14) * 1.5 + 4),
        horizontalGap: 16,
    };
}
