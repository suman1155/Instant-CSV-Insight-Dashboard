export type ColumnType = 'text' | 'integer' | 'decimal' | 'date' | 'boolean' | 'mixed';

export type CsvRow = Record<string, string>;

export interface ColumnMeta {
  columnId: string;
  originalName: string;
  displayName: string;
  detectedType: ColumnType;
  userSelectedType: ColumnType | null;
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
}

export type CleaningIssueType =
  | 'empty_rows'
  | 'duplicate_rows'
  | 'whitespace'
  | 'null_tokens'
  | 'numeric_text'
  | 'inconsistent_dates'
  | 'malformed_rows';

export type CleaningStatus = 'suggested' | 'applied' | 'skipped';

export interface CleaningPreviewRow {
  rowNumber: number;
  column?: string;
  before: string;
  after: string;
  note?: string;
}

export interface CleaningIssue {
  issueId: string;
  issueType: CleaningIssueType;
  title: string;
  columnId?: string;
  columnName?: string;
  affectedRowCount: number;
  affectedCellCount: number;
  description: string;
  suggestedAction: string;
  canAutoApply: boolean;
  isDestructive?: boolean;
  status: CleaningStatus;
  previewSamples: CleaningPreviewRow[];
}

export interface NumericStats {
  columnId: string;
  displayName: string;
  validCount: number;
  missingCount: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface CategoricalStats {
  columnId: string;
  displayName: string;
  validCount: number;
  missingCount: number;
  uniqueCount: number;
  topValues: CategoryFrequency[];
}

export interface DateBucket {
  period: string;
  count: number;
}

export interface DateStats {
  columnId: string;
  displayName: string;
  validCount: number;
  missingCount: number;
  earliest: string;
  latest: string;
  granularity: 'day' | 'month' | 'year';
  distribution: DateBucket[];
}

export interface DatasetOverviewMetrics {
  totalRows: number;
  totalColumns: number;
  missingValues: number;
  duplicateRows: number;
  numericColumns: number;
  textColumns: number;
  dateColumns: number;
  booleanColumns: number;
  mixedColumns: number;
  malformedRows: number;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'histogram' | 'scatter';

export type AggregationMode = 'count' | 'sum' | 'average';

export interface ChartConfig {
  id: string;
  title: string;
  description: string;
  chartType: ChartType;
  xAxisColumn: string;
  yAxisColumn: string;
  aggregation: AggregationMode;
  recommended?: boolean;
  reason?: string;
}

export interface ColumnFilter {
  columnId: string;
  type: 'text' | 'category' | 'numeric_range' | 'date_range';
  textQuery?: string;
  selectedCategories?: string[];
  min?: number | null;
  max?: number | null;
  startDate?: string;
  endDate?: string;
}

export interface MalformedRowRecord {
  rowNumber: number;
  expectedColumns: number;
  actualColumns: number;
  rawPreview: string;
}

export interface ParsedDatasetResult {
  fileName: string;
  fileSize: number;
  encoding: string;
  delimiter: string;
  columns: ColumnMeta[];
  rows: CsvRow[];
  malformedRows: MalformedRowRecord[];
  warnings: string[];
}

export interface CleaningSnapshot {
  rows: CsvRow[];
  issues: CleaningIssue[];
  appliedActionLabel: string;
}

export type DashboardSection =
  | 'overview'
  | 'cleaning'
  | 'analytics'
  | 'charts'
  | 'explorer'
  | 'export';
