import type { Cube, CubeCard } from '../types';
import { castInensitiveSort, normalizeSortName } from './HelperFunctions';

type FlagSource = Pick<CubeCard, 'isUniversesBeyond' | 'isSupplementalProduct'>;

export const getCardFlagTags = (card: FlagSource): string[] => {
    const tags: string[] = [];
    if (card.isUniversesBeyond) tags.push('Universes Beyond');
    if (card.isSupplementalProduct) tags.push('Supplemental');
    return tags;
};

type WordCountSource = Pick<CubeCard, 'oracleText' | 'oracleTextWordCount' | 'oracleTextWordCountMinusParen'>;

export const getWordCountLabel = (card: WordCountSource): string | null => {
    if (!card.oracleText || card.oracleTextWordCountMinusParen == null) return null;
    const base = `${card.oracleTextWordCountMinusParen} words`;
    return card.oracleTextWordCount != null ? `${base} (${card.oracleTextWordCount} incl. reminder)` : base;
};

export type InclusionStatus = 'Yes' | 'HasSet' | 'NoSet' | 'PreSet' | 'No';

export const INCLUSION_ORDER: Record<InclusionStatus, number> = {
    Yes: 0,
    HasSet: 1,
    No: 1,
    NoSet: 2,
    PreSet: 3,
};

export interface CubeSetProfile {
    setCounts: Map<string, number>;
    newestRelease?: string;
}

export const buildCubeSetProfile = (cards: Pick<CubeCard, 'setCode' | 'releaseDate'>[]): CubeSetProfile => {
    const setCounts = new Map<string, number>();
    let newestRelease: string | undefined;
    for (const card of cards) {
        if (card.setCode) {
            const code = card.setCode.toLowerCase();
            setCounts.set(code, (setCounts.get(code) ?? 0) + 1);
        }
        if (card.releaseDate && (!newestRelease || card.releaseDate > newestRelease)) newestRelease = card.releaseDate;
    }
    return { setCounts, newestRelease };
};

export interface CubeInclusionRow {
    key: string;
    id: string;
    name: string;
    owner?: string;
    size: number;
    lastModified?: string | number;
    baseCubeId?: string;
    snapshotDate?: number;
    newestRelease?: string;
    setCardCount: number;
    status: InclusionStatus;
}

type InclusionCube = Pick<Cube, 'id' | 'name' | 'lastModified' | 'baseCubeId' | 'snapshotDate'> & {
    owner?: string;
    cards: Pick<CubeCard, 'setCode' | 'releaseDate'>[];
};

interface InclusionTarget {
    setCode?: string;
    releaseDate?: string;
}

const resolveStatus = (included: boolean, profile: CubeSetProfile, target: InclusionTarget): InclusionStatus => {
    if (included) return 'Yes';
    if (!target.setCode || !target.releaseDate) return 'No';
    if (profile.setCounts.has(target.setCode.toLowerCase())) return 'HasSet';
    if (profile.newestRelease && profile.newestRelease >= target.releaseDate) return 'NoSet';
    return 'PreSet';
};

export const compareInclusionRows = (a: CubeInclusionRow, b: CubeInclusionRow): number => {
    const byStatus = INCLUSION_ORDER[a.status] - INCLUSION_ORDER[b.status];
    if (byStatus) return byStatus;
    if (a.status === 'PreSet' && a.newestRelease !== b.newestRelease) {
        if (!a.newestRelease) return 1;
        if (!b.newestRelease) return -1;
        return a.newestRelease < b.newestRelease ? 1 : -1;
    }
    return 0;
};

