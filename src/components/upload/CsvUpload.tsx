import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { DEFAULT_MAX_FILE_SIZE_BYTES } from '../../features/csv/parser';

interface CsvUploadProps {
  isLoading: boolean;
  loadingProgress: number;
  errorMessage: string | null;
  encoding: string;
  onEncodingChange: (enc: string) => void;
  delimiter: string;
  onDelimiterChange: (delim: string) => void;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
}

export function CsvUpload({
  isLoading,
  loadingProgress,
  errorMessage,
  encoding,
  onEncodingChange,
  delimiter,
  onDelimiterChange,
  onFileSelected,
  onLoadSample,
}: CsvUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const maxMb = Math.round(DEFAULT_MAX_FILE_SIZE_BYTES / (1024 * 1024));

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  return (
    <section className="py-8 sm:py-12">
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Product Introduction */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Instant CSV Insight Dashboard
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[var(--text-secondary)] max-w-[54ch]">
              Upload any CSV file to detect data-quality issues, clean messy records
              with a live preview, calculate summary statistics, and build interactive
              charts directly in your browser.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 text-sm text-[var(--text-secondary)]">
              <div className="flex items-start gap-3">
                <Sparkles
                  className="w-5 h-5 text-[#4F46E5] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Transparent, reversible cleaning
                  </p>
                  <p>
                    Inspect blank rows, duplicates, whitespace, currency strings, and
                    mixed dates before applying changes. Your original data stays intact.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Automatic metrics and chart recommendations
                  </p>
                  <p>
                    Instant statistical summaries, bar, line, pie, doughnut, histogram,
                    and scatter charts updated dynamically by filters.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    100% browser-side privacy
                  </p>
                  <p>
                    CSV parsing, cleaning, and exports run locally in memory. Uploaded
                    files are never sent to external servers.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive CSV Dropzone */}
          <div className="lg:col-span-7 flex flex-col">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`surface-card flex-1 p-6 sm:p-10 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging
                  ? 'border-[#4F46E5] bg-[#EEF2FF]/60'
                  : 'border-[var(--border-color)] bg-white'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-5">
                <UploadCloud className="w-7 h-7" aria-hidden="true" />
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                Upload your CSV file
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-[44ch]">
                Drag and drop a spreadsheet export here, or browse your device to start
                exploring immediately.
              </p>

              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                tabIndex={-1}
                aria-hidden="true"
                onChange={handleInputChange}
                className="sr-only"
              />

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => inputRef.current?.click()}
                  className="btn-base btn-primary"
                >
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>{isLoading ? 'Processing CSV...' : 'Browse Files'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={onLoadSample}
                  className="btn-base btn-secondary"
                >
                  <span>Load Sample Dataset</span>
                </button>
              </div>

              {/* Encoding & Delimiter Selectors */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-2">
                  <label htmlFor="csv-encoding-select" className="font-medium">
                    Encoding:
                  </label>
                  <select
                    id="csv-encoding-select"
                    value={encoding}
                    onChange={(e) => onEncodingChange(e.target.value)}
                    className="bg-[var(--surface-muted)] border border-[var(--border-color)] rounded-md px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <option value="UTF-8">UTF-8 (Default)</option>
                    <option value="ISO-8859-1">ISO-8859-1 (Latin-1)</option>
                    <option value="Windows-1252">Windows-1252</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="csv-delimiter-select" className="font-medium">
                    Delimiter:
                  </label>
                  <select
                    id="csv-delimiter-select"
                    value={delimiter}
                    onChange={(e) => onDelimiterChange(e.target.value)}
                    className="bg-[var(--surface-muted)] border border-[var(--border-color)] rounded-md px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <option value="">Auto-detect</option>
                    <option value=",">Comma (,)</option>
                    <option value=";">Semicolon (;)</option>
                    <option value={'\t'}>Tab (\t)</option>
                    <option value="|">Pipe (|)</option>
                  </select>
                </div>
              </div>

              {/* Progress indicator */}
              {isLoading && (
                <div className="mt-6 w-full max-w-[24rem]" role="status" aria-live="polite">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1.5 tabular-nums">
                    <span>Parsing CSV and scanning columns</span>
                    <span>{loadingProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full bg-[#4F46E5] transition-all duration-200"
                      style={{ width: `${loadingProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Validation / Parsing Error State */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mt-6 w-full max-w-[30rem] p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-left flex items-start gap-3"
                >
                  <AlertCircle
                    className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-[#991B1B]">Unable to load CSV</p>
                    <p className="text-[#B91C1C] mt-0.5">{errorMessage}</p>
                  </div>
                </div>
              )}

              <div className="mt-8 pt-5 border-t border-[var(--border-color)] w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span>Supported format: .csv</span>
                <span aria-hidden="true">·</span>
                <span>Maximum file size: {maxMb} MB</span>
                <span aria-hidden="true">·</span>
                <span>Auto-detects comma, semicolon, tab, or pipe</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
