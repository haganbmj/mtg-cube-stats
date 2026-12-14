import { describe, it, expect } from 'vitest';
import { getCardFlagTags, getWordCountLabel } from './CardDetail';

describe('getCardFlagTags', () => {
    it('returns nothing for a plain normal card', () => {
        expect(getCardFlagTags({ layout: 'normal' })).toEqual([]);
    });

    it('includes only true flags, in order', () => {
        expect(getCardFlagTags({ isUniversesBeyond: true, isSupplementalProduct: false, makesTokens: true, layout: 'normal' }))
            .toEqual(['Universes Beyond', 'Makes Tokens']);
    });

    it('includes non-normal layout capitalized', () => {
        expect(getCardFlagTags({ isSupplementalProduct: true, layout: 'transform' })).toEqual(['Supplemental', 'Transform']);
    });

    it('ignores missing layout', () => {
        expect(getCardFlagTags({})).toEqual([]);
    });
});

describe('getWordCountLabel', () => {
    it('hides the label for vanilla cards with empty oracle text', () => {
        expect(getWordCountLabel({ oracleText: '', oracleTextWordCount: 0, oracleTextWordCountMinusParen: 0 })).toBeNull();
    });

    it('formats counts including reminder text', () => {
        expect(getWordCountLabel({ oracleText: 'Flying', oracleTextWordCount: 5, oracleTextWordCountMinusParen: 1 }))
            .toBe('1 words (5 incl. reminder)');
    });

    it('omits the reminder suffix when the total is missing', () => {
        expect(getWordCountLabel({ oracleText: 'Flying', oracleTextWordCountMinusParen: 1 })).toBe('1 words');
    });
});
