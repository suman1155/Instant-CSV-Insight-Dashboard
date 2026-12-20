import { create } from 'zustand';
import type {
  ChartConfig,
  CleaningIssue,
  CleaningSnapshot,
  ColumnFilter,
  ColumnMeta,
  ColumnType,
  CsvRow,
  DashboardSection,
  MalformedRowRecord,
  ParsedDatasetResult,
} from '../types/dataset';
import { buildColumnsMetadata } from '../features/csv/typeDetector';
import { scanDatasetIssues } from '../features/cleaning/scanner';
import { applyCleaningOperation } from '../features/cleaning/operations';
import { recommendCharts } from '../features/charts/recommender';

interface DashboardState {
  // Dataset session
  hasDataset: boolean;
  fileName: string;
  fileSize: number;
  encoding: string;
  delimiter: string;
  uploadedAt: string | null;
  parseWarnings: string[];
  malformedRows: MalformedRowRecord[];

  // Dual dataset preservation (Original vs Working)
  originalRows: CsvRow[];
  originalColumns: ColumnMeta[];
  workingRows: CsvRow[];
  columns: ColumnMeta[];

  // Cleaning workflow
  issues: CleaningIssue[];
  undoStack: CleaningSnapshot[];
  appliedCleaningCount: number;

  // Filtering & Search
  searchQuery: string;
  columnFilters: Record<string, ColumnFilter>;

  // Charts
  chartConfigs: ChartConfig[];

  // UI Navigation & Feedback
  activeSection: DashboardSection;
  isLoading: boolean;
  loadingProgress: number;
  errorMessage: string | null;
  statusNotification: {
    id: number;
    tone: 'success' | 'info' | 'warning' | 'error';
    message: string;
  } | null;

  // Actions
  setLoading: (loading: boolean, progress?: number) => void;
  setError: (msg: string | null) => void;
  notify: (tone: 'success' | 'info' | 'warning' | 'error', message: string) => void;
  clearNotification: () => void;
  setActiveSection: (section: DashboardSection) => void;

  loadParsedDataset: (parsed: ParsedDatasetResult) => void;
  updateColumnType: (columnId: string, newType: ColumnType) => void;
  applyIssue: (issueId: string) => void;
  skipIssue: (issueId: string) => void;
  undoLastCleaning: () => void;
  resetToOriginalDataset: () => void;

  setSearchQuery: (query: string) => void;
  setColumnFilter: (columnId: string, filter: ColumnFilter | null) => void;
  clearAllFilters: () => void;

  updateChartConfig: (chartId: string, patch: Partial<ChartConfig>) => void;
  addCustomChart: () => void;
  removeChart: (chartId: string) => void;
  resetSession: () => void;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  hasDataset: false,
  fileName: '',
  fileSize: 0,
  encoding: 'UTF-8',
  delimiter: ',',
  uploadedAt: null,
  parseWarnings: [],
  malformedRows: [],

  originalRows: [],
  originalColumns: [],
  workingRows: [],
  columns: [],

  issues: [],
  undoStack: [],
  appliedCleaningCount: 0,

  searchQuery: '',
  columnFilters: {},

  chartConfigs: [],

  activeSection: 'overview',
  isLoading: false,
  loadingProgress: 0,
  errorMessage: null,
  statusNotification: null,

  setLoading: (loading, progress = 0) =>
    set({ isLoading: loading, loadingProgress: progress }),

  setError: (msg) =>
    set({
      errorMessage: msg,
      isLoading: false,
      loadingProgress: 0,
    }),

  notify: (tone, message) =>
    set({
      statusNotification: { id: Date.now(), tone, message },
    }),

  clearNotification: () => set({ statusNotification: null }),

  setActiveSection: (section) => set({ activeSection: section }),

