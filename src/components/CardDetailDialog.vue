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
                <el-link
                    :href="scryfallCardUrl(activeCard)"
                    target="_blank"
                    type="default"
                    underline="never"
                    style="margin-left: 0.75rem; font-size: 0.875rem;"
                >
                    <span class="card-dialog-name">{{ activeCard.name }}</span>
                    <el-icon class="el-icon--right"><Link /></el-icon>
                </el-link>
            </div>
        </template>

        <template v-if="activeCard">
            <el-row :gutter="20">
                <!-- Card Image Column -->
                <el-col :span="8" :xs="24" :sm="10" :md="8">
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

                    <div v-if="activeCard.typeLine || activeCard.power != null" class="card-type-row">
                        <span class="card-type-line">{{ activeCard.typeLine }}</span>
                        <span v-if="activeCard.power != null" class="card-pt">{{ activeCard.power }} / {{ activeCard.toughness }}</span>
                    </div>

                    <div
                        v-if="activeCard.oracleText"
                        class="oracle-text"
                        v-html="renderManaSymbols(activeCard.oracleText)"
                    />

                    <div v-if="activeCard.oracleTextWordCountMinusParen != null" class="word-count">
                        {{ activeCard.oracleTextWordCountMinusParen }} words
                        <template v-if="activeCard.oracleTextWordCount != null">({{ activeCard.oracleTextWordCount }} incl. reminder)</template>
                    </div>

                    <div v-if="(activeCard.games ?? []).length > 0 || flagTags.length > 0" class="tag-list card-flag-tags">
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
                        <el-tag
                            v-for="flag in flagTags"
                            :key="flag"
                            size="small"
                            type="primary"
                            effect="plain"
                            disable-transitions
                        >
                            {{ flag }}
                        </el-tag>
                    </div>
                </el-col>

                <!-- Card Details Column -->
                <el-col :span="16" :xs="24" :sm="14" :md="16">
                    <div class="stat-strip">
                        <div v-for="stat in statStrip" :key="stat.label" class="stat-cell">
                            <div class="stat-label">{{ stat.label }}</div>
                            <div class="stat-value">{{ stat.value }}</div>
                        </div>
                    </div>

                    <el-descriptions :column="1" :label-width="130" :border="true" size="small" class="detail-section">
                        <el-descriptions-item label="Set">
                            <SetSymbol
                                v-if="activeCard.setCode"
                                :setCode="activeCard.setCode"
                                :setName="activeCard.setName"
                                class="set-symbol-inline"
                            />{{ activeCard.setCode?.toUpperCase() }}<template v-if="activeCard.setName"> &mdash; {{ activeCard.setName }}</template>
                        </el-descriptions-item>
                        <el-descriptions-item label="Release Date">{{ activeCard.releaseDate ?? '—' }}</el-descriptions-item>
                        <el-descriptions-item label="Rarity">
                            <el-tag
                                v-if="activeCard.rarity"
                                size="small"
                                type="info"
                                :class="{ 'custom-color-tag': getRarityColor(activeCard.rarity) }"
                                :color="getRarityColor(activeCard.rarity)"
                                disable-transitions
                            >{{ capitalizeFirstLetter(activeCard.rarity) }}</el-tag>
                            <span v-else>&mdash;</span>
                            <span v-if="activeCard.minRarity && activeCard.minRarity !== activeCard.rarity" class="cell-secondary min-rarity">
                                (min
                                <el-tag
                                    size="small"
                                    type="info"
                                    :class="{ 'custom-color-tag': getRarityColor(activeCard.minRarity) }"
                                    :color="getRarityColor(activeCard.minRarity)"
                                    disable-transitions
                                >{{ capitalizeFirstLetter(activeCard.minRarity) }}</el-tag>)
                            </span>
                        </el-descriptions-item>
                    </el-descriptions>

                    <div v-if="frequencyDataReady && inclusionRates.length > 0" class="detail-section inclusion-line">
                        <span class="section-label">Global Inclusion</span>
                        <span v-for="cat in inclusionRates" :key="cat.value" class="inclusion-item">
                            <span class="cell-secondary">{{ cat.label }}</span>
                            <strong>{{ cat.percent }}</strong>
                            <span class="cell-secondary">({{ cat.counts }})</span>
                        </span>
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

            <!-- Cube Inclusion Lists -->
            <el-divider />

            <el-row :gutter="20">
                <el-col :span="12" :xs="24">
                    <h3>Included In ({{ activeCard.cubeCount }}):</h3>
                    <template v-for="cube in expandedCubeList" :key="cube.key">
                        <div v-if="cube.included">
                            <el-row direction="horizontal">
                                <el-col :span="16">
                                    <el-tooltip :content="`Owner: ${cube.owner}`" :enterable="false" placement="top" :hide-after="50">
                                        <el-link :href="cubeCobraCubeUrl(cube)" target="_blank" @click.prevent="openCubeDetailDialog(cube.id)">{{ displayName(cube) }}</el-link>
                                    </el-tooltip>
                                </el-col>
                                <el-col :span="8">
                                    <el-text tag="i">({{ cube.size }} Cards)</el-text>
                                </el-col>
                            </el-row>
                        </div>
                    </template>
                </el-col>

                <el-col :span="12" :xs="24">
                    <h3>Not Included In ({{ notIncludedCubes.length }}):</h3>
                    <div v-for="cube in notIncludedCubes" :key="cube.key">
                        <el-row direction="horizontal">
                            <el-col :span="16">
                                <el-tooltip :content="`Owner: ${cube.owner}`" :enterable="false" placement="top" :hide-after="50">
                                    <el-link :href="cubeCobraCubeUrl(cube)" target="_blank" @click.prevent="openCubeDetailDialog(cube.id)">{{ displayName(cube) }}</el-link>
                                </el-tooltip>
                            </el-col>
                            <el-col :span="8">
                                <el-text tag="i">({{ cube.size }} Cards)</el-text>
                            </el-col>
                        </el-row>
                    </div>

                    <h3>Not Updated Since Release ({{ staleCubes.length }}):</h3>
                    <div v-for="cube in staleCubes" :key="cube.key">
                        <el-row direction="horizontal">
                            <el-col :span="16">
                                <el-tooltip :content="`Owner: ${cube.owner}`" :enterable="false" placement="top" :hide-after="50">
                                    <el-link :href="cubeCobraCubeUrl(cube)" target="_blank" @click.prevent="openCubeDetailDialog(cube.id)">{{ displayName(cube) }}</el-link>
                                </el-tooltip>
                            </el-col>
                            <el-col :span="8">
                                <el-text tag="i">({{ cube.size }} Cards)</el-text>
                            </el-col>
                        </el-row>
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
import { Link } from '@element-plus/icons-vue';
import { capitalizeFirstLetter, getRarityColor, formatPrice, normalizeSortName, castInensitiveSort, isNotUpdatedSinceRelease } from '../util/HelperFunctions';
import { renderManaSymbols } from '../util/ManaSymbols';
import { getScryfallCards } from '../util/CubeFunctions';
import { frequencyDataReady, resolveCardCount, resolveCubeCount, initFrequencyData } from '../util/CubeCobraFrequency';
import { getCardStats, initCardStats } from '../util/CubeCobraCardStats';
import { getCardFlagTags } from '../util/CardDetail';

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

