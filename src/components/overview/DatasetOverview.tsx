import { AlertTriangle, Columns3, Copy, FileWarning, Rows3 } from 'lucide-react';
import type { ColumnType, CsvRow, DatasetOverviewMetrics } from '../../types/dataset';
import { getEffectiveColumnType } from '../../features/csv/typeDetector';
import { useDashboardStore } from '../../store/useDashboardStore';

interface DatasetOverviewProps {
  metrics: DatasetOverviewMetrics;
  previewRows: CsvRow[];
  filteredRowCount?: number;
  activeFilterCount?: number;
  onClearFilters?: () => void;
}

const COLUMN_TYPE_OPTIONS: { value: ColumnType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'date', label: 'Date / Time' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'mixed', label: 'Mixed' },
];

export function DatasetOverview({
  metrics,
  previewRows,
  filteredRowCount,
  activeFilterCount = 0,
  onClearFilters,
}: DatasetOverviewProps) {
  const {
    columns,
    originalRows,
    parseWarnings,
    appliedCleaningCount,
    updateColumnType,
    setActiveSection,
    issues,
  } = useDashboardStore();

  const pendingIssues = issues.filter((i) => i.status === 'suggested').length;
  const first50 = previewRows.slice(0, 50);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Dataset Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Summary structure, column type detection, and first 50 rows preview.
          </p>
        </div>

        {pendingIssues > 0 && (
          <button
            type="button"
            onClick={() => setActiveSection('cleaning')}
            className="btn-base btn-secondary btn-sm self-start sm:self-auto"
          >
            <span>Review {pendingIssues} Cleaning Suggestion{pendingIssues > 1 ? 's' : ''}</span>
          </button>
        )}
      </div>

      {/* Active Filter Notice */}
      {activeFilterCount > 0 && filteredRowCount !== undefined && (
        <div
          role="status"
          className="surface-card p-4 bg-[#F0F9FF] border-[#BAE6FD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#075985]"
        >
          <span>
            <strong className="font-semibold">{activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} active</strong>{' '}
            ({filteredRowCount.toLocaleString()} of {metrics.totalRows.toLocaleString()} rows matched). Overview shows working-dataset totals; Analytics, Charts, and Explorer reflect filtered rows.
          </span>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="btn-base btn-secondary btn-sm self-start sm:self-auto shrink-0"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {/* Parser Warnings */}
      {parseWarnings.length > 0 && (
        <div
          role="status"
          className="surface-card p-4 bg-[#FFFBEB] border-[#FDE68A] flex items-start gap-3"
        >
          <AlertTriangle
            className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm text-[#92400E]">
            <p className="font-semibold">Parsing notices</p>
            <ul className="mt-1 list-disc list-inside space-y-0.5">
              {parseWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Total Rows</span>
            <Rows3 className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {metrics.totalRows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {appliedCleaningCount > 0
              ? `Originally ${originalRows.length.toLocaleString()} rows`
              : 'All parsed data rows'}
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Total Columns</span>
            <Columns3 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {metrics.totalColumns.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {metrics.numericColumns} numeric · {metrics.textColumns} text · {metrics.dateColumns} date
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Missing Values</span>
            <FileWarning
              className={`w-4 h-4 ${
                metrics.missingValues > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {metrics.missingValues.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {metrics.missingValues > 0
              ? 'Blank cells or null tokens'
              : 'No missing values detected'}
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Duplicate Rows</span>
            <Copy
              className={`w-4 h-4 ${
                metrics.duplicateRows > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {metrics.duplicateRows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {metrics.duplicateRows > 0
              ? 'Exact duplicate records found'
              : 'No duplicate rows'}
          </p>
        </div>
      </div>

      {/* Column Schema & Type Overrides */}
      <section className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Detected Columns & Data Types
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Adjust any column type below if automatic inference needs correction.
            </p>
          </div>
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {metrics.numericColumns} Numeric · {metrics.textColumns} Text ·{' '}
            {metrics.dateColumns} Date · {metrics.booleanColumns} Boolean ·{' '}
            {metrics.mixedColumns} Mixed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">
                <th className="py-2.5 px-4 whitespace-nowrap">Column Name</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Data Type</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Unique</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Missing</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {columns.map((col) => {
                const effType = getEffectiveColumnType(col);
                return (
                  <tr key={col.columnId} className="hover:bg-[var(--surface-muted)]/50">
                    <td className="py-2.5 px-4 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {col.displayName}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Data type for ${col.displayName}`}
                        value={effType}
                        onChange={(e) =>
                          updateColumnType(col.columnId, e.target.value as ColumnType)
                        }
                        className="bg-white border border-[var(--border-color)] rounded-md px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                      >
                        {COLUMN_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-[var(--text-secondary)]">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-tabular ${
                        col.missingCount > 0
                          ? 'text-[#D97706] font-medium'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {col.missingCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[var(--text-secondary)] max-w-[22rem] truncate">
                      {col.sampleValues.length > 0 ? col.sampleValues.join(' · ') : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* First 50 Rows Preview */}
      <section className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Data Preview
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              Showing first {first50.length} of {previewRows.length.toLocaleString()} rows
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('explorer')}
            className="btn-base btn-secondary btn-sm"
          >
            Open Full Explorer
          </button>
        </div>

        <div className="overflow-x-auto max-h-[26rem]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-[var(--surface-muted)] border-b border-[var(--border-color)]">
              <tr>
                <th className="py-2.5 px-3 text-xs font-semibold text-[var(--text-secondary)] w-12 text-right">
                  #
                </th>
                {columns.map((col) => (
                  <th
                    key={col.columnId}
                    className="py-2.5 px-4 text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                  >
                    {col.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {first50.map((row, idx) => (
                <tr key={idx} className="hover:bg-[var(--surface-muted)]/40">
                  <td className="py-2 px-3 text-xs font-mono-tabular text-[var(--text-secondary)] text-right">
                    {idx + 1}
                  </td>
                  {columns.map((col) => {
                    const val = row[col.columnId] ?? '';
                    const effType = getEffectiveColumnType(col);
                    const isNum = effType === 'integer' || effType === 'decimal';
                    return (
                      <td
                        key={col.columnId}
                        className={`py-2 px-4 whitespace-nowrap max-w-[16rem] truncate ${
                          isNum ? 'font-mono-tabular text-right' : 'text-left'
                        } ${
                          val === ''
                            ? 'text-[var(--text-secondary)]/60 italic'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {val === '' ? 'empty' : val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
