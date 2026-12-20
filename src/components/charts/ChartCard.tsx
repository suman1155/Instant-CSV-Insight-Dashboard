import { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Download, SlidersHorizontal, Trash2 } from 'lucide-react';
import type {
  AggregationMode,
  ChartConfig,
  ChartType,
  ColumnMeta,
  CsvRow,
} from '../../types/dataset';
import {
  buildChartData,
  type CategoricalChartDatum,
  type ScatterChartDatum,
} from '../../features/charts/recommender';
import { exportChartContainerToPng } from '../../features/export/exporters';
import { useDashboardStore } from '../../store/useDashboardStore';

interface ChartCardProps {
  config: ChartConfig;
  rows: CsvRow[];
  columns: ColumnMeta[];
  canRemove: boolean;
}

const CHART_COLORS = [
  '#4F46E5',
  '#0284C7',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#0D9488',
  '#DC2626',
  '#64748B',
];

const CHART_TYPE_OPTIONS: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'doughnut', label: 'Doughnut Chart' },
  { value: 'histogram', label: 'Histogram' },
  { value: 'scatter', label: 'Scatter Plot' },
];

function buildChartCopy(
  chartType: ChartType,
  xName: string,
  yName: string,
  aggregation: AggregationMode
): { title: string; description: string } {
  if (chartType === 'histogram') {
    return {
      title: `${xName} distribution`,
      description: `Frequency distribution across value ranges of ${xName}.`,
    };
  }
  if (chartType === 'scatter') {
    return {
      title: yName ? `${yName} vs. ${xName}` : `Scatter plot of ${xName}`,
      description: yName
        ? `Explores the relationship between ${xName} and ${yName}.`
        : `Select a numeric Y-axis column to compare against ${xName}.`,
    };
  }
  const aggWord =
    aggregation === 'count' || !yName
      ? 'Row count'
      : aggregation === 'average'
      ? `Average ${yName}`
      : yName;
  if (chartType === 'line') {
    return {
      title: `${aggWord} across ${xName}`,
      description: `Tracks ${aggWord.toLowerCase()} over ${xName}.`,
    };
  }
  if (chartType === 'pie' || chartType === 'doughnut') {
    return {
      title: `Share of ${aggWord} by ${xName}`,
      description: `Part-to-whole breakdown across ${xName} groups.`,
    };
  }
  return {
    title: `${aggWord} by ${xName}`,
    description: `Compares ${aggWord.toLowerCase()} across ${xName}.`,
  };
}

