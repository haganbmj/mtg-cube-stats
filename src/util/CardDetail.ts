import type { CubeCard } from '../types';
import { capitalizeFirstLetter } from './HelperFunctions';

type FlagSource = Pick<CubeCard, 'isUniversesBeyond' | 'isSupplementalProduct' | 'makesTokens' | 'layout'>;

export const getCardFlagTags = (card: FlagSource): string[] => {
    const tags: string[] = [];
    if (card.isUniversesBeyond) tags.push('Universes Beyond');
    if (card.isSupplementalProduct) tags.push('Supplemental');
    if (card.makesTokens) tags.push('Makes Tokens');
    if (card.layout && card.layout !== 'normal') tags.push(capitalizeFirstLetter(card.layout));
    return tags;
};

type WordCountSource = Pick<CubeCard, 'oracleText' | 'oracleTextWordCount' | 'oracleTextWordCountMinusParen'>;

export const getWordCountLabel = (card: WordCountSource): string | null => {
    if (!card.oracleText || card.oracleTextWordCountMinusParen == null) return null;
    const base = `${card.oracleTextWordCountMinusParen} words`;
    return card.oracleTextWordCount != null ? `${base} (${card.oracleTextWordCount} incl. reminder)` : base;
};
