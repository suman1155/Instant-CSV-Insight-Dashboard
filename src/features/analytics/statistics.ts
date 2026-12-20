import type {
  CategoricalStats,
  ColumnMeta,
  CsvRow,
  DatasetOverviewMetrics,
  DateBucket,
  DateStats,
  NumericStats,
} from '../../types/dataset';
import {
  getEffectiveColumnType,
  inferDateOrder,
  isNullLikeToken,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';
import { buildRowSignature } from '../cleaning/scanner';

export function computeDatasetOverview(
  rows: CsvRow[],
  columns: ColumnMeta[],
  malformedCount = 0
): DatasetOverviewMetrics {
  const headers = columns.map((c) => c.columnId);
  let missingValues = 0;

  for (const row of rows) {
    for (const h of headers) {
      if (isNullLikeToken(row[h])) {
        missingValues++;
      }
    }
  }

  const seen = new Set<string>();
  let duplicateRows = 0;
  for (const row of rows) {
    const allBlank = headers.every((h) => isNullLikeToken(row[h]));
    if (allBlank) continue;
    const sig = buildRowSignature(row, headers);
    if (seen.has(sig)) duplicateRows++;
    else seen.add(sig);
  }

  let numericColumns = 0;
  let textColumns = 0;
  let dateColumns = 0;
  let booleanColumns = 0;
  let mixedColumns = 0;

  for (const col of columns) {
    const t = getEffectiveColumnType(col);
    if (t === 'integer' || t === 'decimal') numericColumns++;
    else if (t === 'date') dateColumns++;
    else if (t === 'boolean') booleanColumns++;
    else if (t === 'mixed') mixedColumns++;
    else textColumns++;
  }

  return {
    totalRows: rows.length,
    totalColumns: columns.length,
    missingValues,
    duplicateRows,
    numericColumns,
    textColumns,
    dateColumns,
    booleanColumns,
    mixedColumns,
    malformedRows: malformedCount,
  };
}

export function computeNumericStats(
  rows: CsvRow[],
  columns: ColumnMeta[]
): NumericStats[] {
  const results: NumericStats[] = [];

  for (const col of columns) {
    const t = getEffectiveColumnType(col);
    if (t !== 'integer' && t !== 'decimal') continue;

    const values: number[] = [];
    let missingCount = 0;

    for (const row of rows) {
      const raw = row[col.columnId];
      if (isNullLikeToken(raw)) {
        missingCount++;
        continue;
      }
      const parsed = parseNumericValue(raw, true);
      if (parsed.valid && parsed.value !== null) {
        values.push(parsed.value);
      } else {
        missingCount++;
      }
    }

    if (values.length === 0) {
      results.push({
        columnId: col.columnId,
        displayName: col.displayName,
        validCount: 0,
        missingCount,
        sum: 0,
        mean: 0,
        median: 0,
        min: 0,
        max: 0,
        stdDev: 0,
      });
      continue;
    }

    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((acc, v) => acc + v, 0);
    const mean = sum / values.length;
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const variance =
      values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    results.push({
      columnId: col.columnId,
      displayName: col.displayName,
      validCount: values.length,
      missingCount,
      sum,
      mean,
      median,
      min,
      max,
      stdDev,
    });
  }

  return results;
}

export function computeCategoricalStats(
  rows: CsvRow[],
  columns: ColumnMeta[]
): CategoricalStats[] {
  const results: CategoricalStats[] = [];

  for (const col of columns) {
    const t = getEffectiveColumnType(col);
    if (t !== 'text' && t !== 'boolean' && t !== 'mixed') continue;

    const counts = new Map<string, number>();
    let validCount = 0;
    let missingCount = 0;

    for (const row of rows) {
      const raw = row[col.columnId];
      if (isNullLikeToken(raw)) {
        missingCount++;
        continue;
      }
      const val = String(raw).trim();
      validCount++;
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }

    const topValues = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({
        value,
        count,
        percentage: validCount > 0 ? (count / validCount) * 100 : 0,
      }));

    results.push({
      columnId: col.columnId,
      displayName: col.displayName,
      validCount,
      missingCount,
      uniqueCount: counts.size,
      topValues,
    });
  }

  return results;
}

export function computeDateStats(
  rows: CsvRow[],
  columns: ColumnMeta[]
): DateStats[] {
  const results: DateStats[] = [];

  for (const col of columns) {
    const t = getEffectiveColumnType(col);
    if (t !== 'date') continue;

    const rawVals = rows.map((r) => r[col.columnId] ?? '');
    const order = inferDateOrder(rawVals);
    const parsedDates: { iso: string; ts: number }[] = [];
    let missingCount = 0;

    for (const raw of rawVals) {
      if (isNullLikeToken(raw)) {
        missingCount++;
        continue;
      }
      const res = parseDateValue(raw, order);
      if (res.valid && res.isoDate && res.timestamp !== null) {
        parsedDates.push({ iso: res.isoDate, ts: res.timestamp });
      } else {
        missingCount++;
      }
    }

    if (parsedDates.length === 0) {
      results.push({
        columnId: col.columnId,
        displayName: col.displayName,
        validCount: 0,
        missingCount,
        earliest: '—',
        latest: '—',
        granularity: 'day',
        distribution: [],
      });
      continue;
    }

    parsedDates.sort((a, b) => a.ts - b.ts);
    const earliest = parsedDates[0].iso;
    const latest = parsedDates[parsedDates.length - 1].iso;
    const spanDays =
      (parsedDates[parsedDates.length - 1].ts - parsedDates[0].ts) /
      (1000 * 60 * 60 * 24);

    let granularity: 'day' | 'month' | 'year' = 'day';
    if (spanDays > 730) granularity = 'year';
    else if (spanDays > 45) granularity = 'month';

    const buckets = new Map<string, number>();
    for (const item of parsedDates) {
      const key =
        granularity === 'year'
          ? item.iso.slice(0, 4)
          : granularity === 'month'
          ? item.iso.slice(0, 7)
          : item.iso;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }

    const distribution: DateBucket[] = Array.from(buckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, count]) => ({ period, count }));

    results.push({
      columnId: col.columnId,
      displayName: col.displayName,
      validCount: parsedDates.length,
      missingCount,
      earliest,
      latest,
      granularity,
      distribution,
    });
  }

  return results;
}
