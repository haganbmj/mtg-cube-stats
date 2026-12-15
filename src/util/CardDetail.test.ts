import { describe, it, expect } from 'vitest';
import { buildCubeInclusionRows, buildCubeSetProfile, countInclusion, getCardFlagTags, getInclusionFilterOptions, getInclusionReason, getMostRecentSet, getWordCountLabel, matchesInclusionFilter } from './CardDetail';

describe('getCardFlagTags', () => {
    it('returns nothing for a plain card', () => {
        expect(getCardFlagTags({})).toEqual([]);
    });

    it('includes only Universes Beyond and Supplemental, ignoring Makes Tokens and layout', () => {
        const card = { isUniversesBeyond: true, isSupplementalProduct: true, makesTokens: true, layout: 'transform' };
        expect(getCardFlagTags(card)).toEqual(['Universes Beyond', 'Supplemental']);
    });
});

describe('buildCubeSetProfile', () => {
    it('counts cards per lowercased set code and finds the newest release date', () => {
        const profile = buildCubeSetProfile([
            { setCode: 'TLA', releaseDate: '2025-11-21' },
            { setCode: 'lea', releaseDate: '1993-08-05' },
            { setCode: 'tla', releaseDate: '2025-11-21' },
            { setCode: undefined, releaseDate: undefined },
        ]);
        expect(Object.fromEntries(profile.setCounts)).toEqual({ lea: 1, tla: 2 });
        expect(profile.newestRelease).toBe('2025-11-21');
    });
});

describe('getMostRecentSet', () => {
    it('returns the set of the newest card', () => {
        expect(getMostRecentSet([
            { setCode: 'lea', setName: 'Limited Edition Alpha', releaseDate: '1993-08-05' },
            { setCode: 'TLA', setName: 'Avatar: The Last Airbender', releaseDate: '2025-11-21' },
        ])).toEqual({ setCode: 'TLA', setName: 'Avatar: The Last Airbender', releaseDate: '2025-11-21' });
    });

    it('breaks same-day ties by card count in the cube', () => {
        expect(getMostRecentSet([
            { setCode: 'tle', releaseDate: '2025-11-21' },
            { setCode: 'tla', releaseDate: '2025-11-21' },
            { setCode: 'tla', releaseDate: '2025-11-21' },
        ])?.setCode).toBe('tla');
    });

    it('returns null when no card is dated', () => {
        expect(getMostRecentSet([{ setCode: 'cus' }, {}])).toBeNull();
    });
});

