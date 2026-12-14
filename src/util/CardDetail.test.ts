import { describe, it, expect } from 'vitest';
import { getCardFlagTags } from './CardDetail';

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
