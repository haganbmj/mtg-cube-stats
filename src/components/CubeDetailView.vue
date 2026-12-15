<template>
    <div class="cube-detail-view">
        <div v-if="activeCube" class="cube-detail-header">
            <el-image :src="activeCube.thumbnail" fit="contain" class="cube-detail-image" />
            <div class="cube-detail-title-block">
                <el-link :href="cubeCobraCubeUrl(activeCube)" target="_blank" type="default" underline="never">
                    <span class="cube-detail-name">{{ displayName(activeCube) }}</span>
                </el-link>
                <el-link :href="cubeCobraUserUrl(activeCube.ownerId)" target="_blank" underline="never">
                    <span class="cube-detail-owner">{{ activeCube.owner }}</span>
                </el-link>
                <div v-if="isSnapshot(activeCube)" class="cube-detail-snapshot-meta">
                    <el-icon><Clock /></el-icon>
                    <span>Snapshot · {{ snapshotDateLabel(activeCube.snapshotDate!) }}</span>
                    <template v-if="currentCubeLoaded">
                        <span class="cube-detail-snapshot-sep">·</span>
                        <el-link type="primary" underline="never" @click="openCurrentCube">View current cube</el-link>
                    </template>
                    <template v-else>
                        <span class="cube-detail-snapshot-sep">·</span>
                        <el-link type="primary" underline="never" @click="loadAndOpenCurrentCube" :loading="loadingCurrent">Load current cube</el-link>
                    </template>
                    <template v-if="activeSnapshotInCubeList !== null">
                        <span class="cube-detail-snapshot-sep">·</span>
                        <el-link v-if="activeSnapshotInCubeList" type="success" underline="never" @click="setHidden(activeCube!.id, true)">In Cube List</el-link>
                        <el-link v-else type="primary" underline="never" @click="setHidden(activeCube!.id, false)">Show in Cube List</el-link>
                    </template>
                </div>
            </div>
            <el-tooltip v-if="context === 'dialog'" content="Open in Cube tab" placement="top" :hide-after="50" :enterable="false">
                <el-button
                    :icon="TopRight"
                    size="small"
                    text
                    @click="openInCubeTab?.({ cubeId: activeCube!.id, subtab: activeTab, query: sharedSearchQuery })"
                    class="cube-detail-open-in-tab"
                />
            </el-tooltip>
        </div>

        <template v-if="activeCube">
            <div class="cube-detail-toolbar">
                <div v-if="!isSearchableTab" class="cube-detail-meta">
                    <span class="cube-detail-meta-item">Cards: <strong>{{ activeCube.stats?.totalCards ?? 0 }}</strong></span>
                    <span class="cube-detail-meta-item">Followers: <strong>{{ activeCube.followerCount ?? 0 }}</strong></span>
                    <el-tooltip :content="fullLastModified" placement="top" :hide-after="50" :enterable="false" :disabled="!fullLastModified">
                        <span class="cube-detail-meta-item">Modified: <strong>{{ formattedLastModified }}</strong></span>
                    </el-tooltip>
                    <el-tooltip
                        v-if="mostRecentSet"
                        :content="mostRecentSetTooltip"
                        placement="top"
                        :hide-after="50"
                        :enterable="false"
                    >
                        <span class="cube-detail-meta-item">
                            Most Recent Set:
                            <strong class="most-recent-set">
                                <SetSymbol :setCode="mostRecentSet.setCode" :setName="mostRecentSet.setName" />{{ mostRecentSet.setCode.toUpperCase() }}
                            </strong>
                        </span>
                    </el-tooltip>
                    <span class="cube-detail-meta-item" v-if="(activeCube.stats?.assumedCategories || []).length">
                        Categories:
                        <el-tooltip
                            v-for="category in (activeCube.stats?.assumedCategories || [])"
                            :key="category"
                            :content="getCategoryTooltip(category)"
                            placement="top"
                            :hide-after="50"
                            :enterable="false"
                        >
                            <el-tag
                                size="default"
                                effect="dark"
                                :color="getCategoryTagColor(category)"
                                style="margin-left: 0.25rem;"
                                disable-transitions
                            >
                                {{ category }}
                            </el-tag>
                        </el-tooltip>
                    </span>
                </div>
                <CardSearchInput
                    v-else
                    v-model="sharedSearchQuery"
                    :loaded-cubes="{}"
                    :collapse-cube-filter="true"
                    class="cube-detail-search"
                />
            </div>
            <el-tabs v-model="activeTab" tab-position="top">
                <el-tab-pane label="Details" name="details">
                    <el-row class="details-tab">
                        <el-col v-if="activeCube?.brief" :span="24">
                            <h4 class="stat-section-title">Description</h4>
                            <div class="cube-detail-brief" v-html="renderedBrief"></div>
                        </el-col>
                        <el-col :span="24">
                            <h4 class="stat-section-title">Key Information</h4>
                            <div class="stat-grid">
                                <div class="stat-item">
                                    <i class="ms ms-creature ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards with Creature in their Type Line', activeCubeComparisons.creatureRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.creatureCards, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.creatureRatio" />
                                            </div>
                                            <div class="stat-label">Creatures <span class="stat-secondary">({{ activeCube.stats?.creatureCards ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-land ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards that are playable from hand as a Land, includes MDFCs', activeCubeComparisons.landRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.landCards, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.landRatio" />
                                            </div>
                                            <div class="stat-label">Lands <span class="stat-secondary">({{ activeCube.stats?.landCards ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-c ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average Mana Value of Non-Land Cards', activeCubeComparisons.averageNonLandCmc)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ (activeCube.stats?.averageNonLandCmc ?? 0).toFixed(2) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averageNonLandCmc" />
                                            </div>
                                            <div class="stat-label">Avg. Mana Value</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-rarity ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Card Minimum Rarity Score, using C=33, U=67, R=100, M=120', activeCubeComparisons.blendedRarityScore)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ Math.round(activeCube.stats?.blendedRarityScore ?? 0) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.blendedRarityScore" />
                                            </div>
                                            <div class="stat-label">Rarity Score</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-ability-learn ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip(activeCube.stats?.complexityBreakdown ? complexityBreakdownHtml(activeCube.stats.complexityBreakdown) : 'Comprehension effort, 0–100', activeCubeComparisons.complexityScore)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ activeCube.stats?.complexityScore ?? 0 }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.complexityScore" />
                                            </div>
                                            <div class="stat-label">Complexity Score</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-ability-deathtouch ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards tagged as removal in Scryfall Tagger', activeCubeComparisons.removalRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.cardCounts?.removal, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.removalRatio" />
                                            </div>
                                            <div class="stat-label">Removal <span class="stat-secondary">({{ activeCube.stats?.cardCounts?.removal ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-token ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards that Create one or more Tokens', activeCubeComparisons.makesTokensRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.cardCounts?.makesTokens, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.makesTokensRatio" />
                                            </div>
                                            <div class="stat-label">Makes Tokens <span class="stat-secondary">({{ activeCube.stats?.cardCounts?.makesTokens ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-token ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Number of unique token types produced by cards in the cube', activeCubeComparisons.uniqueTokenCount)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ activeCube.stats?.uniqueTokenCount ?? 0 }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.uniqueTokenCount" />
                                            </div>
                                            <div class="stat-label">Unique Tokens</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-ability-prototype ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Number of Unique Non-Evergreen Keywords', activeCubeComparisons.uniqueNonEvergreenKeywords)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ activeCube.stats?.uniqueNonEvergreenKeywords ?? 0 }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.uniqueNonEvergreenKeywords" />
                                            </div>
                                            <div class="stat-label">Non-Evergreen Keywords <span class="stat-secondary">({{ activeCube.stats?.uniqueKeywords ?? 0 }} total)</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item" v-if="activeCube.stats?.totalUniqueCards !== activeCube.stats?.totalCards">
                                    <i class="ms ms-watermark-cutiemark-sparkle ms-2x stat-icon stat-icon-fallback"></i>
                                    <el-tooltip content="Number of unique cards by oracle ID, as a percentage of the total" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.totalUniqueCards, activeCube.stats?.totalCards) }}
                                            </div>
                                            <div class="stat-label">Unique Cards <span class="stat-secondary">({{ activeCube.stats?.totalUniqueCards ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                            </div>
                        </el-col>

                        <el-col :span="24">
                            <h4 class="stat-section-title">Additional Information</h4>
                            <div class="stat-grid">
                                <div class="stat-item">
                                    <i class="ms ms-counter-time ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average Release Year of Cards in the Cube (± Standard Deviation)', activeCubeComparisons.averageReleaseYear)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ Math.round(activeCube.stats?.averageReleaseYear ?? 0) }} <span class="stat-secondary">(±{{ (activeCube.stats?.averageReleaseYearStdDev ?? 0).toFixed(1) }})</span>
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averageReleaseYear" />
                                            </div>
                                            <div class="stat-label">Avg. Release Year</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-counter-time ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Median Release Year of Cards in the Cube (± Median Absolute Deviation)', activeCubeComparisons.medianReleaseYear)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ Math.round(activeCube.stats?.medianReleaseYear ?? 0) }} <span class="stat-secondary">(±{{ (activeCube.stats?.medianReleaseYearMAD ?? 0).toFixed(1) }})</span>
                                                <StatCmpIndicator :comparison="activeCubeComparisons.medianReleaseYear" />
                                            </div>
                                            <div class="stat-label">Median Release Year</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-counter-lore ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average Oracle Text Word Count, excluding Reminder Text', activeCubeComparisons.averageWordCount)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ (activeCube.stats?.averageWordCount ?? 0).toFixed(2) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averageWordCount" />
                                            </div>
                                            <div class="stat-label">Avg. Word Count</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item" v-if="activeCube.stats?.totalUniqueCards !== activeCube.stats?.totalCards">
                                    <i class="ms ms-counter-lore ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average Oracle Text Word Count of Unique Cards, excluding Reminder Text', activeCubeComparisons.averageWordCountUnique)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ (activeCube.stats?.averageWordCountUnique ?? 0).toFixed(2) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averageWordCountUnique" />
                                            </div>
                                            <div class="stat-label">Avg. Word Count (Unique)</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-ability-defender ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average CubeCobra Card Elo Rating', activeCubeComparisons.averageElo)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ (activeCube.stats?.averageElo ?? 0).toFixed(2) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averageElo" />
                                            </div>
                                            <div class="stat-label">Avg. Card Elo</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-watermark-wotc ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average CubeCobra Card Popularity Score', activeCubeComparisons.averagePopularity)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ (activeCube.stats?.averagePopularity ?? 0).toFixed(2) }} %
                                                <StatCmpIndicator :comparison="activeCubeComparisons.averagePopularity" />
                                            </div>
                                            <div class="stat-label">Avg. Card Popularity</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-counter-brick-print ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Average Cosine Similarity Score vs. Other Loaded Cubes', activeCubeComparisons.avgSimilarityScore)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(avgSimilarityScore, 1) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.avgSimilarityScore" />
                                            </div>
                                            <div class="stat-label">Avg. Similarity</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-watermark-cutiemark-sparkle ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards Released in the Last 12 Months', activeCubeComparisons.newCardRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.newCards, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.newCardRatio" />
                                            </div>
                                            <div class="stat-label">New Cards <span class="stat-secondary">({{ activeCube.stats?.newCards ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-counter-rad ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards with Abnormal Layouts (e.g. Split, Flip, MDFCs, etc.)', activeCubeComparisons.abnormalLayoutRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.cardCounts?.abnormalLayout, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.abnormalLayoutRatio" />
                                            </div>
                                            <div class="stat-label">Abnormal Layout <span class="stat-secondary">({{ activeCube.stats?.cardCounts?.abnormalLayout ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-watermark-transformers ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards originally from Universes Beyond Products (includes Standard sets)', activeCubeComparisons.universesBeyondRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.cardCounts?.universesBeyond, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.universesBeyondRatio" />
                                            </div>
                                            <div class="stat-label">Universes Beyond <span class="stat-secondary">({{ activeCube.stats?.cardCounts?.universesBeyond ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-counter-goad ms-2x stat-icon"></i>
                                    <el-tooltip :content="statTooltip('Cards originally from Supplemental Products (includes Portal)', activeCubeComparisons.supplementalProductRatio)" raw-content placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">
                                                {{ formatPercentage(activeCube.stats?.cardCounts?.supplementalProduct, activeCube.stats?.totalCards) }}
                                                <StatCmpIndicator :comparison="activeCubeComparisons.supplementalProductRatio" />
                                            </div>
                                            <div class="stat-label">Supplemental Product <span class="stat-secondary">({{ activeCube.stats?.cardCounts?.supplementalProduct ?? 0 }})</span></div>
                                        </div>
                                    </el-tooltip>
                                </div>
                            </div>
                        </el-col>

                        <el-col :span="24">
                            <h4 class="stat-section-title">Pricing</h4>
                            <div class="stat-grid">
                                <div class="stat-item">
                                    <i class="ms ms-ability-forage ms-2x stat-icon"></i>
                                    <el-tooltip content="Total Minimum Price of the Cube in USD" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">${{ formatPrice(activeCube.stats?.totalMinPriceUsd ?? 0) }}</div>
                                            <div class="stat-label">Min Price (USD)</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-ability-forage ms-2x stat-icon"></i>
                                    <el-tooltip content="Total Minimum Price of the Cube in MTGO Tix" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value">{{ formatPrice(activeCube.stats?.totalMinPriceTix ?? 0) }}</div>
                                            <div class="stat-label">Min Price (Tix)</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                            </div>
                        </el-col>

                        <el-col :span="24">
                            <h4 class="stat-section-title">Playability</h4>
                            <div class="stat-grid">
                                <div class="stat-item">
                                    <i class="ms ms-watermark-cutiemark-sparkle ms-2x stat-icon stat-icon-fallback"></i>
                                    <el-tooltip content="Whether the cube is playable on MTG Arena" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value" :class="activeCube.stats?.arenaPlayable ? 'stat-value--positive' : 'stat-value--negative'">
                                                Arena
                                            </div>
                                            <div class="stat-label">{{ activeCube.stats?.arenaPlayable ? 'Playable' : 'Not Playable' }}</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-watermark-cutiemark-sparkle ms-2x stat-icon stat-icon-fallback"></i>
                                    <el-tooltip content="Whether the cube is playable on MTGO" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value" :class="activeCube.stats?.mtgoPlayable ? 'stat-value--positive' : 'stat-value--negative'">
                                                MTGO
                                            </div>
                                            <div class="stat-label">{{ activeCube.stats?.mtgoPlayable ? 'Playable' : 'Not Playable' }}</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                                <div class="stat-item">
                                    <i class="ms ms-watermark-cutiemark-sparkle ms-2x stat-icon stat-icon-fallback"></i>
                                    <el-tooltip content="Whether the cube is playable in Paper (no Digital-only printings, no Custom cards)" placement="top" :hide-after="50" :enterable="false">
                                        <div>
                                            <div class="stat-value" :class="activeCube.stats?.paperPlayable ? 'stat-value--positive' : 'stat-value--negative'">
                                                Paper
                                            </div>
                                            <div class="stat-label">{{ activeCube.stats?.paperPlayable ? 'Playable' : 'Not Playable' }}</div>
                                        </div>
                                    </el-tooltip>
                                </div>
                            </div>
                        </el-col>

                        <el-col :span="24" v-if="activeChecksCollection">
                            <h4 class="stat-section-title">Checks ({{ activeChecksCollection.name }})</h4>
                            <div class="checks-grid">
                                <div
                                    v-for="{ condition, result } in cubeCheckResults"
                                    :key="condition.id"
                                    class="check-row"
                                    :class="{ passed: result?.passed, failed: result && !result.passed }"
                                >
                                    <el-icon :size="20" class="check-icon">
                                        <CircleCheck v-if="result?.passed" />
                                        <CircleClose v-else-if="result" />
                                    </el-icon>
                                    <el-tooltip v-if="condition.label" :content="condition.expression" placement="top" :hide-after="50" :enterable="false">
                                        <span class="check-expression"><code>{{ condition.label }}</code></span>
                                    </el-tooltip>
                                    <span v-else class="check-expression"><code>{{ condition.expression }}</code></span>
                                    <span v-if="result" class="check-value">
                                        <template v-if="result.expressionType === 'relative'">
                                            {{ result.lhsValue }} vs {{ result.rhsValue }}
                                        </template>
                                        <template v-else>
                                            {{ result.lhsValue.toFixed(result.expressionType === 'aggregate' ? 2 : result.isPercentage ? 1 : 0) }}{{ result.isPercentage ? '%' : '' }}
                                        </template>
                                    </span>
                                </div>
                            </div>
                        </el-col>

                        <el-col :span="24" v-if="activeCube.stats?.graveyardOrderMatters">
                            <div class="graveyard-warning">
                                ⚠️ This cube contains cards that care about Graveyard Order
                            </div>
                        </el-col>
                    </el-row>
                    <el-divider />
                    <el-row>
                        <el-col :span="24">
                            <div class="external-links">
                                <el-space wrap>
                                    <el-button tag="a" :href="cubeCobraCubeUrl(activeCube)" target="_blank">CubeCobra</el-button>
                                    <el-button tag="a" :href="hedronCubeUrl(activeCube)" target="_blank">Hedron Network</el-button>
                                    <el-button tag="a" :href="luckyPaperCubeMapUrl(activeCube)" target="_blank">LuckyPaper Cube Map</el-button>
                                </el-space>
                            </div>
                        </el-col>
                        <el-col v-if="isMobile" :span="24" class="fetched-at-row">
                            <el-text tag="small" type="info">
                                Data fetched: {{ isRefreshing ? 'updating...' : formattedFetchedAt }}
                            </el-text>
                            <el-button
                                v-if="!isSnapshot(activeCube)"
                                :icon="Refresh"
                                size="small"
                                text
                                :loading="isRefreshing"
                                :disabled="isRefreshing"
                                @click="handleRefresh"
                                style="margin-left: 8px;"
                            >
                                Refresh
                            </el-button>
                            <el-button
                                :icon="Delete"
                                size="small"
                                type="danger"
                                text
                                @click="handleRemoveAndClose"
                                style="margin-left: 8px;"
                            >
                                Remove
                            </el-button>
                        </el-col>
                    </el-row>
                </el-tab-pane>

                <el-tab-pane label="List" name="list" :lazy="true">
                    <CubeListView :cards="activeCubeCards" :matching-oracle-ids="matchingOracleIds" />
                </el-tab-pane>

                <el-tab-pane label="Charts" name="charts">
                    <el-row justify="space-between" class="chart-row" :gutter="20">
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <ManaValueChart class="chart" :cmcDistribution="activeCube.stats?.cmcDistribution || {}" />
                            </div>
                        </el-col>
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <ReleaseYearChart
                                    class="chart"
                                    :releaseYearDistribution="activeCube.stats?.releaseYearDistribution || {}"
                                    :averageReleaseYear="activeCube.stats?.averageReleaseYear ?? 0"
                                    :averageReleaseYearStdDev="activeCube.stats?.averageReleaseYearStdDev ?? 0"
                                    :medianReleaseYear="activeCube.stats?.medianReleaseYear ?? 0"
                                    :medianReleaseYearMAD="activeCube.stats?.medianReleaseYearMAD ?? 0"
                                />
                            </div>
                        </el-col>
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <ColorIdentityDistributionChart class="chart" :colorDistribution="activeCube.stats?.colorIdentityDistribution || {}" />
                            </div>
                        </el-col>
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <TypeLineDistributionChart class="chart" :primaryTypeDistribution="activeCube.stats?.primaryTypeDistribution || {}" />
                            </div>
                        </el-col>
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <RarityDistributionChart class="chart" :rarityDistribution="activeCube.stats?.rarityDistribution || {}" :minimumRarityDistribution="activeCube.stats?.minRarityDistribution || {}" />
                            </div>
                        </el-col>
                        <el-col :span="12" :xs="24" :md="12" :xl="8">
                            <div style="height: 300px;">
                                <LegalityDistributionChart class="chart" :legalityDistribution="activeCube.stats?.minimumFormatLegalityDistribution || {}" />
                            </div>
                        </el-col>
                    </el-row>
                </el-tab-pane>

                <el-tab-pane :label="`Keywords (${activeCube.stats?.uniqueKeywords})`" name="keywords">
                    <KeywordTable :keywords="filteredKeywordCounts" :totalCards="activeCube.stats?.totalCards || 1" @filter="applyListFilter" />
                </el-tab-pane>

                <el-tab-pane :label="`Sets (${Object.keys(activeCube.stats?.setCodeDistribution || {}).length})`" name="sets">
                    <SetNameTable :setCodeDistribution="filteredSetCodeDistribution" :totalCards="activeCube.stats?.totalCards || 1" @filter="applyListFilter" />
                </el-tab-pane>

                <el-tab-pane :label="`Tokens (${activeCube.stats?.uniqueTokenCount ?? 0})`" name="tokens" :lazy="true">
                    <div class="tokens-filter">
                        <div class="filter-group">
                            <label class="tokens-filter-label filter-group-label">Filter</label>
                            <el-button-group>
                                <el-button :icon="BrushFilled" :type="filterMode === 'dim' ? 'primary' : ''" @click="filterMode = 'dim'" title="Highlight matched tokens" />
                                <el-button :icon="Hide" :type="filterMode === 'hide' ? 'primary' : ''" @click="filterMode = 'hide'" title="Hide unmatched tokens" />
                            </el-button-group>
                        </div>
                        <div class="filter-group">
                            <label class="tokens-filter-label">Columns</label>
                            <el-input-number
                                v-model="visualColumnCount"
                                :min="1"
                                :max="20"
                                :step="1"
                                controls-position="right"
                                class="columns-input"
                            />
                        </div>
                    </div>
                    <div class="tokens-filter-status">
                        <div class="tokens-match-count">
                            <el-text size="small" type="info">
                                Filtered to {{ matchingOracleIds ? `${matchedTokenIds?.size ?? 0} / ${totalUniqueTokenCount}` : totalUniqueTokenCount }} tokens
                            </el-text>
                        </div>
                    </div>
                    <div class="tokens-tab" :style="{ gridTemplateColumns: `repeat(${visualColumnCount}, 1fr)` }">
                        <div
                            v-for="entry in tokensTabData"
                            :key="entry.tokenId"
                            class="token-entry"
                            :class="{ 'token-entry--dimmed': filterMode === 'dim' && matchedTokenIds && !matchedTokenIds.has(entry.tokenId) }"
                        >
                            <el-image
                                :src="entry.token!.urlFront"
                                fit="contain"
                                class="token-image"
                                loading="lazy"
                            >
                                <template #placeholder>
                                    <div class="token-image-placeholder" />
                                </template>
                            </el-image>
                            <div class="token-info">
                                <div class="token-name">
                                    <el-text truncated>{{ entry.token!.name }}</el-text>
                                    <el-tag type="info" size="small" style="margin-left: 6px;">{{ entry.sources.length }}</el-tag>
                                </div>

                                <div class="token-type">{{ entry.token!.typeLine }}</div>
                                <div v-if="entry.token!.power !== undefined" class="token-pt">
                                    {{ entry.token!.power }}/{{ entry.token!.toughness }}
                                </div>
                                <div class="token-sources">
                                    <el-tooltip
                                        v-for="card in entry.sources"
                                        :key="card.oracleId"
                                        effect="light"
                                        placement="right"
                                        popper-class="card-tooltip"
                                        :show-after="50"
                                        :hide-after="50"
                                        :enterable="false"
                                        :offset="16"
                                    >
                                        <template #content>
                                            <el-image :src="card.urlFront" fit="contain" :class="['card-image', card.setCode?.toLowerCase()]" />
                                        </template>
                                        <el-link
                                            @click="openCardDetailDialog?.(card.oracleId)"
                                            class="token-source-name"
                                            :class="{ 'token-source-name--dimmed': filterMode === 'dim' && matchingOracleIds && !matchingOracleIds.has(card.oracleId) }"
                                            underline="never"
                                        >{{ card.name }}</el-link>
                                    </el-tooltip></div>
                            </div>
                        </div>
                        <el-empty v-if="tokensTabData.length === 0" description="No tokens found" />
                    </div>
                </el-tab-pane>

                <el-tab-pane label="Similar Cubes" name="similar">
                    <SimilarCubesTable
                        :similarityMatrix="similarityMatrix"
                        :loadedCubes="overviewTableData"
                        :cubeId="activeCube.id"
                    />
                </el-tab-pane>

                <!-- <el-tab-pane label="Themes" :lazy="true">
                    <ArchetypeAnalysis :cubeCards="activeCubeCards" />
                </el-tab-pane> -->

                <el-tab-pane :label="historyTabLabel" name="history" :lazy="true">
                    <div class="history-tab">
                        <CubeHistoryTimeline
                            v-if="activeTab === 'history' && baseCubeId"
                            :key="baseCubeId"
                            :cubeId="baseCubeId"
                            :knownSnapshotDates="knownSnapshotDates"
                            @loaded="refreshCachedSnapshots"
                        />

                        <section class="history-presets">
                            <h4 class="history-section-title">Load snapshot from…</h4>
                            <div class="history-preset-buttons">
                                <el-button
                                    v-for="preset in snapshotPresets"
                                    :key="preset.label"
                                    :disabled="snapshotLoading"
                                    @click="loadPreset(preset.offsetMs)"
                                >
                                    {{ preset.label }}
                                </el-button>
                            </div>
                        </section>

                        <section class="history-custom">
                            <h4 class="history-section-title">Or pick a date</h4>
                            <div class="history-custom-row">
                                <el-date-picker
                                    v-model="customSnapshotDate"
                                    type="date"
                                    placeholder="Pick a date"
                                    :disabled-date="isFutureDate"
                                />
                                <el-button
                                    type="primary"
                                    :disabled="!customSnapshotDate || snapshotLoading"
                                    @click="loadCustomSnapshot"
                                >
                                    Load snapshot
                                </el-button>
                            </div>
                        </section>

                        <section class="history-loaded">
                            <h4 class="history-section-title">Loaded snapshots</h4>
                            <div v-if="!currentCubeLoaded" class="history-live-missing">
                                <el-icon><InfoFilled /></el-icon>
                                <span>Current cube not loaded.</span>
                                <el-link type="primary" underline="never" :loading="loadingCurrent" @click="loadAndOpenCurrentCube">Load current</el-link>
                            </div>
                            <div v-if="historyRows.length === 0" class="history-empty">
                                No snapshots yet. Pick a date above to load one.
                            </div>
                            <div v-else>
                                <div v-for="row in historyRows" :key="row.id" class="history-snapshot-row">
                                    <div class="history-snapshot-thumb-wrapper">
                                        <el-image v-if="row.cube.thumbnail" :src="row.cube.thumbnail" fit="cover" class="history-snapshot-thumb history-snapshot-thumb-img" />
                                        <el-button class="history-snapshot-remove" size="small" type="danger" @click="forget(row.id)">
                                            <el-icon><Delete /></el-icon>
                                        </el-button>
                                    </div>
                                    <div class="history-snapshot-name">
                                        <div>
                                            <el-link
                                                v-if="row.id !== activeCube?.id"
                                                underline="never"
                                                @click="openSnapshot(row)"
                                            >{{ displayName(row.cube) }}</el-link>
                                            <span v-else>{{ displayName(row.cube) }}</span>
                                        </div>
                                        <div class="history-snapshot-sub">
                                            <el-tooltip v-if="row.cube.lastModified" :content="new Date(row.cube.lastModified).toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'long', timeZone: 'UTC' })" placement="top" :hide-after="50" :enterable="false">
                                                <span class="history-snapshot-modified">
                                                    Modified: {{ new Date(row.cube.lastModified).toISOString().slice(0, 10) }}
                                                </span>
                                            </el-tooltip>
                                            <span v-if="row.diff" class="history-snapshot-diff">
                                                <span class="diff-added">+{{ row.diff.added }}</span>
                                                <span class="diff-sep">/</span>
                                                <span class="diff-removed">&minus;{{ row.diff.removed }}</span>
                                            </span>
                                        </div>
                                    </div>
                                    <div class="history-snapshot-actions">
                                        <el-button
                                            v-if="row.state === 'loaded-visible'"
                                            size="small"
                                            type="success"
                                            @click="setHidden(row.id, true)"
                                        >In Cube List</el-button>
                                        <el-button
                                            v-else
                                            size="small"
                                            @click="showInOverview(row)"
                                        >Show in Cube List</el-button>
                                        <el-button
                                            size="small"
                                            :loading="compareLoadingFor === row.id"
                                            @click="compareSnapshotWithCurrent(row)"
                                        >Compare vs Current</el-button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                </el-tab-pane>

                <el-tab-pane label="Sample Pack" name="samplepack" :lazy="true">
                    <div class="sample-pack">
                        <el-button @click="generateNewPack" style="margin-bottom: 1em;">Generate New Pack</el-button>
                        <div class="sample-pack-image-container">
                            <div class="sample-pack-aspect-box">
                                <el-image
                                    :src="samplePackUrl"
                                    fit="contain"
                                    class="sample-pack-image"
                                >
                                    <template #placeholder>
                                        <el-icon class="is-loading sample-pack-loading"><Loading /></el-icon>
                                    </template>
                                </el-image>
                            </div>
                        </div>
                    </div>
                </el-tab-pane>
            </el-tabs>
        </template>

        <div v-if="activeCube && !isMobile" class="cube-detail-footer">
            <div class="fetched-at-row">
                <el-text tag="small" type="info">
                    Data fetched: {{ isRefreshing ? 'updating...' : formattedFetchedAt }}
                </el-text>
                <el-button
                    v-if="!isSnapshot(activeCube)"
                    :icon="Refresh"
                    size="small"
                    text
                    :loading="isRefreshing"
                    :disabled="isRefreshing"
                    @click="handleRefresh"
                    style="margin-left: 8px;"
                >
                    Refresh
                </el-button>
                <el-button
                    v-if="context === 'dialog'"
                    :icon="Delete"
                    size="small"
                    type="danger"
                    text
                    @click="handleRemoveAndClose"
                    style="margin-left: 8px;"
                >
                    Remove
                </el-button>
            </div>
            <el-button v-if="context === 'dialog'" @click="emit('close')">Close</el-button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, inject, provide, toRef, type PropType, type Ref } from 'vue';
import { useDateFormat, useWindowSize } from '@vueuse/core';
import { Loading, Refresh, Clock, InfoFilled, Delete, CircleCheck, CircleClose, BrushFilled, Hide, TopRight } from '@element-plus/icons-vue';
import { isSnapshot, displayName, externalCubeId, snapshotDateLabel } from '../util/Snapshots';
import { cubeCobraCubeUrl, cubeCobraUserUrl, hedronCubeUrl, luckyPaperCubeMapUrl } from '../util/ExternalLinks';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import type { Cube, CubeCard, CubeOverviewRow, SimilarityMatrix } from '../types';
import type { ChecksState, CheckResult } from '../types/checks';
import type { ScryfallToken } from '../types/scryfall';
import { formatPrice } from '../util/HelperFunctions';
import { getTokens } from '../util/CubeFunctions';
import { complexityBreakdownHtml } from '../util/Complexity';
import { filterMode, visualColumnCount } from '../util/CubeListDisplayPrefs';
import { getCategoryTagColor, getCategoryTooltip } from '../util/CubeCategories';
import { getMostRecentSet } from '../util/CardDetail';
import { listCachedSnapshots, evictCube } from '../util/CubeCache';
import type { CachedCube } from '../util/CubeCache';
import ManaValueChart from './charts/basic/ManaValueChart.vue';
import ReleaseYearChart from './charts/basic/ReleaseYearChart.vue';
import ColorIdentityDistributionChart from './charts/distributions/ColorIdentityDistributionChart.vue';
import TypeLineDistributionChart from './charts/distributions/TypeLineDistributionChart.vue';
import RarityDistributionChart from './charts/distributions/RarityDistributionChart.vue';
import LegalityDistributionChart from './charts/distributions/LegalityDistributionChart.vue';
import KeywordTable from './KeywordTable.vue';
import SetNameTable from './SetNameTable.vue';
import SetSymbol from './SetSymbol.vue';
import StatCmpIndicator from './StatCmpIndicator.vue';
import SimilarCubesTable from './SimilarCubesTable.vue';
import CubeHistoryTimeline from './CubeHistoryTimeline.vue';
import CubeListView from './CubeListView.vue';
import CardSearchInput from './filters/CardSearchInput.vue';
import { parseQuery } from '../util/CardFilterParser';
import { evaluateCard, type FilterContext } from '../util/CardFilterEvaluator';
import { openCardDetailDialogKey, openCubeDetailDialogKey } from '../types/injectionKeys';

const props = defineProps({
    cubeRow: {
        type: Object as () => CubeOverviewRow | null,
        default: null,
    },
    cubeCards: {
        type: Array as () => CubeCard[],
        default: () => [],
    },
    similarityMatrix: {
        type: Object as () => SimilarityMatrix,
        required: true,
    },
    overviewTableData: {
        type: Array as () => CubeOverviewRow[],
        required: true,
    },
    loadedCubes: {
        type: Object as () => Record<string, Cube>,
        default: () => ({}),
    },
    peerStats: {
        type: Object as () => Record<string, { mean: number; stddev: number }> | null,
        default: null,
    },
    activeTab: {
        type: String,
        default: 'details',
    },
    searchQuery: {
        type: String,
        default: '',
    },
    context: {
        type: String as PropType<'dialog' | 'tab'>,
        default: 'dialog',
    },
});

const emit = defineEmits<{
    (e: 'update:activeTab', value: string): void
    (e: 'update:searchQuery', value: string): void
    (e: 'select-cube', cubeId: string): void
    (e: 'close'): void
}>();

// Locally-scoped override: descendants (e.g. SimilarCubesTable) route
// cube-to-cube navigation through our emit instead of the App-level provide.
provide(openCubeDetailDialogKey, (id: string) => emit('select-cube', id));

const { width: windowWidth } = useWindowSize();
const isMobile = computed(() => windowWidth.value <= 760);

const openCardDetailDialog = inject(openCardDetailDialogKey);
const openInCubeTab = inject<((opts: { cubeId: string; subtab: string; query: string }) => void) | undefined>('openInCubeTab');
const refreshCube = inject<(id: string) => Promise<void>>('refreshCube');
const refreshingCubeIds = inject<Ref<Set<string>>>('refreshingCubeIds', ref(new Set()));
const checksState = inject<Ref<ChecksState>>('checksState')!;
const checkResults = inject<Ref<Map<string, Map<string, CheckResult>>>>('checkResults')!;
const addCube = inject<(id: string, opts?: { refresh?: boolean; hidden?: boolean }) => Promise<void>>('addCube');
const popDetail = inject<() => void>('popDetail');

// Convert loadedCubes prop to Ref for computed properties
const loadedCubesRef = toRef(props, 'loadedCubes');

const activeTab = computed({
    get: () => props.activeTab,
    set: (v: string) => emit('update:activeTab', v),
});

const sharedSearchQuery = computed({
    get: () => props.searchQuery,
    set: (v: string) => emit('update:searchQuery', v),
});

const activeCubeId = ref<string | null>(null);

const SEARCHABLE_TABS = ['list', 'keywords', 'sets', 'tokens'] as const;
const isSearchableTab = computed(() => (SEARCHABLE_TABS as readonly string[]).includes(activeTab.value));

const activeCube = computed(() => {
    if (!activeCubeId.value) return props.cubeRow;
    return props.overviewTableData.find(c => c.id === activeCubeId.value) || props.cubeRow;
});

const baseCubeId = computed(() => externalCubeId(activeCube.value ?? { id: '' }));

const activeChecksCollection = computed(() => {
    const id = checksState.value.activeCollectionId;
    if (!id) return null;
    return checksState.value.collections.find(c => c.id === id) ?? null;
});

const cubeCheckResults = computed(() => {
    if (!activeCube.value || !activeChecksCollection.value) return [];
    const cubeId = activeCube.value.id;
    const cubeMap = checkResults.value.get(cubeId);
    if (!cubeMap) return [];
    return activeChecksCollection.value.conditions.map(cond => ({
        condition: cond,
        result: cubeMap.get(cond.id),
    }));
});

const currentCubeLoaded = computed(() => !!loadedCubesRef.value[baseCubeId.value]);

const loadingCurrent = ref(false);

const activeSnapshotInCubeList = computed(() => {
    const cube = activeCube.value;
    if (!cube || !isSnapshot(cube)) return null;
    const loaded = loadedCubesRef.value[cube.id];
    if (!loaded) return null;
    return !loaded.hidden;
});

const openCurrentCube = () => {
    if (currentCubeLoaded.value) {
        emit('select-cube', baseCubeId.value);
    }
};

const loadAndOpenCurrentCube = async () => {
    if (!addCube) return;
    loadingCurrent.value = true;
    try {
        await addCube(baseCubeId.value);
        if (currentCubeLoaded.value) openCurrentCube();
    } finally {
        loadingCurrent.value = false;
    }
};

const addSnapshot = inject<(baseCubeId: string, requestedDate: number, opts?: { hidden?: boolean }) => Promise<{ key: string; deduped: boolean } | null>>('addSnapshot');
const removeCube = inject<(id: string) => void>('removeCube');
const navigateToComparison = inject<(cubeAId: string, cubeBId: string) => void>('navigateToComparison');

const snapshotPresets = [
    { label: '3 months ago', offsetMs: 3 * 30 * 24 * 60 * 60 * 1000 },
    { label: '6 months ago', offsetMs: 6 * 30 * 24 * 60 * 60 * 1000 },
    { label: '12 months ago', offsetMs: 12 * 30 * 24 * 60 * 60 * 1000 },
    { label: '24 months ago', offsetMs: 24 * 30 * 24 * 60 * 60 * 1000 },
];

const customSnapshotDate = ref<Date | null>(null);
const snapshotLoading = ref(false);
const compareLoadingFor = ref<string | null>(null);

const cachedSnapshots = ref<CachedCube[]>([]);

const refreshCachedSnapshots = async () => {
    if (!baseCubeId.value) {
        cachedSnapshots.value = [];
        return;
    }
    cachedSnapshots.value = await listCachedSnapshots(baseCubeId.value);
};

// Refresh whenever the view switches to a different cube
watch(baseCubeId, () => { refreshCachedSnapshots(); }, { immediate: true });

const isFutureDate = (d: Date) => d.getTime() > Date.now();

type HistoryRow = {
    state: 'loaded-visible' | 'loaded-hidden' | 'cached-only';
    id: string;
    cube: Pick<Cube, 'id' | 'name' | 'thumbnail' | 'baseCubeId' | 'snapshotDate' | 'lastModified' | 'hidden'>;
    diff: { added: number; removed: number } | null;
};

const snapshotDiff = (snapshotCards: CubeCard[] | undefined): { added: number; removed: number } | null => {
    const liveCube = loadedCubesRef.value[baseCubeId.value];
    if (!liveCube?.cards || !snapshotCards) return null;

    const freq = (cards: CubeCard[]) => {
        const m = new Map<string, number>();
        for (const c of cards) m.set(c.oracleId, (m.get(c.oracleId) ?? 0) + 1);
        return m;
    };
    const freqLive = freq(liveCube.cards);
    const freqSnap = freq(snapshotCards);
    const allIds = new Set([...freqLive.keys(), ...freqSnap.keys()]);
    let added = 0;
    let removed = 0;
    for (const id of allIds) {
        const liveCount = freqLive.get(id) ?? 0;
        const snapCount = freqSnap.get(id) ?? 0;
        if (liveCount > snapCount) added += liveCount - snapCount;
        else if (snapCount > liveCount) removed += snapCount - liveCount;
    }
    return { added, removed };
};

const historyRows = computed<HistoryRow[]>(() => {
    if (!baseCubeId.value) return [];

    const loaded = Object.values(loadedCubesRef.value)
        .filter((c: any) => isSnapshot(c) && externalCubeId(c) === baseCubeId.value);

    const loadedIds = new Set(loaded.map((c: any) => c.id));

    const rows: HistoryRow[] = loaded.map((c: any) => ({
        state: c.hidden ? 'loaded-hidden' : 'loaded-visible',
        id: c.id,
        cube: c,
        diff: snapshotDiff(c.cards),
    }));

    for (const cached of cachedSnapshots.value) {
        if (!loadedIds.has(cached.id)) {
            rows.push({
                state: 'cached-only',
                id: cached.id,
                cube: cached.data as any,
                diff: snapshotDiff(cached.data.cards),
            });
        }
    }

    rows.sort((a, b) => (b.cube.snapshotDate ?? 0) - (a.cube.snapshotDate ?? 0));
    return rows;
});

const historyTabLabel = computed(() => {
    const n = historyRows.value.length;
    return n > 0 ? `History (${n})` : 'History';
});

const knownSnapshotDates = computed(() =>
    historyRows.value.map(r => r.cube.snapshotDate).filter((d): d is number => d != null),
);

const loadPreset = async (offsetMs: number) => {
    if (!addSnapshot) return;
    snapshotLoading.value = true;
    try {
        await addSnapshot(baseCubeId.value, Date.now() - offsetMs, { hidden: true });
        await refreshCachedSnapshots();
    } finally {
        snapshotLoading.value = false;
    }
};

const loadCustomSnapshot = async () => {
    if (!addSnapshot || !customSnapshotDate.value) return;
    // Use noon UTC of the selected day to avoid timezone edge effects
    const d = customSnapshotDate.value;
    const utcNoon = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
    snapshotLoading.value = true;
    try {
        await addSnapshot(baseCubeId.value, utcNoon, { hidden: true });
        customSnapshotDate.value = null;
        await refreshCachedSnapshots();
    } finally {
        snapshotLoading.value = false;
    }
};

const setHidden = (id: string, hidden: boolean) => {
    const current = loadedCubesRef.value[id];
    if (!current) return;
    loadedCubesRef.value[id] = { ...current, hidden };
};

const showInOverview = async (row: HistoryRow) => {
    if (row.state === 'cached-only' && addSnapshot && row.cube.snapshotDate != null) {
        await addSnapshot(baseCubeId.value, row.cube.snapshotDate, { hidden: false });
        await refreshCachedSnapshots();
    } else {
        setHidden(row.id, false);
    }
};

const forget = async (id: string) => {
    const isActive = activeCube.value?.id === id;
    if (loadedCubesRef.value[id] && removeCube) {
        removeCube(id);
    }
    await evictCube(id);
    await refreshCachedSnapshots();
    if (isActive && popDetail) popDetail();
};

const openSnapshot = async (row: HistoryRow) => {
    if (row.state === 'cached-only' && addSnapshot && row.cube.snapshotDate != null) {
        await addSnapshot(baseCubeId.value, row.cube.snapshotDate, { hidden: true });
        await refreshCachedSnapshots();
    }
    emit('select-cube', row.id);
};

const compareSnapshotWithCurrent = async (row: HistoryRow) => {
    if (!navigateToComparison || !addCube || !addSnapshot) return;
    compareLoadingFor.value = row.id;
    try {
        if (row.state === 'cached-only' && row.cube.snapshotDate != null) {
            await addSnapshot(baseCubeId.value, row.cube.snapshotDate, { hidden: true });
        }
        if (!currentCubeLoaded.value) {
            await addCube(baseCubeId.value, { hidden: true });
        }
        await refreshCachedSnapshots();
        navigateToComparison(baseCubeId.value, row.id);
    } finally {
        compareLoadingFor.value = null;
    }
};

const isRefreshing = computed(() => {
    const id = activeCube.value?.id;
    if (!id) return false;
    return refreshingCubeIds.value.has(id);
});

const handleRefresh = async () => {
    const id = activeCube.value?.id;
    if (!id || !refreshCube) return;
    await refreshCube(id);
};

const handleRemoveAndClose = () => {
    const id = activeCube.value?.id;
    if (!id || !removeCube) return;
    removeCube(id);
    emit('close');
};

// Reset activeCubeId whenever the view switches to a new cube
watch(() => props.cubeRow, (newRow) => {
    activeCubeId.value = newRow?.id || null;
    samplePackSeed.value = Date.now();
});

const activeCubeCards = computed(() => {
    if (!activeCubeId.value) return props.cubeCards;
    return props.loadedCubes[activeCubeId.value]?.cards || props.cubeCards;
});

const avgSimilarityScore = computed(() => {
    if (!activeCube.value) return 0;
    const scores = props.similarityMatrix[activeCube.value.id] || {};
    const totalCubes = Object.keys(props.loadedCubes).length - 1;
    if (totalCubes === 0) return 0;
    const totalScore = Object.values(scores).reduce((acc: number, c: any) => acc + c.cosineSimilarity, 0);
    return totalScore / totalCubes;
});

// --- Peer comparison ---
type ComparisonResult = 'high' | 'low';

const cmp = (value: number, key: string): ComparisonResult | null => {
    if (!props.peerStats) return null;
    const s = props.peerStats[key];
    if (!s || s.stddev === 0) return null;
    if (value > s.mean + s.stddev) return 'high';
    if (value < s.mean - s.stddev) return 'low';
    return null;
};

const activeCubeComparisons = computed((): Record<string, ComparisonResult | null> => {
    const cube = activeCube.value;
    if (!cube || !props.peerStats) return {};
    const stats = cube.stats;
    const t = stats?.totalCards || 1;
    return {
        newCardRatio:               cmp((stats?.newCards ?? 0) / t, 'newCardRatio'),
        landRatio:                  cmp((stats?.landCards ?? 0) / t, 'landRatio'),
        creatureRatio:              cmp((stats?.creatureCards ?? 0) / t, 'creatureRatio'),
        removalRatio:               cmp((stats?.cardCounts?.removal ?? 0) / t, 'removalRatio'),
        makesTokensRatio:           cmp((stats?.cardCounts?.makesTokens ?? 0) / t, 'makesTokensRatio'),
        abnormalLayoutRatio:        cmp((stats?.cardCounts?.abnormalLayout ?? 0) / t, 'abnormalLayoutRatio'),
        universesBeyondRatio:       cmp((stats?.cardCounts?.universesBeyond ?? 0) / t, 'universesBeyondRatio'),
        supplementalProductRatio:   cmp((stats?.cardCounts?.supplementalProduct ?? 0) / t, 'supplementalProductRatio'),
        uniqueTokenCount:           cmp(stats?.uniqueTokenCount ?? 0, 'uniqueTokenCount'),
        avgSimilarityScore:         cmp(avgSimilarityScore.value, 'avgSimilarityScore'),
        averageNonLandCmc:          cmp(stats?.averageNonLandCmc ?? 0, 'averageNonLandCmc'),
        averageElo:                 cmp(stats?.averageElo ?? 0, 'averageElo'),
        averagePopularity:          cmp(stats?.averagePopularity ?? 0, 'averagePopularity'),
        blendedRarityScore:         cmp(stats?.blendedRarityScore ?? 0, 'blendedRarityScore'),
        complexityScore:            cmp(stats?.complexityScore ?? 0, 'complexityScore'),
        averageReleaseYear:         cmp(stats?.averageReleaseYear ?? 0, 'averageReleaseYear'),
        medianReleaseYear:          cmp(stats?.medianReleaseYear ?? 0, 'medianReleaseYear'),
        averageWordCount:           cmp(stats?.averageWordCount ?? 0, 'averageWordCount'),
        averageWordCountUnique:     cmp(stats?.averageWordCountUnique ?? 0, 'averageWordCountUnique'),
        uniqueKeywords:             cmp((stats?.uniqueKeywords ?? 0) / t, 'uniqueKeywords'),
        uniqueNonEvergreenKeywords: cmp((stats?.uniqueNonEvergreenKeywords ?? 0) / t, 'uniqueNonEvergreenKeywords'),
    };
});

const mostRecentSet = computed(() => getMostRecentSet(activeCubeCards.value));
const mostRecentSetTooltip = computed(() => {
    const set = mostRecentSet.value;
    if (!set) return '';
    return `${set.setName ?? set.setCode.toUpperCase()} · Released ${set.releaseDate}`;
});

const formattedLastModified = computed(() => {
    const ts = activeCube.value?.lastModified;
    if (!ts) return 'N/A';
    return new Date(ts).toISOString().slice(0, 10);
});

const fullLastModified = computed(() => {
    const ts = activeCube.value?.lastModified;
    if (!ts) return undefined;
    try {
        return new Date(ts).toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'long', timeZone: 'UTC' });
    } catch {
        return undefined;
    }
});

const formattedFetchedAt = computed(() => {
    const ts = activeCube.value?.fetchedAt;
    if (!ts) return 'N/A';
    return useDateFormat(new Date(ts), 'YYYY-MM-DD HH:mm').value;
});

const formatPercentage = (value: number | undefined, total: number | undefined) => {
    const v = value ?? 0;
    const t = total ?? 1;
    return ((v / t) * 100).toFixed(2) + '%';
};

const statTooltip = (base: string, comparison: 'high' | 'low' | null | undefined) => {
    if (!comparison) return base;
    const suffix = comparison === 'high' ? '<br>High among loaded cubes' : '<br>Low among loaded cubes';
    return base + suffix;
};

const renderedBrief = computed(() => {
    const brief = activeCube.value?.brief;
    if (!brief) return '';
    return DOMPurify.sanitize(marked.parse(brief, { async: false }) as string);
});

// Sample Pack
const samplePackSeed = ref(Date.now());

const samplePackUrl = computed(() => {
    if (!activeCube.value) return '';
    return `https://cubecobra.com/cube/samplepackimage/${externalCubeId(activeCube.value)}/${samplePackSeed.value}`;
});

const generateNewPack = () => {
    samplePackSeed.value = Date.now();
};

const applyListFilter = (query: string) => {
    sharedSearchQuery.value = query;
    activeTab.value = 'list';
};

const parsedFilter = computed(() => parseQuery(sharedSearchQuery.value).ast);

const matchingOracleIds = computed<Set<string> | null>(() => {
    const ast = parsedFilter.value;
    if (!ast) return null;
    const ctx: FilterContext = { loadedCubes: {} };
    const counts: Record<string, number> = {};
    for (const card of activeCubeCards.value) {
        counts[card.oracleId] = (counts[card.oracleId] ?? 0) + 1;
    }
    const ids = new Set<string>();
    for (const card of activeCubeCards.value) {
        const row = {
            ...card,
            effectiveColors: card.colors,
            effectiveColorIdentity: card.colorIdentity,
            count: counts[card.oracleId],
        };
        if (evaluateCard(ast, row, ctx)) ids.add(card.oracleId);
    }
    return ids;
});

const filteredCards = computed(() => {
    if (!matchingOracleIds.value) return activeCubeCards.value;
    const ids = matchingOracleIds.value;
    return activeCubeCards.value.filter(c => ids.has(c.oracleId));
});

const filteredKeywordCounts = computed(() => {
    return filteredCards.value.reduce((acc: Record<string, number>, c) => {
        (c.keywords ?? []).forEach(k => { acc[k] = (acc[k] ?? 0) + 1; });
        return acc;
    }, {});
});

const filteredSetCodeDistribution = computed(() => {
    return filteredCards.value.reduce((acc: Record<string, number>, c) => {
        if (c.setCode) acc[c.setCode] = (acc[c.setCode] ?? 0) + 1;
        return acc;
    }, {});
});

// Reset the shared search when the active cube changes.
watch(activeCubeId, () => {
    sharedSearchQuery.value = '';
});

// Tokens tab: unique tokens produced by cards in the cube, sorted alphabetically, with the cards that produce each.
// In `hide` mode, only tokens whose sources match the active search are included (matches CubeListView semantics).
// In `dim` mode, all tokens are included; the template dims unmatched entries and unmatched source names.
const tokensTabData = computed(() => {
    const tokenMap = getTokens();
    const tokenToSources = new Map<string, Map<string, CubeCard>>();

    const sourceCards = filterMode.value === 'hide' ? filteredCards.value : activeCubeCards.value;

    sourceCards.forEach(card => {
        (card.tokenOracleIds ?? []).forEach(tokenId => {
            if (!tokenToSources.has(tokenId)) tokenToSources.set(tokenId, new Map());
            // Dedupe sources by oracleId so cubes with multiple copies (or cards listing the same token twice) render once.
            tokenToSources.get(tokenId)!.set(card.oracleId, card);
        });
    });

    return Array.from(tokenToSources.entries())
        .map(([tokenId, sources]) => ({
            tokenId,
            token: tokenMap[tokenId] as ScryfallToken | undefined,
            sources: Array.from(sources.values()),
        }))
        .filter(entry => entry.token !== undefined)
        .sort((a, b) => (a.token!.name).localeCompare(b.token!.name));
});

// Set of tokenIds whose sources include at least one card matching the active search.
// Null when no search is active. Used for both dim styling and the match count.
const matchedTokenIds = computed<Set<string> | null>(() => {
    const matches = matchingOracleIds.value;
    if (!matches) return null;
    const s = new Set<string>();
    for (const entry of tokensTabData.value) {
        if (entry.sources.some(src => matches.has(src.oracleId))) s.add(entry.tokenId);
    }
    return s;
});

// Unfiltered count of unique renderable tokens in the active cube (independent of filter mode / search).
const totalUniqueTokenCount = computed(() => {
    const tokenMap = getTokens();
    const s = new Set<string>();
    for (const card of activeCubeCards.value) {
        for (const t of (card.tokenOracleIds ?? [])) {
            if (tokenMap[t] !== undefined) s.add(t);
        }
    }
    return s.size;
});
</script>

<style scoped>
.cube-detail-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 16px;
}

.cube-detail-image {
    width: 65px;
    height: 50px;
    border-radius: 8px;
    overflow: hidden;
}

.cube-detail-title-block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.125rem;
}

.cube-detail-name {
    font-size: 1.25rem;
    font-weight: 600;
}

.cube-detail-owner {
    font-size: 0.875rem;
    color: var(--el-text-color-secondary);
}

.cube-detail-snapshot-meta {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.25rem;
    font-size: 0.8rem;
    color: var(--el-text-color-secondary);
}

.cube-detail-snapshot-sep {
    color: var(--el-text-color-disabled);
}

.cube-detail-open-in-tab {
    margin-left: auto;
}

.cube-detail-toolbar {
    display: flex;
    align-items: center;
    min-height: 32px;
    margin-bottom: 8px;
}

.cube-detail-search {
    flex: 1 1 auto;
}

.cube-detail-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    min-width: 0;
    gap: 6px 16px;
    font-size: 0.8rem;
    color: var(--el-text-color-secondary);
}

.cube-detail-meta-item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
}

.most-recent-set {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.cube-detail-meta-item strong {
    color: var(--el-text-color-primary);
    font-weight: 500;
}

.cube-detail-brief {
    margin-top: 0.25rem;
    font-size: 0.875rem;
    color: var(--el-text-color-secondary);
    line-height: 1.4;

    :deep(p) {
        margin: 0;
    }
}

:deep(.el-tabs__content) {
    min-height: 60vh;
}

.chart-row {
    :deep(.chart) {
        width: unset;
        margin: 0 auto;
    }
}

.sample-pack {
    text-align: center;
}

.sample-pack-image-container {
    display: flex;
    justify-content: center;
}

.sample-pack-aspect-box {
    max-width: 1200px;
    width: 100%;
    aspect-ratio: 2440 / 2040;
    background: var(--el-fill-color-light);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.sample-pack-image {
    min-height: 25%;
    width: 100%;
}

.sample-pack-loading {
    font-size: 2rem;
    color: var(--el-text-color-secondary);
    padding: 4rem;
}

.details-tab.el-row .el-col {
    padding: 10px 0;
}

.fetched-at-row {
    display: flex;
    align-items: center;
    padding: 10px;
    padding-top: 4px;
}

.cube-detail-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-top: 12px;
}

.tokens-filter {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 20px;
    margin-bottom: 12px;
}

.tokens-filter .filter-group {
    display: flex;
    align-items: center;
    gap: 6px;
}

.tokens-filter-label {
    font-size: 13px;
    color: var(--el-text-color-regular);
    white-space: nowrap;
}

.tokens-filter .columns-input {
    width: 90px;
}

.tokens-filter-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
}

.tokens-match-count {
    flex-shrink: 0;
    white-space: nowrap;
}

@media (max-width: 760px) {
    .tokens-filter .filter-group-label {
        display: none;
    }
}

.tokens-tab {
    display: grid;
    gap: 16px;
    padding: 8px 0;

    @media (max-width: 760px) {
        gap: 10px;
    }
}

.token-entry {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.token-entry--dimmed {
    opacity: 0.35;
}

.token-source-name--dimmed {
    opacity: 0.4;
}

.token-image {
    width: 100%;
    aspect-ratio: 745 / 1040;
    border-radius: 4.75% / 3.5%;
    background: var(--el-fill-color-light);
}

.token-image-placeholder {
    width: 100%;
    height: 100%;
    background: var(--el-fill-color-light);
    border-radius: 4.75% / 3.5%;
}

.token-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.token-name {
    font-weight: 600;
    font-size: 13px;

    display: flex;
}

.token-type {
    font-size: 12px;
    color: var(--el-text-color-secondary);
}

.token-pt {
    font-size: 12px;
    color: var(--el-text-color-secondary);
}

.token-sources {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    margin-top: 4px;
}

.token-source-name {
    font-size: 12px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    padding: 1px 0;
    justify-content: flex-start;

    &:hover {
        color: var(--el-color-primary);
    }
}

.external-links {
    padding: 10px 0;
}

.external-links a {
    text-decoration: none;
}

.stat-section-title {
    color: var(--el-text-color-regular);
    margin-bottom: 12px;
    font-size: 0.85rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    font-weight: 600;
}

.stat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
}

.stat-item {
    display: flex;
    align-items: center;
    gap: 12px;
}

.stat-icon {
    flex-shrink: 0;
    width: 24px;
    text-align: center;
    opacity: 0.8;
}

.stat-icon-fallback {
    opacity: 0.5;
    color: var(--el-text-color-secondary);
}

.stat-value {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--el-text-color-primary);
}

.stat-label {
    font-size: 0.7rem;
    color: var(--el-text-color-secondary);
}

.stat-secondary {
    font-size: 0.68rem;
    color: var(--el-text-color-placeholder);
}

.graveyard-warning {
    background: rgba(230, 162, 60, 0.1);
    border: 1px solid rgba(230, 162, 60, 0.3);
    border-radius: 6px;
    padding: 8px 12px;
    font-size: 0.8rem;
    color: var(--el-color-warning);
    margin-top: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
}

.stat-value--positive {
    color: #67c23a;
}

.stat-value--negative {
    color: #f56c6c;
}

.history-tab {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    padding: 0.5rem 0;
}

.history-section-title {
    margin: 0 0 0.5rem;
    font-size: 0.95rem;
    color: var(--el-text-color-primary);
}

.history-preset-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

/* Element Plus adds margin-left between adjacent buttons which stacks with flex gap
   and lingers on wrapped rows; rely on the flex gap alone for spacing. */
.history-preset-buttons :deep(.el-button + .el-button) {
    margin-left: 0;
}

/* Uniform button width so preset labels of varying length align consistently. */
.history-preset-buttons :deep(.el-button) {
    min-width: 8.5rem;
}

@media (max-width: 760px) {
    .history-preset-buttons {
        justify-content: center;
    }
}

.history-custom-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
}

.history-loaded {
    border-top: 1px solid var(--el-border-color-lighter);
    padding-top: 1rem;
}

.history-empty {
    color: var(--el-text-color-secondary);
    font-size: 0.85rem;
    padding: 0.5rem 0;
}

.history-live-missing {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
    margin-bottom: 0.75rem;
    background: var(--el-color-info-light-9);
    border-radius: 4px;
    font-size: 0.85rem;
}

.history-snapshot-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--el-border-color-lighter);
}

.history-snapshot-thumb {
    width: 50px;
    height: 35px;
    border-radius: 4px;
}

.history-snapshot-thumb-wrapper {
    position: relative;
    flex-shrink: 0;
}

.history-snapshot-remove {
    position: absolute;
    visibility: hidden;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

.history-snapshot-thumb-img:hover + .history-snapshot-remove,
.history-snapshot-remove:hover {
    visibility: visible;
}

.history-snapshot-name {
    flex: 1;
    font-weight: 500;
}

.history-snapshot-sub {
    display: flex;
    align-items: center;
    gap: 1em;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 2px;
}

.history-snapshot-modified {
    font-variant-numeric: tabular-nums;
}

.history-snapshot-diff {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
}

.diff-added {
    color: #67c23a;
}

.diff-removed {
    color: #f56c6c;
}

.diff-sep {
    color: var(--el-text-color-placeholder);
    margin: 0 1px;
}

.history-snapshot-actions {
    display: flex;
    gap: 0.4rem;
}

.checks-grid {
    display: inline-grid;
    grid-template-columns: auto auto auto;
    column-gap: 16px;
    row-gap: 0px;
    align-items: center;
}
.check-row {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: center;
    font-size: 0.9rem;
    padding: 4px 12px;
    border-radius: 4px;
}
.check-row:nth-child(odd) {
    background: var(--el-fill-color-lighter);
}
.check-row.passed .check-icon { color: var(--el-color-success); }
.check-row.failed .check-icon { color: var(--el-color-danger); }
.check-icon {
    flex-shrink: 0;
}
.check-expression {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--el-text-color-primary);
}
.check-value {
    color: var(--el-text-color-secondary);
    font-variant-numeric: tabular-nums;
    text-align: center;
    padding-left: 8px;
}
</style>