export function ChartCard({ config, rows, columns, canRemove }: ChartCardProps) {
  const { updateChartConfig, removeChart, notify } = useDashboardStore();
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const built = useMemo(
    () => buildChartData(rows, columns, config),
    [rows, columns, config]
  );

  const handleDownloadPng = async () => {
    if (!chartContainerRef.current) return;
    try {
      setExporting(true);
      const slug = config.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await exportChartContainerToPng(
        chartContainerRef.current,
        `${slug || 'chart'}.png`,
        config.title
      );
      notify('success', `Exported "${config.title}" as PNG.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to export chart PNG.'
      );
    } finally {
      setExporting(false);
    }
  };

  const applyConfigUpdate = (patch: Partial<ChartConfig>) => {
    const nextType = patch.chartType ?? config.chartType;
    const nextX = patch.xAxisColumn ?? config.xAxisColumn;
    let nextY = patch.yAxisColumn !== undefined ? patch.yAxisColumn : config.yAxisColumn;
    const nextAgg = patch.aggregation ?? config.aggregation;

    // When switching to scatter with no Y column selected, pick a numeric column if available
    if (nextType === 'scatter' && !nextY) {
      const numericCol =
        columns.find(
          (c) =>
            c.columnId !== nextX &&
            ((c.userSelectedType ?? c.detectedType) === 'integer' ||
              (c.userSelectedType ?? c.detectedType) === 'decimal')
        ) ??
        columns.find(
          (c) =>
            (c.userSelectedType ?? c.detectedType) === 'integer' ||
            (c.userSelectedType ?? c.detectedType) === 'decimal'
        );
      if (numericCol) nextY = numericCol.columnId;
    }

    const xName = columns.find((c) => c.columnId === nextX)?.displayName ?? nextX;
    const yName = columns.find((c) => c.columnId === nextY)?.displayName ?? '';
    const copy = buildChartCopy(nextType, xName, yName, nextAgg);

    updateChartConfig(config.id, {
      ...patch,
      yAxisColumn: nextY,
      title: copy.title,
      description: copy.description,
      recommended: false,
      reason: undefined,
    });
  };

  const showYAxisSelector =
    config.chartType !== 'histogram' &&
    (config.chartType === 'scatter' || config.aggregation !== 'count');

  return (
    <figure className="surface-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] mb-1">
            <span>{CHART_TYPE_OPTIONS.find((t) => t.value === config.chartType)?.label}</span>
            {config.recommended && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#4F46E5] font-medium">Recommended</span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
            {config.title}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {config.reason ?? config.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-expanded={controlsOpen}
            aria-label={`Configure ${config.title}`}
            onClick={() => setControlsOpen((v) => !v)}
            className="btn-base btn-secondary btn-sm px-2.5"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Configure</span>
          </button>

          <button
            type="button"
            disabled={exporting || built.kind === 'empty'}
            onClick={handleDownloadPng}
            aria-label={`Download ${config.title} as PNG`}
            className="btn-base btn-secondary btn-sm px-2.5"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">PNG</span>
          </button>

          {canRemove && (
            <button
              type="button"
              onClick={() => removeChart(config.id)}
              aria-label={`Remove ${config.title}`}
              className="btn-base btn-ghost btn-sm px-2"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Chart Configuration Controls */}
      {controlsOpen && (
        <div className="p-3.5 rounded-lg bg-[var(--surface-muted)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label
              htmlFor={`${config.id}-type`}
              className="block font-medium text-[var(--text-secondary)] mb-1"
            >
              Chart Type
            </label>
            <select
              id={`${config.id}-type`}
              value={config.chartType}
              onChange={(e) => {
                applyConfigUpdate({ chartType: e.target.value as ChartType });
              }}
              className="w-full bg-white border border-[var(--border-color)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)]"
            >
              {CHART_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${config.id}-x`}
              className="block font-medium text-[var(--text-secondary)] mb-1"
            >
              {config.chartType === 'histogram' ? 'Value Column' : 'X-Axis / Category'}
            </label>
            <select
              id={`${config.id}-x`}
              value={config.xAxisColumn}
              onChange={(e) => applyConfigUpdate({ xAxisColumn: e.target.value })}
              className="w-full bg-white border border-[var(--border-color)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)]"
            >
              {columns.map((col) => (
                <option key={col.columnId} value={col.columnId}>
                  {col.displayName}
                </option>
              ))}
            </select>
          </div>

          {config.chartType !== 'histogram' && config.chartType !== 'scatter' && (
            <div>
              <label
                htmlFor={`${config.id}-agg`}
                className="block font-medium text-[var(--text-secondary)] mb-1"
              >
                Aggregation
              </label>
              <select
                id={`${config.id}-agg`}
                value={config.aggregation}
                onChange={(e) =>
                  applyConfigUpdate({
                    aggregation: e.target.value as AggregationMode,
                  })
                }
                className="w-full bg-white border border-[var(--border-color)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)]"
              >
                <option value="sum">Sum</option>
                <option value="average">Average</option>
                <option value="count">Row Count</option>
              </select>
            </div>
          )}

          {showYAxisSelector && (
            <div>
              <label
                htmlFor={`${config.id}-y`}
                className="block font-medium text-[var(--text-secondary)] mb-1"
              >
                Y-Axis Column
              </label>
              <select
                id={`${config.id}-y`}
                value={config.yAxisColumn}
                onChange={(e) => applyConfigUpdate({ yAxisColumn: e.target.value })}
                className="w-full bg-white border border-[var(--border-color)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)]"
              >
                <option value="">(Row Count)</option>
                {columns.map((col) => (
                  <option key={col.columnId} value={col.columnId}>
                    {col.displayName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Chart Viewport */}
      <div
        ref={chartContainerRef}
        className="w-full min-h-[19rem] h-[20rem] flex items-center justify-center"
        aria-label={config.title}
      >
        {built.kind === 'empty' ? (
          <div className="text-center px-4 py-8 text-sm text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">
              Chart unavailable for this column combination
            </p>
            <p className="mt-1">{built.emptyReason}</p>
          </div>
        ) : built.kind === 'scatter' ? (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 16, bottom: 20, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="x"
                name={built.xLabel}
                tick={{ fontSize: 11, fill: '#64748B' }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={built.yLabel}
                tick={{ fontSize: 11, fill: '#64748B' }}
                width={54}
              />
              <ZAxis range={[45, 45]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem', paddingTop: '0.5rem' }} />
              <Scatter
                name={`${built.yLabel} vs ${built.xLabel}`}
                data={built.data as ScatterChartDatum[]}
                fill="#4F46E5"
                isAnimationActive={false}
              />
            </ScatterChart>
          </ResponsiveContainer>
        ) : config.chartType === 'line' ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={built.data as CategoricalChartDatum[]}
              margin={{ top: 12, right: 16, bottom: 24, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                angle={-20}
                textAnchor="end"
                height={48}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={54} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              <Line
                type="monotone"
                dataKey="value"
                name={built.yLabel}
                stroke="#4F46E5"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#4F46E5' }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : config.chartType === 'pie' || config.chartType === 'doughnut' ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={built.data as CategoricalChartDatum[]}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="46%"
                innerRadius={config.chartType === 'doughnut' ? '48%' : 0}
                outerRadius="76%"
                paddingAngle={2}
                isAnimationActive={false}
              >
                {(built.data as CategoricalChartDatum[]).map((entry, idx) => (
                  <Cell
                    key={entry.label}
                    fill={CHART_COLORS[idx % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ fontSize: '0.75rem', paddingTop: '0.25rem' }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          /* Bar Chart & Histogram */
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={built.data as CategoricalChartDatum[]}
              margin={{ top: 12, right: 16, bottom: 24, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                angle={-20}
                textAnchor="end"
                height={52}
                interval={0}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={54} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              <Bar
                dataKey="value"
                name={built.yLabel}
                fill={config.chartType === 'histogram' ? '#0284C7' : '#4F46E5'}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <figcaption className="text-xs text-[var(--text-secondary)] border-t border-[var(--border-color)] pt-2.5 flex items-center justify-between gap-2 tabular-nums">
        <span>
          X: {built.xLabel || '—'} · Y: {built.yLabel || 'Count'}
        </span>
        <span>
          {built.kind === 'empty'
            ? '0 points'
            : `${built.data.length.toLocaleString()} plotted ${
                built.kind === 'scatter' ? 'points' : 'groups'
              }`}
        </span>
      </figcaption>
    </figure>
  );
}
