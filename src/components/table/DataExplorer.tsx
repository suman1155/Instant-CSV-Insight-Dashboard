import { useEffect, useMemo, useRef, useState } from 'react';
import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  type LegacyColumnDef,
  useLegacyTable,
} from '@tanstack/react-table/legacy';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Filter,
  Search,
  X,
} from 'lucide-react';
import type { ColumnFilter, ColumnMeta, CsvRow } from '../../types/dataset';
import {
  getEffectiveColumnType,
  inferDateOrder,
  isNullLikeToken,
  parseDateValue,
  parseNumericValue,
} from '../../features/csv/typeDetector';
import { useDashboardStore } from '../../store/useDashboardStore';

interface DataExplorerProps {
  filteredRows: CsvRow[];
  activeFilterCount: number;
}

const columnHelper = legacyCreateColumnHelper<CsvRow>();

export function DataExplorer({
  filteredRows,
  activeFilterCount,
}: DataExplorerProps) {
  const {
    columns,
    workingRows,
    searchQuery,
    columnFilters,
    setSearchQuery,
    setColumnFilter,
    clearAllFilters,
  } = useDashboardStore();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedFilterCol, setSelectedFilterCol] = useState<string>(() => {
    const preferred = columns.find(
      (c) => c.uniqueCount >= 2 && c.uniqueCount <= 15
    );
    return preferred?.columnId ?? columns[0]?.columnId ?? '';
  });

  const tableContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!columns.some((c) => c.columnId === selectedFilterCol)) {
      const preferred = columns.find(
        (c) => c.uniqueCount >= 2 && c.uniqueCount <= 15
      );
      setSelectedFilterCol(preferred?.columnId ?? columns[0]?.columnId ?? '');
    }
  }, [columns, selectedFilterCol]);

  const activeFilterColMeta: ColumnMeta | undefined =
    columns.find((c) => c.columnId === selectedFilterCol) ?? columns[0];

  const categoryChoices = useMemo(() => {
    if (!activeFilterColMeta) return [];
    const counts = new Map<string, number>();
    for (const r of workingRows) {
      const raw = r[activeFilterColMeta.columnId] ?? '';
      const label = isNullLikeToken(raw) ? '(Empty)' : String(raw).trim();
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30);
  }, [activeFilterColMeta, workingRows]);

  const dateOrdersByCol = useMemo(() => {
    const map = new Map<string, 'MDY' | 'DMY'>();
    for (const col of columns) {
      if (getEffectiveColumnType(col) === 'date') {
        map.set(
          col.columnId,
          inferDateOrder(workingRows.slice(0, 200).map((r) => r[col.columnId] ?? ''))
        );
      }
    }
    return map;
  }, [columns, workingRows]);

  const tableColumns = useMemo(
    () =>
      columns.map((col) => {
        const effType = getEffectiveColumnType(col);
        const isNum = effType === 'integer' || effType === 'decimal';
        const isDate = effType === 'date';
        const dateOrder = dateOrdersByCol.get(col.columnId) ?? 'MDY';
        return columnHelper.accessor((row) => row[col.columnId] ?? '', {
          id: col.columnId,
          header: col.displayName,
          cell: (info) => {
            const val = info.getValue();
            return (
              <span
                className={
                  val === ''
                    ? 'text-[var(--text-secondary)]/55 italic'
                    : isNum
                    ? 'font-mono-tabular'
                    : ''
                }
              >
                {val === '' ? 'empty' : val}
              </span>
            );
          },
          sortFn: (rowA, rowB, colId) => {
            const a = String(rowA.getValue(colId) ?? '');
            const b = String(rowB.getValue(colId) ?? '');
            if (isNum) {
              const pa = parseNumericValue(a, true);
              const pb = parseNumericValue(b, true);
              if (pa.valid && pa.value !== null && pb.valid && pb.value !== null) {
                return pa.value - pb.value;
              }
              if (pa.valid) return -1;
              if (pb.valid) return 1;
              return a.localeCompare(b, undefined, { numeric: true });
            }
            if (isDate) {
              const da = parseDateValue(a, dateOrder);
              const db = parseDateValue(b, dateOrder);
              if (da.valid && da.timestamp !== null && db.valid && db.timestamp !== null) {
                return da.timestamp - db.timestamp;
              }
              if (da.valid) return -1;
              if (db.valid) return 1;
              return a.localeCompare(b, undefined, { numeric: true });
            }
            const aEmpty = isNullLikeToken(a);
            const bEmpty = isNullLikeToken(b);
            if (!aEmpty && bEmpty) return -1;
            if (aEmpty && !bEmpty) return 1;
            return a.localeCompare(b, undefined, { numeric: true });
          },
        });
      }),
    [columns, dateOrdersByCol]
  );

  const table = useLegacyTable({
    data: filteredRows,
    columns: tableColumns as LegacyColumnDef<CsvRow, unknown>[],
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const { rows: tableRows } = table.getRowModel();

  const rowVirtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 40,
    overscan: 12,
  });

  const currentColFilter: ColumnFilter | undefined = activeFilterColMeta
    ? columnFilters[activeFilterColMeta.columnId]
    : undefined;

  const activeColType = activeFilterColMeta
    ? getEffectiveColumnType(activeFilterColMeta)
    : 'text';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Data Explorer
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
            Showing {filteredRows.length.toLocaleString()} of{' '}
            {workingRows.length.toLocaleString()} matching records. Filtering updates
            Summary Analytics and Charts live.
          </p>
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="btn-base btn-secondary btn-sm self-start sm:self-auto"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Clear All Filters ({activeFilterCount})</span>
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="surface-card p-4 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search across all columns"
              placeholder="Search across all columns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[var(--border-color)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
            />
          </div>

          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((v) => !v)}
            className="btn-base btn-secondary btn-sm"
          >
            <Filter className="w-4 h-4" aria-hidden="true" />
            <span>Column Filters</span>
            {Object.keys(columnFilters).length > 0 && (
              <span className="font-mono-tabular text-xs font-semibold text-[#4F46E5]">
                ({Object.keys(columnFilters).length})
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Column Filter Builder */}
        {filtersOpen && activeFilterColMeta && (
          <div className="pt-4 border-t border-[var(--border-color)] flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4">
                <label
                  htmlFor="filter-column-select"
                  className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                >
                  Filter by column
                </label>
                <select
                  id="filter-column-select"
                  value={activeFilterColMeta.columnId}
                  onChange={(e) => setSelectedFilterCol(e.target.value)}
                  className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {columns.map((c) => (
                    <option key={c.columnId} value={c.columnId}>
                      {c.displayName} ({getEffectiveColumnType(c)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-8">
                {activeColType === 'integer' || activeColType === 'decimal' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="filter-min-num"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        Minimum {activeFilterColMeta.displayName}
                      </label>
                      <input
                        id="filter-min-num"
                        type="number"
                        step="any"
                        placeholder="No min"
                        value={
                          currentColFilter?.type === 'numeric_range' &&
                          currentColFilter.min !== null &&
                          currentColFilter.min !== undefined
                            ? currentColFilter.min
                            : ''
                        }
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsedNum = raw === '' ? null : Number(raw);
                          const minVal =
                            parsedNum !== null && Number.isFinite(parsedNum)
                              ? parsedNum
                              : null;
                          const existingMax =
                            currentColFilter?.type === 'numeric_range'
                              ? currentColFilter.max ?? null
                              : null;
                          if (minVal === null && existingMax === null) {
                            setColumnFilter(activeFilterColMeta.columnId, null);
                          } else {
                            setColumnFilter(activeFilterColMeta.columnId, {
                              columnId: activeFilterColMeta.columnId,
                              type: 'numeric_range',
                              min: minVal,
                              max: existingMax,
                            });
                          }
                        }}
                        className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="filter-max-num"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        Maximum {activeFilterColMeta.displayName}
                      </label>
                      <input
                        id="filter-max-num"
                        type="number"
                        step="any"
                        placeholder="No max"
                        value={
                          currentColFilter?.type === 'numeric_range' &&
                          currentColFilter.max !== null &&
                          currentColFilter.max !== undefined
                            ? currentColFilter.max
                            : ''
                        }
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsedNum = raw === '' ? null : Number(raw);
                          const maxVal =
                            parsedNum !== null && Number.isFinite(parsedNum)
                              ? parsedNum
                              : null;
                          const existingMin =
                            currentColFilter?.type === 'numeric_range'
                              ? currentColFilter.min ?? null
                              : null;
                          if (existingMin === null && maxVal === null) {
                            setColumnFilter(activeFilterColMeta.columnId, null);
                          } else {
                            setColumnFilter(activeFilterColMeta.columnId, {
                              columnId: activeFilterColMeta.columnId,
                              type: 'numeric_range',
                              min: existingMin,
                              max: maxVal,
                            });
                          }
                        }}
                        className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>
                ) : activeColType === 'date' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="filter-start-date"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        From Date
                      </label>
                      <input
                        id="filter-start-date"
                        type="date"
                        value={
                          currentColFilter?.type === 'date_range'
                            ? currentColFilter.startDate ?? ''
                            : ''
                        }
                        onChange={(e) => {
                          const start = e.target.value;
                          const end =
                            currentColFilter?.type === 'date_range'
                              ? currentColFilter.endDate ?? ''
                              : '';
                          if (!start && !end) {
                            setColumnFilter(activeFilterColMeta.columnId, null);
                          } else {
                            setColumnFilter(activeFilterColMeta.columnId, {
                              columnId: activeFilterColMeta.columnId,
                              type: 'date_range',
                              startDate: start,
                              endDate: end,
                            });
                          }
                        }}
                        className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="filter-end-date"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        To Date
                      </label>
                      <input
                        id="filter-end-date"
                        type="date"
                        value={
                          currentColFilter?.type === 'date_range'
                            ? currentColFilter.endDate ?? ''
                            : ''
                        }
                        onChange={(e) => {
                          const end = e.target.value;
                          const start =
                            currentColFilter?.type === 'date_range'
                              ? currentColFilter.startDate ?? ''
                              : '';
                          if (!start && !end) {
                            setColumnFilter(activeFilterColMeta.columnId, null);
                          } else {
                            setColumnFilter(activeFilterColMeta.columnId, {
                              columnId: activeFilterColMeta.columnId,
                              type: 'date_range',
                              startDate: start,
                              endDate: end,
                            });
                          }
                        }}
                        className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>
                ) : activeFilterColMeta.uniqueCount <= 25 ? (
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                      Select categories in {activeFilterColMeta.displayName}
                    </p>
                    <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                      {categoryChoices.map(([val, cnt]) => {
                        const selected =
                          currentColFilter?.type === 'category' &&
                          currentColFilter.selectedCategories?.includes(val);
                        return (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={Boolean(selected)}
                            onClick={() => {
                              const prev =
                                currentColFilter?.type === 'category'
                                  ? currentColFilter.selectedCategories ?? []
                                  : [];
                              const next = prev.includes(val)
                                ? prev.filter((item) => item !== val)
                                : [...prev, val];
                              if (next.length === 0) {
                                setColumnFilter(activeFilterColMeta.columnId, null);
                              } else {
                                setColumnFilter(activeFilterColMeta.columnId, {
                                  columnId: activeFilterColMeta.columnId,
                                  type: 'category',
                                  selectedCategories: next,
                                });
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                : 'bg-white text-[var(--text-primary)] border-[var(--border-color)] hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            {val} ({cnt})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="filter-text-contains"
                      className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                    >
                      {activeFilterColMeta.displayName} contains
                    </label>
                    <input
                      id="filter-text-contains"
                      type="text"
                      placeholder={`Filter ${activeFilterColMeta.displayName}...`}
                      value={
                        currentColFilter?.type === 'text'
                          ? currentColFilter.textQuery ?? ''
                          : ''
                      }
                      onChange={(e) => {
                        const q = e.target.value;
                        if (!q.trim()) {
                          setColumnFilter(activeFilterColMeta.columnId, null);
                        } else {
                          setColumnFilter(activeFilterColMeta.columnId, {
                            columnId: activeFilterColMeta.columnId,
                            type: 'text',
                            textQuery: q,
                          });
                        }
                      }}
                      className="w-full bg-white border border-[var(--border-color)] rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contained Scrollable Table */}
      <div className="surface-card overflow-hidden">
        {tableRows.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              No records match your filters
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Try broadening your search query or clearing active column filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn-base btn-primary btn-sm mt-4"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div
            ref={tableContainerRef}
            className="overflow-auto max-h-[34rem] w-full"
          >
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-[var(--surface-muted)] border-b border-[var(--border-color)]">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    <th className="py-2.5 px-3 text-xs font-semibold text-[var(--text-secondary)] w-12 text-right">
                      #
                    </th>
                    {headerGroup.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          aria-sort={
                            sorted === 'asc'
                              ? 'ascending'
                              : sorted === 'desc'
                              ? 'descending'
                              : 'none'
                          }
                          className="py-2.5 px-4 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <span>
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                            </span>
                            {sorted === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" aria-hidden="true" />
                            ) : sorted === 'desc' ? (
                              <ArrowDown className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" aria-hidden="true" />
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 opacity-45 shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-[var(--border-color)]">
                {(() => {
                  const virtualItems = rowVirtualizer.getVirtualItems();
                  const paddingTop =
                    virtualItems.length > 0 ? virtualItems[0].start : 0;
                  const paddingBottom =
                    virtualItems.length > 0
                      ? rowVirtualizer.getTotalSize() -
                        virtualItems[virtualItems.length - 1].end
                      : 0;
                  return (
                    <>
                      {paddingTop > 0 && (
                        <tr>
                          <td
                            colSpan={columns.length + 1}
                            style={{ height: `${paddingTop}px`, padding: 0, border: 0 }}
                          />
                        </tr>
                      )}
                      {virtualItems.map((virtualRow) => {
                        const row = tableRows[virtualRow.index];
                        return (
                          <tr
                            key={row.id}
                            className="hover:bg-[var(--surface-muted)]/45"
                          >
                            <td className="py-2 px-3 text-xs font-mono-tabular text-[var(--text-secondary)] w-12 text-right">
                              {virtualRow.index + 1}
                            </td>
                            {row.getVisibleCells().map((cell) => {
                              const colMeta = columns.find(
                                (c) => c.columnId === cell.column.id
                              );
                              const effType = colMeta
                                ? getEffectiveColumnType(colMeta)
                                : 'text';
                              const isNum =
                                effType === 'integer' || effType === 'decimal';
                              return (
                                <td
                                  key={cell.id}
                                  className={`py-2 px-4 whitespace-nowrap max-w-[18rem] truncate ${
                                    isNum ? 'text-right' : 'text-left'
                                  }`}
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext()
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                      {paddingBottom > 0 && (
                        <tr>
                          <td
                            colSpan={columns.length + 1}
                            style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }}
                          />
                        </tr>
                      )}
                    </>
                  );
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
