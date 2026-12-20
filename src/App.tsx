import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useDashboardStore } from './store/useDashboardStore';
import { parseCsvFile, parseCsvText } from './features/csv/parser';
import { SAMPLE_CSV_FILENAME, SAMPLE_CSV_TEXT } from './data/sampleCsv';
import {
  computeCategoricalStats,
  computeDatasetOverview,
  computeDateStats,
  computeNumericStats,
} from './features/analytics/statistics';
import { applyDatasetFilters, countActiveFilters } from './features/filtering/filterEngine';
import { AppHeader } from './components/layout/AppHeader';
import { AppSidebar } from './components/layout/AppSidebar';
import { CsvUpload } from './components/upload/CsvUpload';
import { DatasetOverview } from './components/overview/DatasetOverview';
import { CleaningStudio } from './components/cleaning/CleaningStudio';
import { AnalyticsDashboard } from './components/analytics/AnalyticsDashboard';
import { VisualizationStudio } from './components/charts/VisualizationStudio';
import { DataExplorer } from './components/table/DataExplorer';
import { ExportCenter } from './components/export/ExportCenter';

export default function App() {
  const {
    hasDataset,
    workingRows,
    columns,
    malformedRows,
    searchQuery,
    columnFilters,
    activeSection,
    isLoading,
    loadingProgress,
    errorMessage,
    statusNotification,
    setLoading,
    setError,
    clearNotification,
    loadParsedDataset,
    clearAllFilters,
  } = useDashboardStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [encoding, setEncoding] = useState('UTF-8');
  const [delimiter, setDelimiter] = useState('');
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-dismiss transient notifications after 5 seconds
  useEffect(() => {
    if (!statusNotification) return;
    const timer = setTimeout(() => {
      clearNotification();
    }, 5500);
    return () => clearTimeout(timer);
  }, [statusNotification, clearNotification]);

  const handleLoadSample = () => {
    try {
      setError(null);
      setLoading(true, 45);
      const parsed = parseCsvText(
        SAMPLE_CSV_TEXT,
        SAMPLE_CSV_FILENAME,
        SAMPLE_CSV_TEXT.length,
        'UTF-8'
      );
      loadParsedDataset(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse sample CSV.';
      setError(msg);
      if (hasDataset) {
        useDashboardStore.getState().notify('error', msg);
      }
    }
  };

  // Optional ?autostart=1 support for instant preview
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !hasDataset) {
      handleLoadSample();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileSelected = async (file: File) => {
    try {
      setError(null);
      setLoading(true, 10);
      const parsed = await parseCsvFile(
        file,
        encoding,
        (pct) => {
          setLoading(true, pct);
        },
        delimiter
      );
      loadParsedDataset(parsed);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to parse this CSV file. Check its formatting and try again.';
      setError(hasDataset ? null : msg);
      if (hasDataset) {
        useDashboardStore.getState().notify('error', msg);
      }
    }
  };

  const overviewMetrics = useMemo(
    () => computeDatasetOverview(workingRows, columns, malformedRows.length),
    [workingRows, columns, malformedRows.length]
  );

  const filteredRows = useMemo(
    () => applyDatasetFilters(workingRows, columns, searchQuery, columnFilters),
    [workingRows, columns, searchQuery, columnFilters]
  );

  const activeFilterCount = useMemo(
    () => countActiveFilters(searchQuery, columnFilters),
    [searchQuery, columnFilters]
  );

  const numericStats = useMemo(
    () => computeNumericStats(filteredRows, columns),
    [filteredRows, columns]
  );

  const categoricalStats = useMemo(
    () => computeCategoricalStats(filteredRows, columns),
    [filteredRows, columns]
  );

  const dateStats = useMemo(
    () => computeDateStats(filteredRows, columns),
    [filteredRows, columns]
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--page-bg)] text-[var(--text-primary)]">
      <AppHeader
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        onTriggerNewUpload={() => headerFileInputRef.current?.click()}
        onLoadSample={handleLoadSample}
      />

      {/* Hidden global file input for Upload CSV action in Header */}
      <input
        ref={headerFileInputRef}
        type="file"
        accept=".csv,text/csv"
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
      />

      {/* Status Notification Banner */}
      {statusNotification && (
        <div className="page-container pt-4">
          <div
            role="status"
            aria-live="polite"
            className={`surface-card px-4 py-3 flex items-center justify-between gap-3 text-sm ${
              statusNotification.tone === 'success'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : statusNotification.tone === 'warning'
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                : statusNotification.tone === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#F0F9FF] border-[#BAE6FD] text-[#075985]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {statusNotification.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : statusNotification.tone === 'error' ||
                statusNotification.tone === 'warning' ? (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{statusNotification.message}</span>
            </div>
            <button
              type="button"
              onClick={clearNotification}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {!hasDataset ? (
          <CsvUpload
            isLoading={isLoading}
            loadingProgress={loadingProgress}
            errorMessage={errorMessage}
            encoding={encoding}
            onEncodingChange={setEncoding}
            delimiter={delimiter}
            onDelimiterChange={setDelimiter}
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
          />
        ) : (
          <div className="page-container py-6 sm:py-8 flex items-start gap-6">
            <AppSidebar filteredCount={filteredRows.length} />

            <div className="flex-1 min-w-0">
              {activeSection === 'overview' && (
                <DatasetOverview
                  metrics={overviewMetrics}
                  previewRows={workingRows}
                  filteredRowCount={filteredRows.length}
                  activeFilterCount={activeFilterCount}
                  onClearFilters={clearAllFilters}
                />
              )}

              {activeSection === 'cleaning' && <CleaningStudio />}

              {activeSection === 'analytics' && (
                <AnalyticsDashboard
                  numericStats={numericStats}
                  categoricalStats={categoricalStats}
                  dateStats={dateStats}
                  filteredRowCount={filteredRows.length}
                  totalRowCount={workingRows.length}
                  activeFilterCount={activeFilterCount}
                  onClearFilters={clearAllFilters}
                />
              )}

              {activeSection === 'charts' && (
                <VisualizationStudio
                  filteredRows={filteredRows}
                  activeFilterCount={activeFilterCount}
                  onClearFilters={clearAllFilters}
                />
              )}

              {activeSection === 'explorer' && (
                <DataExplorer
                  filteredRows={filteredRows}
                  activeFilterCount={activeFilterCount}
                />
              )}

              {activeSection === 'export' && (
                <ExportCenter
                  filteredRows={filteredRows}
                  activeFilterCount={activeFilterCount}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
