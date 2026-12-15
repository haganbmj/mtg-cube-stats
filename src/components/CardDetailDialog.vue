<template>
    <el-dialog
        :model-value="visible"
        :modal="modal"
        width="90%"
        style="max-width: 1200px;"
        top="5vh"
        align-center
        :before-close="() => $emit('close')"
    >
        <template #header>
            <div v-if="activeCard" class="card-dialog-header">
                <div class="card-dialog-title-row">
                    <el-link
                        :href="scryfallCardUrl(activeCard)"
                        target="_blank"
                        type="default"
                        underline="never"
                    >
                        <span class="card-dialog-name">{{ activeCard.name }}</span>
                    </el-link>
                    <div class="card-dialog-title-tags">
                        <el-tooltip
                            v-if="displayRarity"
                            :disabled="!rarityDowngraded"
                            :content="'Downshifted from ' + capitalizeFirstLetter(activeCard.rarity ?? '')"
                            placement="bottom"
                            :hide-after="50"
                            :enterable="false"
                        >
                            <el-tag
                                size="small"
                                type="info"
                                :class="{ 'custom-color-tag': getRarityColor(displayRarity) }"
                                :color="getRarityColor(displayRarity)"
                                disable-transitions
                            >
                                <span class="rarity-tag-content">
                                    <span v-if="rarityDowngraded" class="rarity-downshift" aria-label="Downshifted">&#9660;</span>
                                    {{ capitalizeFirstLetter(displayRarity) }}
                                </span>
                            </el-tag>
                        </el-tooltip>
                        <el-tag
                            v-for="flag in flagTags"
                            :key="flag"
                            size="small"
                            class="custom-color-tag"
                            :color="getFlagTagColor(flag)"
                            disable-transitions
                        >
                            {{ flag }}
                        </el-tag>
                    </div>
                </div>
                <div class="card-dialog-subtitle">
                    <el-tooltip
                        v-if="activeCard.setCode"
                        :disabled="!setTypeLabel"
                        :content="setTypeLabel"
                        placement="bottom"
                        :hide-after="50"
                        :enterable="false"
                    >
                        <span class="card-set-info">
                            <SetSymbol
                                :setCode="activeCard.setCode"
                                :setName="activeCard.setName"
                                class="set-symbol-inline"
                            />{{ activeCard.setCode.toUpperCase() }}<template v-if="activeCard.setName"> &mdash; {{ activeCard.setName }}</template>
                        </span>
                    </el-tooltip>
                    <span v-if="activeCard.releaseDate">&middot; {{ activeCard.releaseDate }}</span>
                </div>
            </div>
        </template>

        <template v-if="activeCard">
            <el-row :gutter="20">
                <!-- Card Image Column -->
                <el-col :span="8" :xs="24" :sm="10" :md="8" class="card-image-col">
                    <div style="text-align: center;">
                        <el-image
                            :src="showFront ? activeCard.urlFront : activeCard.urlBack"
                            fit="contain"
                            :alt="showFront ? activeCard.name : (activeCard.name ?? '') + ' (back)'"
                            :class="'card-image ' + activeCard.setCode?.toLowerCase()"
                            style="width: 100%; aspect-ratio: 63 / 88;"
                        />
                        <div v-if="activeCard.urlBack" style="margin-top: 8px;">
                            <el-button size="small" @click="showFront = !showFront">
                                {{ showFront ? 'Show Back' : 'Show Front' }}
                            </el-button>
                        </div>
                    </div>

                    <div v-if="(activeCard.games ?? []).length > 0" class="tag-list card-games">
                        <el-tag
                            v-for="game in (activeCard.games ?? [])"
                            :key="game"
                            size="small"
                            type="info"
                            :class="{ 'custom-color-tag': getGameTagColor(game) }"
                            :color="getGameTagColor(game)"
                            disable-transitions
                        >
                            {{ game }}
                        </el-tag>
                    </div>

                    <div v-if="wordCountLabel" class="inline-line word-count-meta">
                        <span class="section-label">Words</span>
                        <span>{{ activeCard.oracleTextWordCountMinusParen }}</span>
                        <span v-if="activeCard.oracleTextWordCount != null" class="cell-secondary">{{ activeCard.oracleTextWordCount }} incl. reminder</span>
                    </div>

                    <div class="card-text-block">
                        <div v-if="activeCard.typeLine || activeCard.power != null" class="card-type-row">
                            <span class="card-type-line">{{ activeCard.typeLine }}</span>
                            <span v-if="activeCard.power != null" class="card-pt">{{ activeCard.power }} / {{ activeCard.toughness }}</span>
                        </div>

                        <div
                            v-if="activeCard.oracleText"
                            class="oracle-text"
                            v-html="renderManaSymbols(activeCard.oracleText)"
                        />

                        <div v-if="wordCountLabel" class="word-count">{{ wordCountLabel }}</div>
                    </div>

                </el-col>

                <!-- Card Details Column -->
                <el-col :span="16" :xs="24" :sm="14" :md="16">
                    <div class="stat-strip-container">
                        <div class="stat-strip">
                            <div v-for="stat in statStrip" :key="stat.label" class="stat-cell">
                                <div class="stat-label">{{ stat.label }}</div>
                                <div class="stat-value">{{ stat.value }}</div>
                            </div>
                        </div>
                    </div>

                    <div v-if="frequencyDataReady && inclusionRates.length > 0" class="detail-section">
                        <div class="section-label">Global Inclusion</div>
                        <div class="inclusion-grid">
                            <div v-for="cat in inclusionRates" :key="cat.value" class="inclusion-cell">
                                <div class="stat-label">{{ cat.label }}</div>
                                <div class="inclusion-percent">{{ cat.percent }}</div>
                                <div class="inclusion-counts">{{ cat.counts }}</div>
                            </div>
                        </div>
                    </div>

                    <div class="detail-section">
                        <div class="inclusion-filter">
                            <div class="inclusion-filter-group">
                                <div class="section-label">Cube Inclusions</div>
                                <el-button-group>
                                    <el-button
                                        v-for="opt in inclusionFilterOptions.inclusion"
                                        :key="opt.value"
                                        size="small"
                                        :type="inclusionFilter === opt.value ? 'primary' : 'default'"
                                        :disabled="opt.count === 0 && inclusionFilter !== opt.value"
                                        @click="toggleInclusionFilter(opt.value, $event)"
                                    >
                                        {{ opt.label }}<span class="filter-count">{{ opt.count }}</span>
                                    </el-button>
                                </el-button-group>
                            </div>
                            <div v-if="inclusionFilterOptions.reasons.length > 0" class="inclusion-filter-group inclusion-filter-reasons">
                                <div class="section-label">Exclusion Qualifier</div>
                                <el-button-group>
                                    <el-button
                                        v-for="opt in inclusionFilterOptions.reasons"
                                        :key="opt.value"
                                        size="small"
                                        :type="inclusionFilter === opt.value ? 'primary' : 'default'"
                                        :disabled="opt.count === 0 && inclusionFilter !== opt.value"
                                        @click="toggleInclusionFilter(opt.value, $event)"
                                    >
                                        {{ opt.label }}<span class="filter-count">{{ opt.count }}</span>
                                    </el-button>
                                </el-button-group>
                            </div>
                        </div>
                        <el-table :data="filteredInclusionRows" max-height="400" size="small" row-key="key" class="inclusion-table">
                            <el-table-column prop="status" label="Incl." width="70" sortable :sort-method="sortByIncluded">
                                <template #default="{ row }">
                                    <el-tag size="small" :type="row.status === 'Yes' ? 'success' : 'info'" disable-transitions>{{ row.status === 'Yes' ? 'Yes' : 'No' }}</el-tag>
                                </template>
                            </el-table-column>
                            <el-table-column prop="name" label="Cube" :min-width="isMobile ? 120 : 180" sortable :sort-method="sortByName">
                                <template #default="{ row }">
                                    <el-link :href="cubeCobraCubeUrl(row)" target="_blank" @click.prevent="openCubeDetailDialog(row.id)">{{ displayName(row) }}</el-link>
                                </template>
                            </el-table-column>
                            <el-table-column v-if="!isMobile" prop="owner" label="Owner" min-width="110" sortable :sort-method="sortByOwner" />
                            <el-table-column v-if="!isMobile" prop="size" label="Cards" width="80" align="right" sortable />
                            <el-table-column prop="newestRelease" label="Qualifier" :width="isMobile ? 110 : 120" sortable :sort-method="compareInclusionRows">
                                <template #default="{ row }">
                                    <el-tooltip
                                        v-if="getInclusionReason(row, activeCard.setCode)"
                                        :content="reasonTooltip(row)"
                                        placement="top"
                                        :hide-after="50"
                                        :enterable="false"
                                    >
                                        <span class="inclusion-reason">{{ getInclusionReason(row, activeCard.setCode) }}</span>
                                    </el-tooltip>
                                    <span v-else />
                                </template>
                            </el-table-column>
                        </el-table>
                    </div>

                    <div v-if="(activeCard.tags ?? []).length > 0" class="detail-section">
                        <div class="section-label">Tags</div>
                        <div class="tag-list">
                            <el-tag
                                v-for="tag in (activeCard.tags ?? [])"
                                :key="tag"
                                size="small"
                                type="info"
                                :class="{ 'custom-color-tag': getTagColor(tag) }"
                                :color="getTagColor(tag)"
                                disable-transitions
                                style="cursor: pointer;"
                                @click="appendTagFilter(tag)"
                            >{{ tag }}</el-tag>
                        </div>
                    </div>
                </el-col>
            </el-row>
        </template>

        <template v-if="!isMobile" #footer>
            <el-button @click="$emit('close')">Close</el-button>
        </template>
    </el-dialog>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useWindowSize } from '@vueuse/core';
