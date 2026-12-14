import test from 'node:test';
import assert from 'node:assert/strict';
import {
    transliterate,
    transliterateCrh,
    transliterateCrhToCyrillic,
    transliterateCrhToLatin,
} from '../src/utils/transliteration.js';

test('transliterate converts Russian and Ukrainian Cyrillic to Latin', () => {
    assert.equal(transliterate('Во имя Аллаха', 'ru'), 'Vo imya Allakha');
    assert.equal(transliterate('В ім’я Аллага', 'ua'), 'V im’ya Allaha');
    assert.equal(transliterate('Київ', 'ua'), 'Kyyiv');
    assert.equal(transliterate('Щука', 'ru'), 'SHCHuka');
    assert.equal(transliterate('unchanged', 'en'), 'unchanged');
    assert.equal(transliterate(null, 'ru'), '');
});

test('transliterateCrhToCyrillic handles digraphs, iotated vowels, soft codas, and casing', () => {
    assert.equal(transliterateCrhToCyrillic('Qırımtatarca'), 'Къырымтатарджа');
    assert.equal(transliterateCrhToCyrillic('ğalebe'), 'гъалебе');
    assert.equal(transliterateCrhToCyrillic('Allahnıñ'), 'Аллахнынъ');
    assert.equal(transliterateCrhToCyrillic('öz'), 'озь');
    assert.equal(transliterateCrhToCyrillic('kün'), 'кунь');
    assert.equal(transliterateCrhToCyrillic('mülk'), 'мульк');
    assert.equal(transliterateCrhToCyrillic('güzel'), 'гузель');
    assert.equal(transliterateCrhToCyrillic('degil'), 'дегиль');
    assert.equal(transliterateCrhToCyrillic('el-Fatiha'), 'эль-Фатиха');
    assert.equal(transliterateCrhToCyrillic('inkâr'), 'инкяр');
    assert.equal(transliterateCrhToCyrillic('QIRIM'), 'КЪЫРЫМ');
    assert.equal(transliterateCrhToCyrillic(''), '');
});

test('transliterateCrhToLatin handles digraphs, front-vowel harmony, and dotted I/İ', () => {
    assert.equal(transliterateCrhToLatin('Къырымтатарджа'), 'Qırımtatarca');
    assert.equal(transliterateCrhToLatin('Гъалебе'), 'Ğalebe');
    assert.equal(transliterateCrhToLatin('Иман'), 'İman');
    assert.equal(transliterateCrhToLatin('Ышыкъ'), 'Işıq');
    assert.equal(transliterateCrhToLatin('Буюк'), 'Büyük');
    assert.equal(transliterateCrhToLatin('Бугунь'), 'Bügün');
    assert.equal(transliterateCrhToLatin('already latin'), 'already latin');
});

test('transliterateCrh dispatches direction correctly', () => {
    assert.equal(transliterateCrh('Qırım', true), 'Къырым');
    assert.equal(transliterateCrh('Къырым', false), 'Qırım');
    assert.equal(transliterateCrh(undefined, true), '');
});