export const buildCubeInclusionRows = (
    cubes: Record<string, InclusionCube>,
    includedKeys: string[],
    target: InclusionTarget,
    profiles?: Record<string, CubeSetProfile>,
): CubeInclusionRow[] => {
    const included = new Set(includedKeys);
    return Object.entries(cubes)
        .map(([key, cube]): CubeInclusionRow => {
            const profile = profiles?.[key] ?? buildCubeSetProfile(cube.cards);
            return {
                key,
                id: cube.id,
                name: cube.name,
                owner: cube.owner,
                size: cube.cards.length,
                lastModified: cube.lastModified,
                baseCubeId: cube.baseCubeId,
                snapshotDate: cube.snapshotDate,
                newestRelease: profile.newestRelease,
                setCardCount: target.setCode ? profile.setCounts.get(target.setCode.toLowerCase()) ?? 0 : 0,
                status: resolveStatus(included.has(key), profile, target),
            };
        })
        .sort((a, b) => compareInclusionRows(a, b)
            || castInensitiveSort(normalizeSortName(a.name), normalizeSortName(b.name)));
};

export const getInclusionReason = (row: Pick<CubeInclusionRow, 'status' | 'newestRelease'>, setCode?: string): string => {
    if (row.status === 'HasSet') return `Has ${(setCode ?? '').toUpperCase()} cards`;
    if (row.status === 'NoSet') return `No ${(setCode ?? '').toUpperCase()} cards`;
    if (row.status === 'PreSet') return `Newest: ${row.newestRelease ? row.newestRelease.slice(0, 7) : '—'}`;
    return '';
};

export const countInclusion = (rows: CubeInclusionRow[]): Record<InclusionStatus, number> => {
    const counts: Record<InclusionStatus, number> = { Yes: 0, HasSet: 0, NoSet: 0, PreSet: 0, No: 0 };
    for (const row of rows) counts[row.status]++;
    return counts;
};

export type InclusionFilter = 'Yes' | 'No' | 'HasSet' | 'NoSet' | 'PreSet';

export interface InclusionFilterOption {
    value: InclusionFilter;
    label: string;
    count: number;
}

export const getInclusionFilterOptions = (
    counts: Record<InclusionStatus, number>,
    card: InclusionTarget,
): { inclusion: InclusionFilterOption[]; reasons: InclusionFilterOption[] } => {
    const notIncluded = counts.HasSet + counts.NoSet + counts.PreSet + counts.No;
    const inclusion: InclusionFilterOption[] = [
        { value: 'Yes', label: 'Yes', count: counts.Yes },
        { value: 'No', label: 'No', count: notIncluded },
    ];
    if (!card.setCode || !card.releaseDate) return { inclusion, reasons: [] };
    const set = card.setCode.toUpperCase();
    return {
        inclusion,
        reasons: [
            { value: 'HasSet', label: `Has ${set}`, count: counts.HasSet },
            { value: 'NoSet', label: `No ${set}`, count: counts.NoSet },
            { value: 'PreSet', label: `Pre-${set}`, count: counts.PreSet },
        ],
    };
};

export const matchesInclusionFilter = (status: InclusionStatus, filter: InclusionFilter | null): boolean => {
    if (filter === null) return true;
    if (filter === 'No') return status !== 'Yes';
    return status === filter;
};

export interface MostRecentSet {
    setCode: string;
    setName?: string;
    releaseDate: string;
}

export const getMostRecentSet = (cards: Pick<CubeCard, 'setCode' | 'setName' | 'releaseDate'>[]): MostRecentSet | null => {
    let newest: string | undefined;
    for (const card of cards) {
        if (card.setCode && card.releaseDate && (!newest || card.releaseDate > newest)) newest = card.releaseDate;
    }
    if (!newest) return null;

    const candidates = new Map<string, { set: MostRecentSet; count: number }>();
    for (const card of cards) {
        if (card.releaseDate !== newest || !card.setCode) continue;
        const key = card.setCode.toLowerCase();
        const entry = candidates.get(key);
        if (entry) entry.count++;
        else candidates.set(key, { set: { setCode: card.setCode, setName: card.setName, releaseDate: newest }, count: 1 });
    }
    const [best] = [...candidates.values()].sort((a, b) => b.count - a.count || a.set.setCode.localeCompare(b.set.setCode));
    return best.set;
};