describe('buildCubeInclusionRows', () => {
    const card = (setCode: string, releaseDate: string) => ({ setCode, releaseDate });
    const cube = (id: string, name: string, cards: { setCode?: string; releaseDate?: string }[], lastModified?: string) =>
        ({ id, name, owner: 'o', cards, lastModified });
    const target = { setCode: 'TLA', releaseDate: '2025-11-21' };
    const cubes = {
        yes: cube('yes', 'Yes Cube', [card('tla', '2025-11-21')]),
        has: cube('has', 'Has Cube', [card('tla', '2025-11-21'), card('lea', '1993-08-05')]),
        noset: cube('noset', 'NoSet Cube', [card('sos', '2026-04-24')]),
        sameday: cube('sameday', 'SameDay Cube', [card('tlc', '2025-11-21')]),
        pre: cube('pre', 'Pre Cube', [card('eoe', '2025-08-01')], '2026-01-02'),
        older: cube('older', 'Older Cube', [card('lea', '1993-08-05')]),
        empty: cube('empty', 'Empty Cube', []),
    };

    it('assigns Yes, HasSet, NoSet and PreSet, ignoring last modified', () => {
        const rows = buildCubeInclusionRows(cubes, ['yes'], target);
        const byKey = Object.fromEntries(rows.map(r => [r.key, r.status]));
        expect(byKey).toEqual({
            yes: 'Yes', has: 'HasSet', noset: 'NoSet', sameday: 'NoSet', pre: 'PreSet', older: 'PreSet', empty: 'PreSet',
        });
    });

    it('falls back to plain No when the card has no set or release date', () => {
        const rows = buildCubeInclusionRows(cubes, ['yes'], {});
        expect(new Set(rows.filter(r => r.key !== 'yes').map(r => r.status))).toEqual(new Set(['No']));
    });

    it('orders Yes, HasSet, NoSet, then PreSet by newest card descending', () => {
        const rows = buildCubeInclusionRows(cubes, ['yes'], target);
        expect(rows.map(r => r.key)).toEqual(['yes', 'has', 'noset', 'sameday', 'pre', 'older', 'empty']);
    });

    it('uses precomputed profiles when provided', () => {
        const profiles = { noset: { setCounts: new Map([['tla', 3]]), newestRelease: '2026-01-01' } };
        const rows = buildCubeInclusionRows({ noset: cubes.noset }, [], target, profiles);
        expect(rows[0]).toMatchObject({ status: 'HasSet', setCardCount: 3 });
    });

    it('carries cube size, newest release and snapshot fields', () => {
        const rows = buildCubeInclusionRows({ s: { ...cubes.pre, baseCubeId: 'base', snapshotDate: 123 } }, [], target);
        expect(rows[0]).toMatchObject({ size: 1, newestRelease: '2025-08-01', baseCubeId: 'base', snapshotDate: 123 });
    });

    it('counts rows per status', () => {
        const rows = buildCubeInclusionRows(cubes, ['yes'], target);
        expect(countInclusion(rows)).toEqual({ Yes: 1, HasSet: 1, NoSet: 2, PreSet: 3, No: 0 });
    });

    it('labels reasons factually', () => {
        const rows = Object.fromEntries(buildCubeInclusionRows(cubes, ['yes'], target).map(r => [r.key, r]));
        expect(getInclusionReason(rows.yes, 'tla')).toBe('');
        expect(getInclusionReason(rows.has, 'tla')).toBe('Has TLA cards');
        expect(getInclusionReason(rows.noset, 'tla')).toBe('No TLA cards');
        expect(getInclusionReason(rows.pre, 'tla')).toBe('Newest: 2025-08');
        expect(getInclusionReason(rows.empty, 'tla')).toBe('Newest: —');
    });
});

describe('getInclusionFilterOptions', () => {
    const counts = { Yes: 3, HasSet: 2, NoSet: 1, PreSet: 4, No: 0 };

    it('splits Yes/No from set-based reason filters', () => {
        expect(getInclusionFilterOptions(counts, { setCode: 'tla', releaseDate: '2025-11-21' })).toEqual({
            inclusion: [{ value: 'Yes', label: 'Yes', count: 3 }, { value: 'No', label: 'No', count: 7 }],
            reasons: [
                { value: 'HasSet', label: 'Has TLA', count: 2 },
                { value: 'NoSet', label: 'No TLA', count: 1 },
                { value: 'PreSet', label: 'Pre-TLA', count: 4 },
            ],
        });
    });

    it('omits reason filters for cards without a release date', () => {
        const result = getInclusionFilterOptions({ Yes: 3, HasSet: 0, NoSet: 0, PreSet: 0, No: 0 }, { setCode: 'CUSTOM' });
        expect(result).toEqual({ inclusion: [{ value: 'Yes', label: 'Yes', count: 3 }, { value: 'No', label: 'No', count: 0 }], reasons: [] });
    });
});

describe('matchesInclusionFilter', () => {
    it('treats No as every non-included status', () => {
        expect(['HasSet', 'NoSet', 'PreSet', 'No'].every(status => matchesInclusionFilter(status as never, 'No'))).toBe(true);
        expect(matchesInclusionFilter('Yes', 'No')).toBe(false);
    });

    it('matches reason filters exactly and passes everything when unset', () => {
        expect(matchesInclusionFilter('NoSet', 'NoSet')).toBe(true);
        expect(matchesInclusionFilter('PreSet', 'NoSet')).toBe(false);
        expect(matchesInclusionFilter('Yes', null)).toBe(true);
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