  loadParsedDataset: (parsed) => {
    const originalRows = parsed.rows.map((r) => ({ ...r }));
    const workingRows = parsed.rows.map((r) => ({ ...r }));
    const issues = scanDatasetIssues(workingRows, parsed.columns, parsed.malformedRows);
    const chartConfigs = recommendCharts(parsed.columns);

    set({
      hasDataset: true,
      fileName: parsed.fileName,
      fileSize: parsed.fileSize,
      encoding: parsed.encoding,
      delimiter: parsed.delimiter,
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      parseWarnings: parsed.warnings,
      malformedRows: parsed.malformedRows,
      originalRows,
      originalColumns: parsed.columns.map((c) => ({ ...c })),
      workingRows,
      columns: parsed.columns.map((c) => ({ ...c })),
      issues,
      undoStack: [],
      appliedCleaningCount: 0,
      searchQuery: '',
      columnFilters: {},
      chartConfigs,
      activeSection: 'overview',
      isLoading: false,
      loadingProgress: 100,
      errorMessage: null,
      statusNotification: {
        id: Date.now(),
        tone: parsed.warnings.length > 0 ? 'warning' : 'success',
        message: `Loaded ${parsed.rows.length.toLocaleString()} rows across ${parsed.columns.length} columns from ${parsed.fileName}.`,
      },
    });
  },

  updateColumnType: (columnId, newType) => {
    const state = get();
    const updatedColumns = state.columns.map((col) =>
      col.columnId === columnId ? { ...col, userSelectedType: newType } : col
    );
    const prevStatuses = new Map(state.issues.map((i) => [i.issueId, i.status]));
    const updatedIssues = scanDatasetIssues(
      state.workingRows,
      updatedColumns,
      state.malformedRows,
      prevStatuses
    );
    const recommended = recommendCharts(updatedColumns);
    const customCharts = state.chartConfigs.filter((c) => !c.recommended);
    const updatedCharts = [...recommended, ...customCharts];
    set({
      columns: updatedColumns,
      issues: updatedIssues,
      chartConfigs: updatedCharts,
      statusNotification: {
        id: Date.now(),
        tone: 'info',
        message: `Updated "${columnId}" column type to ${newType}.`,
      },
    });
  },

  applyIssue: (issueId) => {
    const state = get();
    const target = state.issues.find((i) => i.issueId === issueId);
    if (!target || !target.canAutoApply || target.status === 'applied') return;

    const snapshot: CleaningSnapshot = {
      rows: state.workingRows.map((r) => ({ ...r })),
      issues: state.issues.map((i) => ({ ...i })),
      appliedActionLabel: target.title,
    };

    const nextRows = applyCleaningOperation(state.workingRows, state.columns, target);
    const headers = state.columns.map((c) => c.columnId);
    const nextColumns = buildColumnsMetadata(headers, nextRows, state.columns);

    const statusMap = new Map<string, CleaningIssue['status']>();
    for (const iss of state.issues) {
      statusMap.set(iss.issueId, iss.issueId === issueId ? 'applied' : iss.status);
    }

    const rescanned = scanDatasetIssues(
      nextRows,
      nextColumns,
      state.malformedRows,
      statusMap
    );

    // Keep all previously applied issues visible with 'applied' status so multi-step history stays intact
    const previouslyApplied = state.issues
      .filter((i) => i.status === 'applied' || i.issueId === issueId)
      .map((i) => ({ ...i, status: 'applied' as const }));
    const appliedIds = new Set(previouslyApplied.map((i) => i.issueId));

    const remainingRescanned = rescanned.filter((i) => !appliedIds.has(i.issueId));
    const nextIssues = [...previouslyApplied, ...remainingRescanned];

    set({
      workingRows: nextRows,
      columns: nextColumns,
      issues: nextIssues,
      undoStack: [...state.undoStack, snapshot],
      appliedCleaningCount: state.appliedCleaningCount + 1,
      statusNotification: {
        id: Date.now(),
        tone: 'success',
        message: `Applied "${target.title}" (${target.affectedRowCount.toLocaleString()} row(s) updated).`,
      },
    });
  },

