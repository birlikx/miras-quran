// Minimum words for parenthetical commentary to be rendered as collapsible
export const MIN_WORDS_FOR_COLLAPSE = 5;

// Detect internal list-item markers inside parenthetical commentary (e.g., "a). ", "b). ", "v). ", "1). ", "2) ")
// so they do not prematurely close an outer CollapsibleCommentary block.
const LIST_MARKER_AT_CLOSE_RE =
    /(?:(?:^\s*|[:;!?]\s+|[»"”]\.?\s+|\p{L}{2,}\.\s+)[1-9]|(?:^\s*|[:;!?]\s+|[»"”]\.?\s+|\p{L}{2,}[.,]\s+)[abvgdeабвгде])\)$/iu;
const AFTER_LIST_MARKER_RE = /^(?:\.\s+\S|\s+\S)/;

export function isListMarkerClose(text, openIdx, closeIdx) {
    if (closeIdx <= openIdx + 3) {
        const inner = text.slice(openIdx + 1, closeIdx).trim().toLowerCase();
        if (/^[abvgdeабвгде123]$/.test(inner)) {
            const rest = text.slice(closeIdx + 1);
            return /(?:[:;.!?]\s+|[»"”]\.?\s+)[bvgd2бвгд]\)/i.test(rest);
        }
    }
    const prefix = text.slice(openIdx + 1, closeIdx + 1);
    const suffix = text.slice(closeIdx + 1);
    return LIST_MARKER_AT_CLOSE_RE.test(prefix) && AFTER_LIST_MARKER_RE.test(suffix);
}

/**
 * Parse text into sequential plain-text and collapsible-commentary tokens using
 * balanced parenthesis matching (respecting nested parens and internal list markers).
 *
 * @param {string} rawInput
 * @param {number} [minWords=MIN_WORDS_FOR_COLLAPSE]
 * @returns {Array<{ type: 'text', value: string } | { type: 'commentary', value: string, parenIdx: number }>}
 */
export function parseCommentaryBlocks(rawInput, minWords = MIN_WORDS_FOR_COLLAPSE) {
    const text = String(rawInput ?? '');
    const tokens = [];
    let i = 0;
    let parenIdx = 0;

    while (i < text.length) {
        const openIdx = text.indexOf('(', i);

        if (openIdx === -1) {
            tokens.push({ type: 'text', value: text.slice(i) });
            break;
        }

        if (openIdx > i) {
            tokens.push({ type: 'text', value: text.slice(i, openIdx) });
        }

        // Find matching closing parenthesis with depth tracking
        let depth = 1;
        let closeIdx = openIdx + 1;
        while (closeIdx < text.length && depth > 0) {
            if (text[closeIdx] === '(') depth++;
            else if (text[closeIdx] === ')' && !isListMarkerClose(text, openIdx, closeIdx)) depth--;
            closeIdx++;
        }

        if (depth === 0) {
            const commentaryText = text.slice(openIdx + 1, closeIdx - 1);
            const wordCount = commentaryText.trim().split(/\s+/).filter(Boolean).length;

            if (wordCount > minWords) {
                tokens.push({ type: 'commentary', value: commentaryText, parenIdx });
            } else {
                tokens.push({ type: 'text', value: `(${commentaryText})` });
            }
            i = closeIdx;
            parenIdx++;
        } else {
            // Unbalanced — preserve literal remaining text
            tokens.push({ type: 'text', value: text.slice(openIdx) });
            break;
        }
    }

    return tokens;
}
