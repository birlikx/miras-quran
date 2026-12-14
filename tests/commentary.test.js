import test from 'node:test';
import assert from 'node:assert/strict';
import { isListMarkerClose, parseCommentaryBlocks } from '../src/utils/commentary.js';

test('parseCommentaryBlocks keeps short parentheticals inline', () => {
    const blocks = parseCommentaryBlocks('Hamd (maqtav ve maqtalmaq) Allahqa aittir.');
    assert.deepEqual(blocks, [
        { type: 'text', value: 'Hamd ' },
        { type: 'text', value: '(maqtav ve maqtalmaq)' },
        { type: 'text', value: ' Allahqa aittir.' },
    ]);
});

test('parseCommentaryBlocks collapses long parenthetical commentary', () => {
    const blocks = parseCommentaryBlocks(
        'Verse text (this is a much longer exegetical commentary block with many words) ending.'
    );
    assert.deepEqual(blocks, [
        { type: 'text', value: 'Verse text ' },
        {
            type: 'commentary',
            value: 'this is a much longer exegetical commentary block with many words',
            parenIdx: 0,
        },
        { type: 'text', value: ' ending.' },
    ]);
});

test('parseCommentaryBlocks respects nested parens and internal list markers', () => {
    const text =
        'Main text (Note with list: a). First explanation item here; b). Second explanation item (nested) here.) Tail.';
    const blocks = parseCommentaryBlocks(text);
    assert.equal(blocks.length, 3);
    assert.equal(blocks[1].type, 'commentary');
    assert.equal(
        blocks[1].value,
        'Note with list: a). First explanation item here; b). Second explanation item (nested) here.'
    );
    assert.equal(blocks[2].value, ' Tail.');
});

test('isListMarkerClose detects internal list markers without false positives', () => {
    const s = '(a). First item; b). Second item)';
    assert.equal(isListMarkerClose(s, 0, 2), true);
    assert.equal(isListMarkerClose(s, 0, s.length - 1), false);
});

test('parseCommentaryBlocks preserves literal text for unbalanced parentheses', () => {
    const blocks = parseCommentaryBlocks('Before (unclosed commentary text');
    assert.deepEqual(blocks, [
        { type: 'text', value: 'Before ' },
        { type: 'text', value: '(unclosed commentary text' },
    ]);
});
