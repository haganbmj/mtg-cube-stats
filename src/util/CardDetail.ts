import type { Cube, CubeCard } from '../types';
import { capitalizeFirstLetter, castInensitiveSort, isNotUpdatedSinceRelease, normalizeSortName } from './HelperFunctions';

type FlagSource = Pick<CubeCard, 'isUniversesBeyond' | 'isSupplementalProduct'>;

export const getCardFlagTags = (card: FlagSource): string[] => {
    const tags: string[] = [];
    if (card.isUniversesBeyond) tags.push('Universes Beyond');
    if (card.isSupplementalProduct) tags.push('Supplemental');
    return tags;
};

export const getLayoutTag = (card: Pick<CubeCard, 'layout'>): string | null => {
    return card.layout && card.layout !== 'normal' ? capitalizeFirstLetter(card.layout) : null;
};

type WordCountSource = Pick<CubeCard, 'oracleText' | 'oracleTextWordCount' | 'oracleTextWordCountMinusParen'>;

export const getWordCountLabel = (card: WordCountSource): string | null => {
    if (!card.oracleText || card.oracleTextWordCountMinusParen == null) return null;
    const base = `${card.oracleTextWordCountMinusParen} words`;
    return card.oracleTextWordCount != null ? `${base} (${card.oracleTextWordCount} incl. reminder)` : base;
};

export type InclusionStatus = 'Yes' | 'Not Updated' | 'No';

export const INCLUSION_ORDER: Record<InclusionStatus, number> = {
    'Yes': 0,
    'No': 1,
    'Not Updated': 2,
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
    status: InclusionStatus;
}

type InclusionCube = Pick<Cube, 'id' | 'name' | 'lastModified' | 'baseCubeId' | 'snapshotDate'> & { owner?: string; cards: unknown[] };

export const buildCubeInclusionRows = (
    cubes: Record<string, InclusionCube>,
    includedKeys: string[],
    releaseDate?: string,
): CubeInclusionRow[] => {
    const included = new Set(includedKeys);
    return Object.entries(cubes)
        .map(([key, cube]): CubeInclusionRow => {
            let status: InclusionStatus = 'No';
            if (included.has(key)) status = 'Yes';
            else if (isNotUpdatedSinceRelease(cube.lastModified, releaseDate)) status = 'Not Updated';
            return {
                key,
                id: cube.id,
                name: cube.name,
                owner: cube.owner,
                size: cube.cards.length,
                lastModified: cube.lastModified,
                baseCubeId: cube.baseCubeId,
                snapshotDate: cube.snapshotDate,
                status,
            };
        })
        .sort((a, b) => (INCLUSION_ORDER[a.status] - INCLUSION_ORDER[b.status])
            || castInensitiveSort(normalizeSortName(a.name), normalizeSortName(b.name)));
};

export const countInclusion = (rows: CubeInclusionRow[]): Record<InclusionStatus, number> => {
    const counts: Record<InclusionStatus, number> = { 'Yes': 0, 'Not Updated': 0, 'No': 0 };
    for (const row of rows) counts[row.status]++;
    return counts;
};