import { capitalizeFirstLetter, getRarityColor, formatPrice, normalizeSortName, castInensitiveSort } from '../util/HelperFunctions';
import { renderManaSymbols } from '../util/ManaSymbols';
import { getScryfallCards } from '../util/CubeFunctions';
import { frequencyDataReady, resolveCardCount, resolveCubeCount, initFrequencyData } from '../util/CubeCobraFrequency';
import { getCardStats, initCardStats } from '../util/CubeCobraCardStats';
import { buildCubeInclusionRows, buildCubeSetProfile, compareInclusionRows, countInclusion, getCardFlagTags, getInclusionFilterOptions, getInclusionReason, getWordCountLabel, matchesInclusionFilter } from '../util/CardDetail';
import type { CubeInclusionRow, CubeSetProfile, InclusionFilter } from '../util/CardDetail';

initFrequencyData();
initCardStats();
import { displayName } from '../util/Snapshots';
import { cubeCobraCubeUrl, scryfallCardUrl } from '../util/ExternalLinks';
import type { Cube, CubeOverviewRow } from '../types';
import { openCubeDetailDialogKey } from '../types/injectionKeys';
import SetSymbol from './SetSymbol.vue';

const props = defineProps({
    visible: {
        type: Boolean,
        required: true,
    },
    modal: {
        type: Boolean,
        default: true,
    },
    oracleId: {
        type: String as () => string | null,
        default: null,
    },
    loadedCubes: {
        type: Object as () => Record<string, Cube>,
        required: true,
    },
    overviewTableData: {
        type: Array as () => CubeOverviewRow[],
        required: true,
    },
});

