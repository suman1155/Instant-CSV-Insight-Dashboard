import type { ColumnFilter, ColumnMeta, CsvRow } from '../../types/dataset';
import {
  getEffectiveColumnType,
  inferDateOrder,
  isNullLikeToken,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';

export function applyDatasetFilters(
  rows: CsvRow[],
  columns: ColumnMeta[],
  searchQuery: string,
  columnFilters: Record<string, ColumnFilter>
): CsvRow[] {
  const query = searchQuery.trim().toLowerCase();
  const activeFilters = Object.values(columnFilters).filter((f) => {
    if (f.type === 'text') return Boolean(f.textQuery?.trim());
    if (f.type === 'category') return Boolean(f.selectedCategories?.length);
    if (f.type === 'numeric_range')
      return f.min !== null && f.min !== undefined || f.max !== null && f.max !== undefined;
    if (f.type === 'date_range') return Boolean(f.startDate || f.endDate);
    return false;
  });

  if (!query && activeFilters.length === 0) {
    return rows;
  }

  const headerIds = columns.map((c) => c.columnId);
  const colMap = new Map(columns.map((c) => [c.columnId, c]));

  // Precompute date order per filtered date column
  const dateOrderCache = new Map<string, 'MDY' | 'DMY'>();
  for (const f of activeFilters) {
    const col = colMap.get(f.columnId);
    if (col && getEffectiveColumnType(col) === 'date') {
      dateOrderCache.set(
        f.columnId,
        inferDateOrder(rows.map((r) => r[f.columnId] ?? ''))
      );
    }
  }

  return rows.filter((row) => {
    if (query) {
      const matchesQuery = headerIds.some((h) =>
        String(row[h] ?? '').toLowerCase().includes(query)
      );
      if (!matchesQuery) return false;
    }

    for (const filter of activeFilters) {
      const raw = row[filter.columnId] ?? '';

      if (filter.type === 'text' && filter.textQuery) {
        if (!String(raw).toLowerCase().includes(filter.textQuery.trim().toLowerCase())) {
          return false;
        }
      }

      if (filter.type === 'category' && filter.selectedCategories?.length) {
        const val = isNullLikeToken(raw) ? '(Empty)' : String(raw).trim();
        if (!filter.selectedCategories.includes(val)) {
          return false;
        }
      }

      if (filter.type === 'numeric_range') {
        const parsed = parseNumericValue(raw, true);
        if (!parsed.valid || parsed.value === null) return false;
        if (filter.min !== null && filter.min !== undefined && parsed.value < filter.min) {
          return false;
        }
        if (filter.max !== null && filter.max !== undefined && parsed.value > filter.max) {
          return false;
        }
      }

      if (filter.type === 'date_range') {
        const order = dateOrderCache.get(filter.columnId) ?? 'MDY';
        const parsed = parseDateValue(raw, order);
        if (!parsed.valid || !parsed.isoDate) return false;
        if (filter.startDate && parsed.isoDate < filter.startDate) return false;
        if (filter.endDate && parsed.isoDate > filter.endDate) return false;
      }
    }

    return true;
  });
}

export function countActiveFilters(
  searchQuery: string,
  columnFilters: Record<string, ColumnFilter>
): number {
  let count = searchQuery.trim() ? 1 : 0;
  for (const f of Object.values(columnFilters)) {
    if (f.type === 'text' && f.textQuery?.trim()) count++;
    else if (f.type === 'category' && f.selectedCategories?.length) count++;
    else if (
      f.type === 'numeric_range' &&
      ((f.min !== null && f.min !== undefined) ||
        (f.max !== null && f.max !== undefined))
    )
      count++;
    else if (f.type === 'date_range' && (f.startDate || f.endDate)) count++;
  }
  return count;
}
