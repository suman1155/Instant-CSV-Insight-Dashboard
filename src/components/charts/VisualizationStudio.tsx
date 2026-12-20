import { Plus } from 'lucide-react';
import type { CsvRow } from '../../types/dataset';
import { useDashboardStore } from '../../store/useDashboardStore';
import { ChartCard } from './ChartCard';

interface VisualizationStudioProps {
  filteredRows: CsvRow[];
  activeFilterCount: number;
  onClearFilters: () => void;
}

export function VisualizationStudio({
  filteredRows,
  activeFilterCount,
  onClearFilters,
}: VisualizationStudioProps) {
  const { columns, workingRows, chartConfigs, addCustomChart } = useDashboardStore();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Interactive Visualization Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
            Automatically recommended charts using {filteredRows.length.toLocaleString()} of{' '}
            {workingRows.length.toLocaleString()} rows. Configure axes, chart types, or
            download PNG images.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="btn-base btn-secondary btn-sm"
            >
              Clear Filters
            </button>
          )}
          <button
            type="button"
            onClick={addCustomChart}
            className="btn-base btn-primary btn-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Chart</span>
          </button>
        </div>
      </div>

      {chartConfigs.length === 0 ? (
        <div className="surface-card p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            No charts configured yet
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Add a custom chart to visualize columns from your dataset.
          </p>
          <button
            type="button"
            onClick={addCustomChart}
            className="btn-base btn-primary btn-sm mt-4"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create Chart</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {chartConfigs.map((cfg) => (
            <ChartCard
              key={cfg.id}
              config={cfg}
              rows={filteredRows}
              columns={columns}
              canRemove={chartConfigs.length > 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
