function buildBicameralMap(lowerMap) {
    const map = {};
    for (const [lower, value] of Object.entries(lowerMap)) {
        map[lower] = value;
        map[lower.toUpperCase()] = value.toUpperCase();
    }
    return map;
}

const SLAVIC_BASE_LOWER = {
    'а': 'a', 'б': 'b', 'в': 'v', 'д': 'd', 'е': 'e', 'ж': 'zh', 'з': 'z', 'й': 'y',
    'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's',
    'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
    'ь': "'", 'ю': 'yu', 'я': 'ya',
};

const RU_MAP = buildBicameralMap({
    ...SLAVIC_BASE_LOWER,
    'г': 'g', 'ё': 'yo', 'и': 'i', 'ъ': '', 'ы': 'y', 'э': 'e',
});

const UA_MAP = buildBicameralMap({
    ...SLAVIC_BASE_LOWER,
    'г': 'h', 'ґ': 'g', 'є': 'ye', 'и': 'y', 'і': 'i', 'ї': 'yi',
});

const SLAVIC_MAPS = { ru: RU_MAP, ua: UA_MAP };

const CRH_LAT_VOWELS = new Set(['a', 'e', 'i', 'ı', 'o', 'ö', 'u', 'ü', 'â', 'î', 'û']);
const CRH_DENTAL_CONSONANTS = new Set(['d', 't', 's', 'z', 'ç', 'ş', 'l', 'n', 'r']);
const CRH_SOFT_CODA_CONSONANTS = new Set(['z', 'l', 'n', 'r', 's', 'ş', 'ç', 't']);

const CRH_LAT_TO_CYR_CONSONANTS = {
    'b': 'б', 'c': 'дж', 'ç': 'ч', 'd': 'д', 'f': 'ф', 'g': 'г', 'h': 'х', 'j': 'ж',
    'k': 'к', 'l': 'л', 'm': 'м', 'n': 'н', 'p': 'п', 'r': 'р', 's': 'с', 'ş': 'ш',
    't': 'т', 'v': 'в', 'y': 'й', 'z': 'з',
};

const CRH_LAT_SINGLE_DIGRAPH_CONSONANTS = {
    'ğ': 'гъ',
    'q': 'къ',
    'ñ': 'нъ',
};

// Iotated sequences: y + vowel -> [cyrillicChar, isFrontVowel]
const CRH_IOTATED_VOWELS = {
    'a': ['я', false],
    'â': ['я', true],
    'e': ['е', true],
    'o': ['ё', false],
    'ö': ['ё', true],
    'u': ['ю', false],
    'ü': ['ю', true],
};

// Context-free Latin vowels -> [cyrillicChar, isFrontVowel]
const CRH_SIMPLE_VOWELS = {
    'a': ['а', false],
    'i': ['и', true],
    'î': ['и', true],
    'ı': ['ы', false],
    'o': ['о', false],
    'u': ['у', false],
    'û': ['у', false],
};

const CRH_CYR_TO_LAT_CONSONANTS = {
    'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'ж': 'j', 'з': 'z', 'й': 'y',
    'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'п': 'p', 'р': 'r', 'с': 's',
    'т': 't', 'ф': 'f', 'х': 'h', 'һ': 'h', 'h': 'h', 'ц': 'ts', 'ч': 'ç',
    'ш': 'ş', 'щ': 'şç', "'": "'",
};

const CRH_CYR_DIGRAPHS = {
    'гъ': ['ğ', 'Ğ'],
    'къ': ['q', 'Q'],
    'нъ': ['ñ', 'Ñ'],
    'дж': ['c', 'C'],
};

function trLowerChar(ch) {
    if (ch === 'İ') return 'i';
    if (ch === 'I') return 'ı';
    return ch.toLowerCase();
}

function isUpperChar(ch) {
    return ch !== trLowerChar(ch);
}

function applyCrhCase(cyrLower, sampleChar, isAllCaps) {
    if (isAllCaps) {
        return cyrLower.toUpperCase();
    }
    if (isUpperChar(sampleChar)) {
        return cyrLower[0].toUpperCase() + cyrLower.slice(1);
    }
    return cyrLower;
}