defineEmits(['close']);

const { width: windowWidth } = useWindowSize();
const isMobile = computed(() => windowWidth.value <= 760);

const openCubeDetailDialog = inject(openCubeDetailDialogKey, () => {});

const cardTableQuery = inject<Ref<string>>('cardTableQuery');

const appendTagFilter = (tag: string) => {
    if (!cardTableQuery) return;
    const clause = `tag:${tag}`;
    const current = cardTableQuery.value.trim();
    cardTableQuery.value = current ? `${current} ${clause}` : clause;
};

const showFront = ref(true);

const activeCard = computed(() => {
    if (!props.oracleId) return null;

    let cardData: any = null;
    const cubeKeys: string[] = [];
    let totalCount = 0;

    for (const [key, cube] of Object.entries(props.loadedCubes)) {
        for (const card of cube.cards) {
            if (card.oracleId === props.oracleId) {
                if (!cardData) cardData = card;
                if (!cubeKeys.includes(key)) {
                    cubeKeys.push(key);
                }
                totalCount++;
            }
        }
    }

    if (!cardData) {
        const scryfallCards = getScryfallCards();
        cardData = scryfallCards[props.oracleId] ?? null;
        if (!cardData) return null;
    }

    const fallbackStats = getCardStats(props.oracleId!);
    return {
        ...cardData,
        oracleId: props.oracleId,
        setCode: cardData.setCode?.toUpperCase() ?? '',
        cubes: cubeKeys,
        cubeCount: cubeKeys.length,
        count: totalCount,
        elo: cardData.elo ?? fallbackStats?.elo,
        popularity: cardData.popularity ?? fallbackStats?.popularity,
    };
});

watch(activeCard, () => {
    showFront.value = true;
});

const inclusionFilter = ref<InclusionFilter | null>(null);

watch(() => props.oracleId, () => {
    inclusionFilter.value = null;
});

const toggleInclusionFilter = (value: InclusionFilter, event: MouseEvent) => {
    inclusionFilter.value = inclusionFilter.value === value ? null : value;
    // Element Plus focus styling mimics the selected state, so drop focus after a pointer click.
    if (event.detail > 0) (event.currentTarget as HTMLElement | null)?.blur();
};

