import { Calendar, Hash, Layers } from 'lucide-react';
import type {
  CategoricalStats,
  DateStats,
  NumericStats,
} from '../../types/dataset';

interface AnalyticsDashboardProps {
  numericStats: NumericStats[];
  categoricalStats: CategoricalStats[];
  dateStats: DateStats[];
  filteredRowCount: number;
  totalRowCount: number;
  activeFilterCount: number;
  onClearFilters: () => void;
}

function formatStatNumber(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (Math.abs(val) >= 1000) {
    return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return val.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export function AnalyticsDashboard({
  numericStats,
  categoricalStats,
  dateStats,
  filteredRowCount,
  totalRowCount,
  activeFilterCount,
  onClearFilters,
}: AnalyticsDashboardProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Summary Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
            Calculated from {filteredRowCount.toLocaleString()} of{' '}
            {totalRowCount.toLocaleString()} working rows.
          </p>
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="btn-base btn-secondary btn-sm self-start sm:self-auto"
          >
            Clear {activeFilterCount} Active Filter{activeFilterCount > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Empty Filtered State */}
      {filteredRowCount === 0 ? (
        <div className="surface-card p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            No matching rows for statistics
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Adjust or clear your active Data Explorer filters to recalculate column
            statistics.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="btn-base btn-primary btn-sm mt-4"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Numeric Column Statistics */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Hash className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Numeric Columns
              </h2>
            </div>

            {numericStats.length === 0 ? (
              <div className="surface-card p-6 text-sm text-[var(--text-secondary)]">
                No numeric columns detected. If a column contains numbers stored as
                text, override its type in Dataset Overview or apply cleaning first.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {numericStats.map((stat) => (
                  <article key={stat.columnId} className="surface-card p-5">
                    <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                        {stat.displayName}
                      </h3>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                        {stat.validCount.toLocaleString()} valid ·{' '}
                        {stat.missingCount.toLocaleString()} missing
                      </span>
                    </div>

                    {stat.validCount === 0 ? (
                      <p className="mt-4 text-sm text-[var(--text-secondary)]">
                        Unavailable: this column has no valid numeric values in the
                        current view.
                      </p>
                    ) : (
                      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-sm">
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">Sum</dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.sum)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">
                            Average (Mean)
                          </dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.mean)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">Median</dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.median)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">Minimum</dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.min)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">Maximum</dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.max)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--text-secondary)]">
                            Std. Deviation
                          </dt>
                          <dd className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                            {formatStatNumber(stat.stdDev)}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Categorical / Text Column Statistics */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Categorical & Text Columns
              </h2>
            </div>

            {categoricalStats.length === 0 ? (
              <div className="surface-card p-6 text-sm text-[var(--text-secondary)]">
                No text or categorical columns detected in this dataset.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoricalStats.map((cat) => (
                  <article key={cat.columnId} className="surface-card p-5">
                    <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                        {cat.displayName}
                      </h3>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                        {cat.uniqueCount.toLocaleString()} unique ·{' '}
                        {cat.missingCount.toLocaleString()} missing
                      </span>
                    </div>

                    {cat.topValues.length === 0 ? (
                      <p className="mt-4 text-sm text-[var(--text-secondary)]">
                        No non-empty values found in this column.
                      </p>
                    ) : (
                      <div className="mt-4 flex flex-col gap-2.5">
                        {cat.topValues.slice(0, 5).map((item) => (
                          <div key={item.value} className="text-xs">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                title={item.value}
                                className="font-medium text-[var(--text-primary)] truncate"
                              >
                                {item.value}
                              </span>
                              <span className="font-mono-tabular text-[var(--text-secondary)] shrink-0">
                                {item.count.toLocaleString()} (
                                {item.percentage.toFixed(1)}%)
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                              <div
                                className="h-full bg-[#4F46E5] rounded-full"
                                style={{ width: `${Math.min(100, item.percentage)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Date Column Statistics */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#16A34A]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Date & Time Columns
              </h2>
            </div>

            {dateStats.length === 0 ? (
              <div className="surface-card p-6 text-sm text-[var(--text-secondary)]">
                No date columns detected in this dataset.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dateStats.map((dStat) => (
                  <article key={dStat.columnId} className="surface-card p-5">
                    <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                        {dStat.displayName}
                      </h3>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                        {dStat.validCount.toLocaleString()} valid · grouped by{' '}
                        {dStat.granularity}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Earliest Date
                        </p>
                        <p className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                          {dStat.earliest}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Latest Date
                        </p>
                        <p className="font-mono-tabular font-semibold text-[var(--text-primary)] mt-0.5">
                          {dStat.latest}
                        </p>
                      </div>
                    </div>

                    {dStat.distribution.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--border-color)]">
                        <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                          Time Distribution ({dStat.distribution.length} periods)
                        </p>
                        <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                          {dStat.distribution.map((bucket) => {
                            const maxBucket = Math.max(
                              ...dStat.distribution.map((b) => b.count),
                              1
                            );
                            const widthPct = (bucket.count / maxBucket) * 100;
                            return (
                              <div
                                key={bucket.period}
                                className="flex items-center gap-3 text-xs"
                              >
                                <span className="font-mono-tabular text-[var(--text-secondary)] w-24 shrink-0">
                                  {bucket.period}
                                </span>
                                <div className="flex-1 h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                                  <div
                                    className="h-full bg-[#0284C7] rounded-full"
                                    style={{ width: `${widthPct}%` }}
                                  />
                                </div>
                                <span className="font-mono-tabular text-[var(--text-primary)] w-10 text-right shrink-0">
                                  {bucket.count}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