function transliterateCrhWordLatToCyr(word) {
    const lettersOnly = word.replace(/'/g, '');
    const isAllCaps = lettersOnly.length > 1 && [...lettersOnly].every(isUpperChar);

    const chars = [...word];
    const n = chars.length;
    const out = [];
    let seenVowel = false;
    let lastVowelFront = false;
    let i = 0;

    while (i < n) {
        const ch = chars[i];
        if (ch === "'") {
            out.push("'");
            i++;
            continue;
        }

        const low = trLowerChar(ch);
        const nextLow = i + 1 < n && chars[i + 1] !== "'" ? trLowerChar(chars[i + 1]) : '';

        // 1. Multi-character consonant digraphs: şç -> щ, ts -> ц, ğ -> гъ, q -> къ, ñ -> нъ
        if (low === 'ş' && nextLow === 'ç') {
            out.push(applyCrhCase('щ', ch, isAllCaps));
            i += 2;
            continue;
        }
        if (low === 't' && nextLow === 's') {
            out.push(applyCrhCase('ц', ch, isAllCaps));
            i += 2;
            continue;
        }
        if (CRH_LAT_SINGLE_DIGRAPH_CONSONANTS[low]) {
            out.push(applyCrhCase(CRH_LAT_SINGLE_DIGRAPH_CONSONANTS[low], ch, isAllCaps));
            i++;
            continue;
        }

        // 2. Iotated sequences: ya/yâ -> я, ye -> е, yo/yö -> ё, yu/yü -> ю
        if (low === 'y' && CRH_IOTATED_VOWELS[nextLow]) {
            const [cyrVowel, isFront] = CRH_IOTATED_VOWELS[nextLow];
            out.push(applyCrhCase(cyrVowel, ch, isAllCaps));
            seenVowel = true;
            lastVowelFront = isFront;
            i += 2;
            continue;
        }

        // 3. Vowels
        if (CRH_LAT_VOWELS.has(low)) {
            if (CRH_SIMPLE_VOWELS[low]) {
                const [cyrVowel, isFront] = CRH_SIMPLE_VOWELS[low];
                out.push(applyCrhCase(cyrVowel, ch, isAllCaps));
                seenVowel = true;
                lastVowelFront = isFront;
                i++;
                continue;
            }

            const prevChar = i > 0 ? chars[i - 1] : '';
            const prevLow = prevChar && prevChar !== "'" ? trLowerChar(prevChar) : '';

            if (low === 'â') {
                const cyrV = i === 0 || prevChar === "'" ? 'а' : 'я';
                out.push(applyCrhCase(cyrV, ch, isAllCaps));
                seenVowel = true;
                lastVowelFront = true;
                i++;
                continue;
            }
            if (low === 'e') {
                const isInitialOrHiatus = i === 0 || prevChar === "'" || CRH_LAT_VOWELS.has(prevLow);
                out.push(applyCrhCase(isInitialOrHiatus ? 'э' : 'е', ch, isAllCaps));
                seenVowel = true;
                lastVowelFront = true;
                i++;
                continue;
            }
            if (low === 'ö' || low === 'ü') {
                const isO = low === 'ö';

                if (seenVowel || CRH_DENTAL_CONSONANTS.has(prevLow)) {
                    out.push(applyCrhCase(isO ? 'ё' : 'ю', ch, isAllCaps));
                    seenVowel = true;
                    lastVowelFront = true;
                    i++;
                    continue;
                }

                // Initial or post-velar/labial first-syllable ö/ü -> о/у (+ coda ь when needed)
                out.push(applyCrhCase(isO ? 'о' : 'у', ch, isAllCaps));
                seenVowel = true;
                lastVowelFront = true;

                // Check if closed syllable coda consonant needs soft sign `ь` (e.g. öz->озь, kün->кунь, köster->косьтер, mülk->мульк)
                const afterCodaLow = i + 2 < n && chars[i + 2] !== "'" ? trLowerChar(chars[i + 2]) : '';
                const codaClosesSyllable =
                    i + 1 < n &&
                    CRH_SOFT_CODA_CONSONANTS.has(nextLow) &&
                    (i + 2 === n || (!CRH_LAT_VOWELS.has(afterCodaLow) && chars[i + 2] !== "'"));

                if (codaClosesSyllable) {
                    const codaCyr = CRH_LAT_TO_CYR_CONSONANTS[nextLow] || nextLow;
                    out.push(applyCrhCase(codaCyr, chars[i + 1], isAllCaps));
                    out.push(isAllCaps ? 'Ь' : 'ь');
                    i += 2;
                    continue;
                }

                i++;
                continue;
            }
        }

        // 4. Consonants (including word-final front `-l` -> `-ль`, e.g., güzel -> гузель, degil -> дегиль)
        const mapped = CRH_LAT_TO_CYR_CONSONANTS[low];
        if (mapped) {
            out.push(applyCrhCase(mapped, ch, isAllCaps));
            if (low === 'l' && i === n - 1 && seenVowel && lastVowelFront) {
                out.push(isAllCaps ? 'Ь' : 'ь');
            }
        } else {
            out.push(ch);
        }
        i++;
    }

    return out.join('');
}

/**
 * Transliterate CRH Latin text to standard CRH Cyrillic
 */
export function transliterateCrhToCyrillic(text) {
    if (text === null || text === undefined || text === '') return '';
    return String(text).replace(
        /[A-Za-zÇçĞğİıÑñÖöŞşÜüÂâÎîÛû]+(?:'[A-Za-zÇçĞğİıÑñÖöŞşÜüÂâÎîÛû]+)*/g,
        transliterateCrhWordLatToCyr
    );
}

/**
 * Transliterate CRH Cyrillic text to standard CRH Latin
 */
export function transliterateCrhToLatin(text) {
    if (text === null || text === undefined || text === '') return '';
    const str = String(text);
    if (!/[\u0400-\u04FF]/.test(str)) return str;

    return str.replace(/[\u0400-\u04FFhH]+(?:'[\u0400-\u04FFhH]+)*/g, (word) => {
        const wLow = word.toLowerCase();
        const isFront =
            /[еиэь]/.test(wLow) ||
            (/[бвгджзклмнпрстфхцчшщ][ёюя]/.test(wLow) && !/[ыъ]/.test(wLow)) ||
            wLow.startsWith('буюк') ||
            wLow.startsWith('буюг') ||
            wLow.startsWith('бугунь');

        const isAllCaps = word.length > 1 && word === word.toUpperCase() && word !== word.toLowerCase();
        const chars = [...word];
        const out = [];
        let seenVowel = false;

        for (let i = 0; i < chars.length; i++) {
            const ch = chars[i];
            const low = ch.toLowerCase();
            const nextLow = i + 1 < chars.length ? chars[i + 1].toLowerCase() : '';
            const prevLow = i > 0 ? chars[i - 1].toLowerCase() : '';

            const digraph = CRH_CYR_DIGRAPHS[low + nextLow];
            if (digraph) {
                out.push(ch !== low ? digraph[1] : digraph[0]);
                i++;
                continue;
            }
            if (low === 'ь' || low === 'ъ') continue;

            const isVowelOrBoundary = i === 0 || /[аеёиоуыэюяьъ']/.test(prevLow);
            let rep = null;

            if (low === 'а') rep = 'a';
            else if (low === 'э') rep = 'e';
            else if (low === 'ы') rep = 'ı';
            else if (low === 'и') rep = 'i';
            else if (low === 'е') rep = isVowelOrBoundary ? 'ye' : 'e';
            else if (low === 'о') rep = !seenVowel && isFront ? 'ö' : 'o';
            else if (low === 'у') rep = (!seenVowel && isFront && !wLow.startsWith('мусульман')) || wLow.startsWith('бугунь') ? 'ü' : 'u';
            else if (low === 'ё') rep = isVowelOrBoundary ? (isFront ? 'yö' : 'yo') : 'ö';
            else if (low === 'ю') rep = isVowelOrBoundary ? (isFront ? 'yü' : 'yu') : 'ü';
            else if (low === 'я') rep = isVowelOrBoundary ? 'ya' : 'â';
            else rep = CRH_CYR_TO_LAT_CONSONANTS[low] ?? ch;

            if (/[аеёиоуыэюя]/.test(low)) seenVowel = true;

            if (ch !== low) {
                if (rep === 'i') out.push('İ');
                else if (rep === 'ı') out.push('I');
                else if (isAllCaps) out.push(rep.toUpperCase());
                else out.push(rep[0].toUpperCase() + rep.slice(1));
            } else {
                out.push(rep);
            }
        }
        return out.join('');
    });
}

export function transliterate(text, lang) {
    if (text === null || text === undefined || text === '') return '';
    const str = String(text);
    const map = SLAVIC_MAPS[lang];
    if (!map) return str;

    return [...str].map((char) => map[char] ?? char).join('');
}

/**
 * Convert CRH text between scripts
 * @param {string} text - Input text
 * @param {boolean} toCyrillic - If true, convert Latin to Cyrillic; if false, convert Cyrillic to Latin
 */
export function transliterateCrh(text, toCyrillic = false) {
    if (text === null || text === undefined || text === '') return '';
    const str = String(text);
    return toCyrillic ? transliterateCrhToCyrillic(str) : transliterateCrhToLatin(str);
}