  skipIssue: (issueId) => {
    const state = get();
    const nextIssues = state.issues.map((iss) =>
      iss.issueId === issueId ? { ...iss, status: 'skipped' as const } : iss
    );
    const target = state.issues.find((i) => i.issueId === issueId);
    set({
      issues: nextIssues,
      statusNotification: {
        id: Date.now(),
        tone: 'info',
        message: target ? `Skipped "${target.title}".` : 'Skipped cleaning suggestion.',
      },
    });
  },

  undoLastCleaning: () => {
    const state = get();
    if (state.undoStack.length === 0) return;

    const last = state.undoStack[state.undoStack.length - 1];
    const remaining = state.undoStack.slice(0, -1);
    const headers = state.columns.map((c) => c.columnId);
    const nextColumns = buildColumnsMetadata(headers, last.rows, state.columns);

    set({
      workingRows: last.rows,
      columns: nextColumns,
      issues: last.issues,
      undoStack: remaining,
      appliedCleaningCount: Math.max(0, state.appliedCleaningCount - 1),
      statusNotification: {
        id: Date.now(),
        tone: 'info',
        message: `Undid "${last.appliedActionLabel}".`,
      },
    });
  },

  resetToOriginalDataset: () => {
    const state = get();
    if (!state.hasDataset) return;
    const restoredRows = state.originalRows.map((r) => ({ ...r }));
    const restoredColumns = state.originalColumns.map((c) => ({
      ...c,
      userSelectedType: null,
    }));
    const freshIssues = scanDatasetIssues(
      restoredRows,
      restoredColumns,
      state.malformedRows
    );

    set({
      workingRows: restoredRows,
      columns: restoredColumns,
      issues: freshIssues,
      undoStack: [],
      appliedCleaningCount: 0,
      searchQuery: '',
      columnFilters: {},
      chartConfigs: recommendCharts(restoredColumns),
      statusNotification: {
        id: Date.now(),
        tone: 'info',
        message: 'Restored the original uploaded CSV dataset and cleared active filters.',
      },
    });
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  setColumnFilter: (columnId, filter) =>
    set((state) => {
      const next = { ...state.columnFilters };
      if (!filter) delete next[columnId];
      else next[columnId] = filter;
      return { columnFilters: next };
    }),

  clearAllFilters: () => set({ searchQuery: '', columnFilters: {} }),

  updateChartConfig: (chartId, patch) =>
    set((state) => ({
      chartConfigs: state.chartConfigs.map((cfg) =>
        cfg.id === chartId ? { ...cfg, ...patch } : cfg
      ),
    })),

  addCustomChart: () =>
    set((state) => {
      const cols = state.columns;
      if (cols.length === 0) return state;
      const numericCol = cols.find(
        (c) =>
          (c.userSelectedType ?? c.detectedType) === 'integer' ||
          (c.userSelectedType ?? c.detectedType) === 'decimal'
      );
      const xCol = cols[0];
      const newChart: ChartConfig = {
        id: `chart-${Date.now()}`,
        title: numericCol
          ? `${numericCol.displayName} by ${xCol.displayName}`
          : `Distribution of ${xCol.displayName}`,
        description: 'Custom visualization',
        chartType: 'bar',
        xAxisColumn: xCol.columnId,
        yAxisColumn: numericCol?.columnId ?? '',
        aggregation: numericCol ? 'sum' : 'count',
        recommended: false,
      };
      return { chartConfigs: [...state.chartConfigs, newChart] };
    }),

  removeChart: (chartId) =>
    set((state) => ({
      chartConfigs: state.chartConfigs.filter((c) => c.id !== chartId),
    })),

  resetSession: () =>
    set({
      hasDataset: false,
      fileName: '',
      fileSize: 0,
      uploadedAt: null,
      parseWarnings: [],
      malformedRows: [],
      originalRows: [],
      originalColumns: [],
      workingRows: [],
      columns: [],
      issues: [],
      undoStack: [],
      appliedCleaningCount: 0,
      searchQuery: '',
      columnFilters: {},
      chartConfigs: [],
      activeSection: 'overview',
      isLoading: false,
      loadingProgress: 0,
      errorMessage: null,
      statusNotification: null,
    }),
}));