const expandedCubeList = computed(() => {
    if (!activeCard.value) return [];
    const releaseDate: string | undefined = activeCard.value.releaseDate;
    return Object.entries(props.loadedCubes).map(([key, cube]) => {
        const included = activeCard.value!.cubes.includes(key);
        return {
            id: cube.id,
            key,
            name: cube.name,
            owner: cube.owner,
            size: cube.cards.length,
            included,
            stale: !included && isNotUpdatedSinceRelease(cube.lastModified, releaseDate),
        };
    }).sort((a, b) => castInensitiveSort(normalizeSortName(a.name), normalizeSortName(b.name)));
});

const notIncludedCubes = computed(() => expandedCubeList.value.filter(cube => !cube.included && !cube.stale));
const staleCubes = computed(() => expandedCubeList.value.filter(cube => cube.stale));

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
    align-items: center;
    flex-wrap: wrap;
    gap: 0.25rem;
}

.card-dialog-name {
    font-size: 1.25rem;
    font-weight: 600;
}

.card-type-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-top: 12px;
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

.card-flag-tags {
    margin-top: 12px;
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.stat-strip {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 8px;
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

.inclusion-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 16px;
}

.inclusion-line .section-label {
    margin-bottom: 0;
}

.inclusion-item {
    display: inline-flex;
    gap: 4px;
    align-items: baseline;
}

.min-rarity {
    margin-left: 6px;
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