const cubeProfiles = computed(() => {
    const profiles: Record<string, CubeSetProfile> = {};
    for (const [key, cube] of Object.entries(props.loadedCubes)) profiles[key] = buildCubeSetProfile(cube.cards);
    return profiles;
});

const inclusionRows = computed(() => {
    if (!activeCard.value) return [];
    return buildCubeInclusionRows(props.loadedCubes, activeCard.value.cubes, activeCard.value, cubeProfiles.value);
});

const inclusionFilterOptions = computed(() => activeCard.value
    ? getInclusionFilterOptions(countInclusion(inclusionRows.value), activeCard.value)
    : { inclusion: [], reasons: [] });

const filteredInclusionRows = computed(() => inclusionRows.value.filter(row => matchesInclusionFilter(row.status, inclusionFilter.value)));

const sortByIncluded = (a: CubeInclusionRow, b: CubeInclusionRow) => Number(a.status !== 'Yes') - Number(b.status !== 'Yes');
const sortByName = (a: CubeInclusionRow, b: CubeInclusionRow) => castInensitiveSort(normalizeSortName(a.name), normalizeSortName(b.name));
const sortByOwner = (a: CubeInclusionRow, b: CubeInclusionRow) => castInensitiveSort(a.owner, b.owner);

const shortDate = (value: string | number) => new Date(value).toISOString().slice(0, 10);

const reasonTooltip = (row: CubeInclusionRow) => {
    const card = activeCard.value;
    let detail = '';
    if (row.status === 'HasSet') {
        detail = `Has ${row.setCardCount} ${row.setCardCount === 1 ? 'card' : 'cards'} from ${card?.setName ?? card?.setCode}`;
    } else if (row.status === 'NoSet') {
        detail = `Has cards released since ${card?.setName ?? card?.setCode}, but none from it`;
    } else if (row.status === 'PreSet') {
        detail = row.newestRelease
            ? `Newest card released ${row.newestRelease}, before this card (${card?.releaseDate})`
            : 'No dated cards';
    }
    return row.lastModified ? `${detail} · Last updated ${shortDate(row.lastModified)}` : detail;
};

const GLOBAL_RATE_CATEGORIES = [
    { label: 'All Cubes', value: 'total' },
    { label: 'Peasant', value: 'broad:peasant' },
    { label: 'Pauper', value: 'broad:pauper' },
] as const;

const inclusionRates = computed(() => {
    if (!activeCard.value?.oracleId) return [];
    const oracleId = activeCard.value.oracleId;
    return GLOBAL_RATE_CATEGORIES.flatMap(cat => {
        const cardCount = resolveCardCount(oracleId, cat.value);
        const cubeCount = resolveCubeCount(cat.value);
        if (cardCount == null || !cubeCount) return [];
        return [{
            label: cat.label,
            value: cat.value,
            percent: `${((cardCount / cubeCount) * 100).toFixed(1)}%`,
            counts: `${cardCount.toLocaleString()} / ${cubeCount.toLocaleString()}`,
        }];
    });
});

const flagTags = computed(() => activeCard.value ? getCardFlagTags(activeCard.value) : []);
const setTypeLabel = computed(() => {
    const setType = activeCard.value?.setType;
    return setType ? capitalizeFirstLetter(setType.replace(/_/g, ' ')) : '';
});
const displayRarity = computed(() => activeCard.value?.minRarity ?? activeCard.value?.rarity ?? null);
const rarityDowngraded = computed(() => {
    const card = activeCard.value;
    return !!card?.minRarity && !!card.rarity && card.minRarity !== card.rarity;
});
const wordCountLabel = computed(() => activeCard.value ? getWordCountLabel(activeCard.value) : null);

const statStrip = computed(() => {
    const card = activeCard.value;
    if (!card) return [];
    const dash = '—';
    return [
        { label: 'Elo', value: card.elo != null ? card.elo.toFixed(0) : dash },
        { label: 'Popularity', value: card.popularity != null ? `${card.popularity.toFixed(2)} %` : dash },
        { label: 'Cubes', value: String(card.cubeCount) },
        { label: 'Total Count', value: String(card.count) },
        { label: 'Min USD', value: card.minPriceUsd != null ? `$${formatPrice(card.minPriceUsd)}` : dash },
        { label: 'Min Tix', value: card.minPriceTix != null ? formatPrice(card.minPriceTix) : dash },
    ];
});

const tagsMeta = [
    { value: 'counterspell', color: '#1a6e9e' },
    { value: 'draw', color: '#1c5fb8' },
    { value: 'flicker', color: '#b36b00' },
    { value: 'ramp', color: '#2e7d4f' },
    { value: 'removal', color: '#b33a2a' },
    { value: 'token', color: '#8a6d00' },
    { value: 'tutor', color: '#5c3d99' },
];

