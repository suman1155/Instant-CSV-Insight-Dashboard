import { Download, Image as ImageIcon, RotateCcw, Trash2 } from 'lucide-react';
import type { CsvRow } from '../../types/dataset';
import { triggerCsvDownload } from '../../features/export/exporters';
import { useDashboardStore } from '../../store/useDashboardStore';

interface ExportCenterProps {
  filteredRows: CsvRow[];
  activeFilterCount: number;
}

export function ExportCenter({
  filteredRows,
  activeFilterCount,
}: ExportCenterProps) {
  const {
    fileName,
    columns,
    workingRows,
    appliedCleaningCount,
    chartConfigs,
    resetToOriginalDataset,
    resetSession,
    setActiveSection,
    notify,
  } = useDashboardStore();

  const handleDownloadCleaned = () => {
    const outName = triggerCsvDownload(workingRows, columns, fileName, 'cleaned');
    notify(
      'success',
      `Downloaded ${outName} (${workingRows.length.toLocaleString()} rows).`
    );
  };

  const handleDownloadFiltered = () => {
    const outName = triggerCsvDownload(filteredRows, columns, fileName, 'filtered');
    notify(
      'success',
      `Downloaded ${outName} (${filteredRows.length.toLocaleString()} filtered rows).`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Export Center
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Download cleaned or filtered CSV exports, export interactive charts, or reset
          your workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Download Cleaned CSV */}
        <article className="surface-card p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Download Cleaned CSV
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Exports all{' '}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {workingRows.length.toLocaleString()}
              </span>{' '}
              working rows with{' '}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {appliedCleaningCount}
              </span>{' '}
              cleaning transformation{appliedCleaningCount === 1 ? '' : 's'} applied and
              headers preserved.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={handleDownloadCleaned}
              className="btn-base btn-primary w-full sm:w-auto"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Cleaned CSV</span>
            </button>
          </div>
        </article>

        {/* Download Filtered CSV */}
        <article className="surface-card p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Download Filtered CSV
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Exports the{' '}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {filteredRows.length.toLocaleString()}
              </span>{' '}
              matching rows from the Data Explorer
              {activeFilterCount > 0
                ? ` (${activeFilterCount} active filter${activeFilterCount > 1 ? 's' : ''}).`
                : ' (no filters currently active).'}
            </p>
          </div>
          <div>
            <button
              type="button"
              disabled={filteredRows.length === 0}
              onClick={handleDownloadFiltered}
              className="btn-base btn-secondary w-full sm:w-auto"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Filtered CSV</span>
            </button>
          </div>
        </article>

        {/* Chart PNG Export Guide */}
        <article className="surface-card p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Export Charts as PNG
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              You currently have{' '}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {chartConfigs.length}
              </span>{' '}
              configured chart{chartConfigs.length === 1 ? '' : 's'}. Open the
              Visualization Studio and click the PNG button on any chart card to save a
              high-resolution image.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setActiveSection('charts')}
              className="btn-base btn-secondary w-full sm:w-auto"
            >
              <ImageIcon className="w-4 h-4" aria-hidden="true" />
              <span>Open Visualization Studio</span>
            </button>
          </div>
        </article>

        {/* Reset Analysis */}
        <article className="surface-card p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Restore or Reset Analysis
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Restore your original uploaded CSV data without losing your session, or
              clear all data to upload a new file.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={appliedCleaningCount === 0 && activeFilterCount === 0}
              onClick={resetToOriginalDataset}
              className="btn-base btn-secondary"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restore Original Data</span>
            </button>
            <button
              type="button"
              onClick={resetSession}
              className="btn-base btn-danger"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Reset Analysis</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
