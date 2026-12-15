import { describe, it, expect } from 'vitest';
import { buildCubeInclusionRows, countInclusion, getCardFlagTags, getLayoutTag, getWordCountLabel } from './CardDetail';

describe('getCardFlagTags', () => {
    it('returns nothing for a plain card', () => {
        expect(getCardFlagTags({})).toEqual([]);
    });

    it('includes only Universes Beyond and Supplemental, ignoring Makes Tokens and layout', () => {
        const card = { isUniversesBeyond: true, isSupplementalProduct: true, makesTokens: true, layout: 'transform' };
        expect(getCardFlagTags(card)).toEqual(['Universes Beyond', 'Supplemental']);
    });
});

describe('getLayoutTag', () => {
    it('returns null for normal or missing layout', () => {
        expect(getLayoutTag({ layout: 'normal' })).toBeNull();
        expect(getLayoutTag({})).toBeNull();
    });

    it('capitalizes non-normal layouts', () => {
        expect(getLayoutTag({ layout: 'transform' })).toBe('Transform');
    });
});

describe('buildCubeInclusionRows', () => {
    const cube = (id: string, name: string, lastModified?: string) => ({ id, name, owner: 'o', cards: [{}, {}] as never[], lastModified });
    const cubes = {
        a: cube('a', 'Zeta', '2025-01-01'),
        b: cube('b', 'Alpha', '2024-01-01'),
        c: cube('c', 'Beta'),
        d: cube('d', 'Gamma', '2026-01-01'),
    };

    it('assigns Yes, Not Updated and No by inclusion and last modified vs release', () => {
        const rows = buildCubeInclusionRows(cubes, ['a'], '2025-06-01');
        const byKey = Object.fromEntries(rows.map(r => [r.key, r.status]));
        expect(byKey).toEqual({ a: 'Yes', b: 'Not Updated', c: 'No', d: 'No' });
    });

    it('orders by status (Yes, No, Not Updated) then name', () => {
        const rows = buildCubeInclusionRows(cubes, ['a'], '2025-06-01');
        expect(rows.map(r => r.name)).toEqual(['Zeta', 'Beta', 'Gamma', 'Alpha']);
    });

    it('carries cube size from the card list', () => {
        expect(buildCubeInclusionRows(cubes, [], undefined)[0].size).toBe(2);
    });

    it('carries snapshot fields for display names and links', () => {
        const rows = buildCubeInclusionRows({ s: { ...cube('s', 'Snap'), baseCubeId: 'base', snapshotDate: 123 } }, [], undefined);
        expect(rows[0]).toMatchObject({ baseCubeId: 'base', snapshotDate: 123 });
    });

    it('counts rows per status', () => {
        const rows = buildCubeInclusionRows(cubes, ['a'], '2025-06-01');
        expect(countInclusion(rows)).toEqual({ 'Yes': 1, 'Not Updated': 1, 'No': 2 });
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