const FLAG_TAG_COLORS: Record<string, string> = {
    'Universes Beyond': '#a3306b',
    'Supplemental': '#94512a',
};

const getFlagTagColor = (flag: string) => FLAG_TAG_COLORS[flag];

const gamesMeta = [
    { value: 'paper', color: '#1e6b1e' },
    { value: 'mtgo', color: '#3a6d8c' },
    { value: 'arena', color: '#7a3d78' },
];

const getTagColor = (tag: string) => {
    return tagsMeta.find(t => t.value.toLowerCase() === tag.toLowerCase())?.color;
};

const getGameTagColor = (game: string) => {
    return gamesMeta.find(g => g.value.toLowerCase() === game.toLowerCase())?.color;
};
</script>

<style scoped>
.set-symbol-inline {
    margin-right: 6px;
    font-size: 1.1em;
}

.card-dialog-header {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
}

.card-dialog-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 20px;
}

.card-dialog-title-tags {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
}

.card-dialog-subtitle {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 8px;
    font-size: 0.875rem;
    color: var(--el-text-color-secondary);
}

.card-set-info {
    display: inline-flex;
    align-items: center;
}

.card-dialog-name {
    font-size: 1.25rem;
    font-weight: 600;
}

/* Matches Element Plus's xs breakpoint, where the dialog collapses to one column. */
@media (max-width: 767px) {
    .card-text-block {
        display: none;
    }

    .inline-line.word-count-meta {
        margin-top: 12px;
    }

    .card-image-col {
        padding-bottom: 16px;
    }
}

@media (min-width: 768px) {
    .inline-line.word-count-meta {
        display: none;
    }
}

.card-games {
    justify-content: center;
    margin-top: 12px;
}

.card-text-block {
    margin-top: 16px;
}

.card-type-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    font-size: 0.875rem;
    font-weight: 600;
}

.card-pt {
    white-space: nowrap;
}

.word-count {
    margin-top: 6px;
    font-size: 0.75rem;
    color: var(--el-text-color-secondary);
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

/* Six stats only ever lay out as 6x1, 3x2, or 2x3 so no row has a lone cell. */
.stat-strip-container {
    container-type: inline-size;
}

.stat-strip {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
}

@container (min-width: 330px) {
    .stat-strip {
        grid-template-columns: repeat(3, 1fr);
    }
}

@container (min-width: 660px) {
    .stat-strip {
        grid-template-columns: repeat(6, 1fr);
    }
}

.stat-cell {
    padding: 8px 10px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 4px;
}

.stat-label {
    font-size: 0.75rem;
    color: var(--el-text-color-secondary);
}

.stat-value {
    font-size: 1.125rem;
    font-weight: 600;
}

.detail-section {
    margin-top: 16px;
}

.section-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--el-text-color-secondary);
    margin-bottom: 6px;
}

.inline-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
}

.inline-line .section-label {
    margin-bottom: 0;
    min-width: 72px;
}

.inclusion-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
}

.inclusion-cell {
    padding: 6px 10px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 4px;
}

.inclusion-percent {
    font-size: 1rem;
    font-weight: 600;
}

.inclusion-counts {
    font-size: 0.75rem;
    color: var(--el-text-color-secondary);
}

.rarity-tag-content {
    display: inline-flex;
    align-items: center;
    gap: 3px;
}

.rarity-downshift {
    font-size: 0.75em;
    user-select: none;
}

.inclusion-filter {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-bottom: 8px;
}

.inclusion-filter-group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
}

.inclusion-filter-group .section-label {
    margin-bottom: 4px;
}

.inclusion-filter-reasons {
    margin-left: auto;
    align-items: flex-end;
}

@media (max-width: 767px) {
    .inclusion-filter-reasons {
        margin-left: 0;
        align-items: flex-start;
    }
}

.inclusion-filter .el-button--default:hover {
    background-color: var(--el-fill-color-light);
    border-color: var(--el-border-color);
    color: var(--el-text-color-primary);
}

.filter-count {
    margin-left: 6px;
    font-weight: 300;
    opacity: 0.65;
}

.inclusion-reason {
    color: var(--el-text-color-secondary);
}

.oracle-text {
    margin-top: 12px;
    font-size: 0.875rem;
    line-height: 1.6;
    white-space: pre-line;
    color: var(--el-text-color-primary);
}

.oracle-text .ms {
    font-size: 1em;
    vertical-align: middle;
}

:deep(.custom-color-tag) {
    color: #fff !important;
    border-color: transparent !important;
}

</style>
