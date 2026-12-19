<script setup lang="ts">
import { ref, computed, watch, inject } from 'vue';
import { useDebounceFn, useWindowSize } from '@vueuse/core';
import { ArrowDown, ArrowRight, Delete } from '@element-plus/icons-vue';
import type { CheckCondition, CheckResult, CubeResultRow } from '../types/checks';
import { parseCheckExpression } from '../util/CheckExpressionParser';
import { checkResultSortValue } from '../util/CheckEvaluator';
import { normalizeSortName, castInensitiveSort } from '../util/HelperFunctions';
import { displayName } from '../util/Snapshots';
import { cubeCobraCubeUrl } from '../util/ExternalLinks';
import { openCubeDetailDialogKey } from '../types/injectionKeys';

const props = defineProps<{
  condition: CheckCondition;
  cubeResults: CubeResultRow[];
}>();

const openCubeDetailDialog = inject(openCubeDetailDialogKey, () => {});
const { width: windowWidth } = useWindowSize();
const isMobile = computed(() => windowWidth.value <= 760);

const emit = defineEmits<{
  (e: 'update:expression', value: string): void;
  (e: 'update:label', value: string): void;
  (e: 'delete'): void;
}>();

const localExpression = ref(props.condition.expression);
const localLabel = ref(props.condition.label ?? '');
const parseError = ref<string | null>(null);
const expanded = ref(false);

watch(() => props.condition.expression, (val) => {
  localExpression.value = val;
});

watch(() => props.condition.label, (val) => {
  localLabel.value = val ?? '';
});

const debouncedUpdate = useDebounceFn((val: string) => {
  const result = parseCheckExpression(val);
  parseError.value = result.error;
  emit('update:expression', val);
}, 250);

function onInput(val: string) {
  localExpression.value = val;
  debouncedUpdate(val);
}

function onLabelInput(val: string) {
  localLabel.value = val;
  emit('update:label', val);
}

const passCount = computed(() => {
  return props.cubeResults.filter(r => r.result?.passed).length;
});

const totalCount = computed(() => {
  return props.cubeResults.length;
});

const statusRank = (row: CubeResultRow) => (row.result ? (row.result.passed ? 0 : 1) : 2);
const sortByName = (a: CubeResultRow, b: CubeResultRow) => castInensitiveSort(normalizeSortName(a.name), normalizeSortName(b.name));
const sortByStatus = (a: CubeResultRow, b: CubeResultRow) => statusRank(a) - statusRank(b);
const sortByOwner = (a: CubeResultRow, b: CubeResultRow) => castInensitiveSort(a.owner ?? '', b.owner ?? '');
const sortBySize = (a: CubeResultRow, b: CubeResultRow) => a.size - b.size;
const sortByValue = (a: CubeResultRow, b: CubeResultRow) => checkResultSortValue(a.result) - checkResultSortValue(b.result);

const sortedCubeResults = computed(() => {
  return [...props.cubeResults].sort((a, b) => sortByStatus(a, b) || sortByName(a, b));
});

function formatValue(result: CheckResult): string {
  if (result.expressionType === 'relative') return `${result.lhsValue} vs ${result.rhsValue}`;
  const digits = result.expressionType === 'aggregate' ? 2 : result.isPercentage ? 1 : 0;
  return `${result.lhsValue.toFixed(digits)}${result.isPercentage ? '%' : ''}`;
}
</script>

<template>
    <div class="check-condition-row">
        <div class="condition-header">
            <el-input
                class="label-input"
                :model-value="localLabel"
                placeholder="Label"
                @update:model-value="onLabelInput"
            >
                <template #prepend>Label</template>
            </el-input>
            <div class="expression-group">
                <el-input
                    :model-value="localExpression"
                    placeholder="Enter check expression..."
                    :class="{ 'is-error': parseError }"
                    @input="onInput"
                >
                    <template #append>
                        <span class="pass-count" @click="expanded = !expanded">
                            <el-icon :size="14">
                                <ArrowDown v-if="expanded" />
                                <ArrowRight v-else />
                            </el-icon>
                            {{ passCount }}/{{ totalCount }}
                        </span>
                    </template>
                </el-input>
                <el-button type="danger" text :icon="Delete" @click="$emit('delete')" />
            </div>
        </div>
        <div v-if="parseError" class="parse-error">
            {{ parseError }}
        </div>
        <el-table
            v-if="expanded"
            :data="sortedCubeResults"
            max-height="400"
            size="small"
            row-key="cubeId"
            class="cube-results-table"
        >
            <el-table-column label="Pass" width="70" sortable :sort-method="sortByStatus">
                <template #default="{ row }">
                    <el-tag v-if="row.result" size="small" :type="row.result.passed ? 'success' : 'danger'" disable-transitions>{{ row.result.passed ? 'Pass' : 'Fail' }}</el-tag>
                    <span v-else class="no-result">&mdash;</span>
                </template>
            </el-table-column>
            <el-table-column label="Cube" :min-width="isMobile ? 120 : 180" sortable :sort-method="sortByName">
                <template #default="{ row }">
                    <el-link :href="cubeCobraCubeUrl(row)" target="_blank" @click.prevent="openCubeDetailDialog(row.cubeId)">{{ displayName(row) }}</el-link>
                </template>
            </el-table-column>
            <el-table-column v-if="!isMobile" prop="owner" label="Owner" min-width="110" sortable :sort-method="sortByOwner" />
            <el-table-column v-if="!isMobile" label="Cards" width="80" align="right" sortable :sort-method="sortBySize">
                <template #default="{ row }">{{ row.size }}</template>
            </el-table-column>
            <el-table-column label="Value" :width="isMobile ? 90 : 110" align="right" sortable :sort-method="sortByValue">
                <template #default="{ row }">
                    <span v-if="row.result" class="result-value">{{ formatValue(row.result) }}</span>
                </template>
            </el-table-column>
        </el-table>
    </div>
</template>

<style scoped>
.check-condition-row {
    padding: 12px 0;
}
.check-condition-row + .check-condition-row {
    border-top: 1px solid var(--el-border-color-lighter);
}
.condition-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}
.condition-header .label-input {
    flex: 0 1 200px;
}
.expression-group {
    flex: 1 1 280px;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}
.expression-group .el-input {
    flex: 1;
    min-width: 0;
}
.condition-header .el-input.is-error :deep(.el-input__wrapper) {
    box-shadow: 0 0 0 1px var(--el-color-danger) inset;
}
.condition-header :deep(.el-input-group__append),
.expression-group :deep(.el-input-group__append) {
    cursor: pointer;
    user-select: none;
    width: 90px;
    flex-shrink: 0;
    padding: 0;
}
@media (max-width: 600px) {
    .condition-header .label-input,
    .condition-header .expression-group {
        flex-basis: 100%;
    }
}
.pass-count {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    padding: 0 12px;
    height: 100%;
    width: 100%;
}
.parse-error {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-color-danger);
    padding-left: 12px;
}

.cube-results-table {
    margin-top: 8px;
}
.no-result { color: var(--el-text-color-placeholder); }
.result-value { font-variant-numeric: tabular-nums; }
</style>
