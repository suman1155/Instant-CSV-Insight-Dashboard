import type {
  AggregationMode,
  ChartConfig,
  ColumnMeta,
  CsvRow,
} from '../../types/dataset';
import {
  getEffectiveColumnType,
  inferDateOrder,
  isNullLikeToken,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';

export interface CategoricalChartDatum {
  label: string;
  value: number;
  count: number;
}

export interface ScatterChartDatum {
  x: number;
  y: number;
  label?: string;
}

export interface BuiltChartData {
  kind: 'categorical' | 'scatter' | 'empty';
  data: CategoricalChartDatum[] | ScatterChartDatum[];
  emptyReason?: string;
  xLabel: string;
  yLabel: string;
}

/**
 * Recommends up to 4 suitable interactive charts based on detected column types and cardinality.
 */
export function recommendCharts(columns: ColumnMeta[]): ChartConfig[] {
  const numericCols = columns.filter((c) => {
    const t = getEffectiveColumnType(c);
    return t === 'integer' || t === 'decimal';
  });
  const dateCols = columns.filter((c) => getEffectiveColumnType(c) === 'date');
  const categoryCols = columns
    .filter((c) => {
      const t = getEffectiveColumnType(c);
      return t === 'text' || t === 'boolean';
    })
    .filter((c) => c.uniqueCount >= 2 && c.uniqueCount <= 25)
    .sort((a, b) => {
      const aLooksId = /\b(id|code|uuid|key)\b/i.test(a.displayName) ? 1 : 0;
      const bLooksId = /\b(id|code|uuid|key)\b/i.test(b.displayName) ? 1 : 0;
      if (aLooksId !== bLooksId) return aLooksId - bLooksId;
      const aSweet = a.uniqueCount >= 2 && a.uniqueCount <= 12 ? 0 : 1;
      const bSweet = b.uniqueCount >= 2 && b.uniqueCount <= 12 ? 0 : 1;
      if (aSweet !== bSweet) return aSweet - bSweet;
      return a.uniqueCount - b.uniqueCount;
    });

  const lowCardCats = categoryCols.filter((c) => c.uniqueCount >= 2 && c.uniqueCount <= 8);
  const configs: ChartConfig[] = [];

  // 1. Line chart: Date + Numeric (or Date frequency)
  if (dateCols.length > 0) {
    const dCol = dateCols[0];
    const yCol = numericCols[numericCols.length - 1] ?? numericCols[0];
    configs.push({
      id: 'chart-1',
      title: yCol ? `${yCol.displayName} over time` : `Records over ${dCol.displayName}`,
      description: yCol
        ? `Tracks total ${yCol.displayName} across ${dCol.displayName}.`
        : `Record volume across ${dCol.displayName}.`,
      chartType: 'line',
      xAxisColumn: dCol.columnId,
      yAxisColumn: yCol?.columnId ?? '',
      aggregation: yCol ? 'sum' : 'count',
      recommended: true,
      reason: `Date column "${dCol.displayName}" paired with ${yCol ? `"${yCol.displayName}"` : 'row counts'}.`,
    });
  }

  // 2. Bar chart: Category + Numeric
  if (categoryCols.length > 0) {
    const cCol = categoryCols[0];
    const yCol = numericCols[numericCols.length - 1] ?? numericCols[0];
    configs.push({
      id: 'chart-2',
      title: yCol
        ? `${yCol.displayName} by ${cCol.displayName}`
        : `Count by ${cCol.displayName}`,
      description: `Compares ${yCol ? yCol.displayName : 'records'} across ${cCol.displayName} categories.`,
      chartType: 'bar',
      xAxisColumn: cCol.columnId,
      yAxisColumn: yCol?.columnId ?? '',
      aggregation: yCol ? 'sum' : 'count',
      recommended: true,
      reason: `Categorical column "${cCol.displayName}" (${cCol.uniqueCount} unique values).`,
    });
  }

  // 3. Doughnut / Pie chart: only for low-cardinality categories (<= 8)
  if (lowCardCats.length > 0) {
    const pCol = lowCardCats[lowCardCats.length > 1 ? 1 : 0];
    const yCol = numericCols[0];
    configs.push({
      id: 'chart-3',
      title: yCol
        ? `Share of ${yCol.displayName} by ${pCol.displayName}`
        : `Distribution of ${pCol.displayName}`,
      description: `Part-to-whole breakdown across ${pCol.uniqueCount} ${pCol.displayName} groups.`,
      chartType: 'doughnut',
      xAxisColumn: pCol.columnId,
      yAxisColumn: yCol?.columnId ?? '',
      aggregation: yCol ? 'sum' : 'count',
      recommended: true,
      reason: `Low-cardinality column (${pCol.uniqueCount} groups) suits a doughnut view.`,
    });
  }

  // 4. Histogram for numeric distribution OR Scatter for 2 numeric columns
  if (numericCols.length >= 2) {
    const xNum = numericCols[0];
    const yNum = numericCols[numericCols.length - 1];
    configs.push({
      id: 'chart-4',
      title: `${yNum.displayName} vs. ${xNum.displayName}`,
      description: `Explores the relationship between ${xNum.displayName} and ${yNum.displayName}.`,
      chartType: 'scatter',
      xAxisColumn: xNum.columnId,
      yAxisColumn: yNum.columnId,
      aggregation: 'sum',
      recommended: true,
      reason: `Two numeric columns allow correlation analysis.`,
    });
  } else if (numericCols.length === 1) {
    const nCol = numericCols[0];
    configs.push({
      id: 'chart-4',
      title: `${nCol.displayName} distribution`,
      description: `Frequency distribution across value ranges of ${nCol.displayName}.`,
      chartType: 'histogram',
      xAxisColumn: nCol.columnId,
      yAxisColumn: '',
      aggregation: 'count',
      recommended: true,
      reason: `Histogram reveals spread and skew for "${nCol.displayName}".`,
    });
  }

  // Fallback if dataset is purely high-cardinality text
  if (configs.length === 0 && columns.length > 0) {
    const firstCol = columns[0];
    configs.push({
      id: 'chart-1',
      title: `Top values in ${firstCol.displayName}`,
      description: `Frequency of the most common values in ${firstCol.displayName}.`,
      chartType: 'bar',
      xAxisColumn: firstCol.columnId,
      yAxisColumn: '',
      aggregation: 'count',
      recommended: false,
    });
  }

  return configs.slice(0, 4);
}

export function buildChartData(
  rows: CsvRow[],
  columns: ColumnMeta[],
  config: ChartConfig
): BuiltChartData {
  const xCol = columns.find((c) => c.columnId === config.xAxisColumn);
  const yCol = columns.find((c) => c.columnId === config.yAxisColumn);

  if (!xCol) {
    return {
      kind: 'empty',
      data: [],
      emptyReason: 'Select an X-axis column to render this chart.',
      xLabel: '',
      yLabel: '',
    };
  }

  if (rows.length === 0) {
    return {
      kind: 'empty',
      data: [],
      emptyReason: 'No rows match the current search or filters.',
      xLabel: xCol.displayName,
      yLabel: yCol?.displayName ?? 'Count',
    };
  }

  // Scatter plot requires two numeric columns
  if (config.chartType === 'scatter') {
    if (!yCol) {
      return {
        kind: 'empty',
        data: [],
        emptyReason: 'Scatter plots require both an X-axis and a Y-axis numeric column.',
        xLabel: xCol.displayName,
        yLabel: '',
      };
    }

    const points: ScatterChartDatum[] = [];
    for (const row of rows) {
      const rx = parseNumericValue(row[xCol.columnId], true);
      const ry = parseNumericValue(row[yCol.columnId], true);
      if (rx.valid && rx.value !== null && ry.valid && ry.value !== null) {
        points.push({ x: rx.value, y: ry.value });
      }
      if (points.length >= 600) break;
    }

    if (points.length === 0) {
      return {
        kind: 'empty',
        data: [],
        emptyReason: `Both "${xCol.displayName}" and "${yCol.displayName}" must contain valid numbers for a scatter plot.`,
        xLabel: xCol.displayName,
        yLabel: yCol.displayName,
      };
    }

    return {
      kind: 'scatter',
      data: points,
      xLabel: xCol.displayName,
      yLabel: yCol.displayName,
    };
  }

  // Histogram bins numeric X-axis values
  if (config.chartType === 'histogram') {
    const nums: number[] = [];
    for (const row of rows) {
      const parsed = parseNumericValue(row[xCol.columnId], true);
      if (parsed.valid && parsed.value !== null) {
        nums.push(parsed.value);
      }
    }

    if (nums.length === 0) {
      return {
        kind: 'empty',
        data: [],
        emptyReason: `"${xCol.displayName}" contains no valid numeric values for a histogram.`,
        xLabel: xCol.displayName,
        yLabel: 'Frequency',
      };
    }

    const min = Math.min(...nums);
    const max = Math.max(...nums);
    if (min === max) {
      return {
        kind: 'categorical',
        data: [{ label: String(min), value: nums.length, count: nums.length }],
        xLabel: xCol.displayName,
        yLabel: 'Frequency',
      };
    }

    const binCount = Math.min(10, Math.max(4, Math.ceil(Math.sqrt(nums.length))));
    const step = (max - min) / binCount;
    const bins = Array.from({ length: binCount }, (_, idx) => {
      const start = min + idx * step;
      const end = idx === binCount - 1 ? max : min + (idx + 1) * step;
      const fmt = (n: number) =>
        Math.abs(n) >= 100 ? n.toFixed(0) : Number(n.toFixed(2)).toString();
      return {
        label: `${fmt(start)}–${fmt(end)}`,
        value: 0,
        count: 0,
      };
    });

    for (const val of nums) {
      let idx = Math.floor((val - min) / step);
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      bins[idx].value += 1;
      bins[idx].count += 1;
    }

    return {
      kind: 'categorical',
      data: bins,
      xLabel: xCol.displayName,
      yLabel: 'Frequency',
    };
  }

  // Bar, Line, Pie, Doughnut
  const effXType = getEffectiveColumnType(xCol);
  const dateOrder =
    effXType === 'date'
      ? inferDateOrder(rows.map((r) => r[xCol.columnId] ?? ''))
      : 'MDY';

  const useCountOnly = !yCol || config.aggregation === 'count';
  const grouped = new Map<string, { sum: number; count: number; sortKey: string }>();

  for (const row of rows) {
    const rawX = row[xCol.columnId] ?? '';
    if (isNullLikeToken(rawX)) continue;

    let label = String(rawX).trim();
    let sortKey = label;

    if (effXType === 'date') {
      const parsedDate = parseDateValue(rawX, dateOrder);
      if (!parsedDate.valid || !parsedDate.isoDate) continue;
      // Group by YYYY-MM if line chart has many dates
      label = rows.length > 60 ? parsedDate.isoDate.slice(0, 7) : parsedDate.isoDate;
      sortKey = label;
    }

    let yVal = 1;
    if (!useCountOnly && yCol) {
      const parsedY = parseNumericValue(row[yCol.columnId], true);
      if (!parsedY.valid || parsedY.value === null) continue;
      yVal = parsedY.value;
    }

    const existing = grouped.get(label);
    if (existing) {
      existing.sum += yVal;
      existing.count += 1;
    } else {
      grouped.set(label, { sum: yVal, count: 1, sortKey });
    }
  }

  if (grouped.size === 0) {
    return {
      kind: 'empty',
      data: [],
      emptyReason: `No valid ${useCountOnly ? 'categories' : 'numeric Y values'} found for this selection.`,
      xLabel: xCol.displayName,
      yLabel: useCountOnly ? 'Count' : yCol?.displayName ?? 'Value',
    };
  }

  let entries = Array.from(grouped.entries()).map(([label, stats]) => {
    let val = stats.count;
    if (!useCountOnly) {
      val =
        config.aggregation === 'average'
          ? Number((stats.sum / stats.count).toFixed(2))
          : Number(stats.sum.toFixed(2));
    }
    return {
      label,
      value: val,
      count: stats.count,
      sortKey: stats.sortKey,
    };
  });

  if (effXType === 'date' || config.chartType === 'line') {
    entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    entries = entries.slice(0, 60);
  } else {
    entries.sort((a, b) => b.value - a.value);
    const maxSlice = config.chartType === 'pie' || config.chartType === 'doughnut' ? 8 : 14;
    if (entries.length > maxSlice && (config.chartType === 'pie' || config.chartType === 'doughnut')) {
      const top = entries.slice(0, maxSlice - 1);
      const rest = entries.slice(maxSlice - 1);
      const otherVal = rest.reduce((acc, r) => acc + r.value, 0);
      const otherCount = rest.reduce((acc, r) => acc + r.count, 0);
      entries = [
        ...top,
        { label: 'Other', value: Number(otherVal.toFixed(2)), count: otherCount, sortKey: 'zzz' },
      ];
    } else {
      entries = entries.slice(0, maxSlice);
    }
  }

  const aggLabel: Record<AggregationMode, string> = {
    count: 'Count',
    sum: yCol ? `Sum of ${yCol.displayName}` : 'Count',
    average: yCol ? `Avg ${yCol.displayName}` : 'Count',
  };

  return {
    kind: 'categorical',
    data: entries.map(({ label, value, count }) => ({ label, value, count })),
    xLabel: xCol.displayName,
    yLabel: useCountOnly ? 'Count' : aggLabel[config.aggregation],
  };
}
