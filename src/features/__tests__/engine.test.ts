import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeHeaders,
  parseCsvText,
  validateCsvFile,
} from '../csv/parser';
import {
  detectColumnType,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';
import { scanDatasetIssues } from '../cleaning/scanner';
import { applyCleaningOperation } from '../cleaning/operations';
import {
  computeCategoricalStats,
  computeDatasetOverview,
  computeDateStats,
  computeNumericStats,
} from '../analytics/statistics';
import { buildChartData, recommendCharts } from '../charts/recommender';
import { applyDatasetFilters } from '../filtering/filterEngine';
import { buildCsvExportString, deriveExportFilename } from '../export/exporters';
import { SAMPLE_CSV_FILENAME, SAMPLE_CSV_TEXT } from '../../data/sampleCsv';
import { useDashboardStore } from '../../store/useDashboardStore';

test('normalizeHeaders deduplicates blank and repeated column names', () => {
  const { headers, hadBlankOrDuplicateHeaders } = normalizeHeaders([
    'Name',
    '',
    'Name',
    'Score',
    'Name',
  ]);
  assert.equal(hadBlankOrDuplicateHeaders, true);
  assert.deepEqual(headers, ['Name', 'Column 2', 'Name (2)', 'Score', 'Name (3)']);
});

test('validateCsvFile rejects non-CSV extensions even with Excel MIME type', () => {
  const fakeXls = { name: 'report.xlsx', type: 'application/vnd.ms-excel', size: 1024 } as File;
  const err = validateCsvFile(fakeXls);
  assert.equal(err?.code, 'INVALID_TYPE');

  const emptyCsv = { name: 'empty.csv', type: 'text/csv', size: 0 } as File;
  assert.equal(validateCsvFile(emptyCsv)?.code, 'EMPTY_FILE');

  const tooBig = { name: 'huge.csv', type: 'text/csv', size: 30 * 1024 * 1024 } as File;
  assert.equal(validateCsvFile(tooBig)?.code, 'FILE_TOO_LARGE');

  const validCsv = { name: 'valid.csv', type: 'text/csv', size: 500 } as File;
  assert.equal(validateCsvFile(validCsv), null);
});

test('parseCsvText handles BOM, semicolon delimiters, quoted newlines, and 1-column CSVs', () => {
  const bomSemicolon = '\uFEFFName;Amount;Notes\n"Alice";"($1,200.50)";"Line 1\nLine 2"\n"Bob";"$300.00";"Ok"';
  const parsed = parseCsvText(bomSemicolon, 'eu.csv', bomSemicolon.length);
  assert.equal(parsed.delimiter, ';');
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0]['Notes'], 'Line 1\nLine 2');
  assert.equal(parseNumericValue(parsed.rows[0]['Amount']).value, -1200.5);

  const singleCol = 'Country\nCanada\nBrazil\nJapan';
  const parsedSingle = parseCsvText(singleCol, 'countries.csv', singleCol.length);
  assert.equal(parsedSingle.columns.length, 1);
  assert.equal(parsedSingle.warnings.length, 0);
});

test('parseNumericValue handles currency, accounting negatives, and commas while rejecting text', () => {
  assert.deepEqual(parseNumericValue('$1,250.50'), {
    valid: true,
    value: 1250.5,
    wasFormattedText: true,
  });
  assert.deepEqual(parseNumericValue('($1,200.00)'), {
    valid: true,
    value: -1200,
    wasFormattedText: true,
  });
  assert.deepEqual(parseNumericValue(' 42 '), {
    valid: true,
    value: 42,
    wasFormattedText: true,
  });
  assert.deepEqual(parseNumericValue('ORD-1001'), {
    valid: false,
    value: null,
    wasFormattedText: false,
  });
});

test('parseDateValue normalizes ISO, slash, and named month formats', () => {
  assert.equal(parseDateValue('2025-03-14').isoDate, '2025-03-14');
  assert.equal(parseDateValue('03/15/2025', 'MDY').isoDate, '2025-03-15');
  assert.equal(parseDateValue('Jan 22 2025').isoDate, '2025-01-22');
  assert.equal(parseDateValue('2025-02-30').valid, false);
  assert.equal(parseDateValue('2025').valid, false);
});

test('detectColumnType classifies integer, decimal, date, boolean, and text', () => {
  assert.equal(detectColumnType(['1', '2', '30', '4']), 'integer');
  assert.equal(detectColumnType(['$1,250.00', '$199.50', '$320.00']), 'decimal');
  assert.equal(detectColumnType(['2025-01-04', '01/06/2025', 'Jan 22 2025']), 'date');
  assert.equal(detectColumnType(['true', 'false', 'true']), 'boolean');
  assert.equal(detectColumnType(['Hardware', 'Software', 'Analytics']), 'text');
});

test('scanner flags malformed records and invalid date/number review notices without altering data', () => {
  const messy = [
    'ID,Order Date,Amount',
    '1,2025-01-10,100',
    '2,2025-01-11,200',
    '3,2025-01-12,300',
    '4,2025-01-13,400',
    '5,2025-01-14,500',
    '6,2025-01-15,600',
    '7,2025-02-30,TBD,EXTRA_COL',
  ].join('\n');
  const parsed = parseCsvText(messy, 'messy.csv', messy.length);
  assert.equal(parsed.malformedRows.length, 1);

  const issues = scanDatasetIssues(parsed.rows, parsed.columns, parsed.malformedRows);
  const reviewIssues = issues.filter((i) => !i.canAutoApply);
  assert.ok(reviewIssues.some((i) => i.issueId === 'issue-malformed-rows'));
  assert.ok(reviewIssues.some((i) => i.issueId === 'issue-invalid-values-Order Date'));
  assert.ok(reviewIssues.some((i) => i.issueId === 'issue-invalid-values-Amount'));
});

test('full pipeline parses sample CSV, detects issues, cleans non-destructively, and computes stats', () => {
  const parsed = parseCsvText(SAMPLE_CSV_TEXT, SAMPLE_CSV_FILENAME, SAMPLE_CSV_TEXT.length);
  assert.equal(parsed.columns.length, 9);
  assert.equal(parsed.rows.length, 26);

  const issues = scanDatasetIssues(parsed.rows, parsed.columns, parsed.malformedRows);
  const issueTypes = new Set(issues.map((i) => i.issueType));
  assert.ok(issueTypes.has('empty_rows'));
  assert.ok(issueTypes.has('duplicate_rows'));
  assert.ok(issueTypes.has('whitespace'));
  assert.ok(issueTypes.has('null_tokens'));
  assert.ok(issueTypes.has('numeric_text'));
  assert.ok(issueTypes.has('inconsistent_dates'));

  // Apply empty row removal and duplicate removal without mutating parsed.rows
  const emptyIssue = issues.find((i) => i.issueType === 'empty_rows')!;
  const afterEmpty = applyCleaningOperation(parsed.rows, parsed.columns, emptyIssue);
  assert.equal(afterEmpty.length, 25);
  assert.equal(parsed.rows.length, 26); // Original untouched

  const dupIssue = issues.find((i) => i.issueType === 'duplicate_rows')!;
  const afterDup = applyCleaningOperation(afterEmpty, parsed.columns, dupIssue);
  assert.equal(afterDup.length, 24);

  const overview = computeDatasetOverview(afterDup, parsed.columns, 0);
  assert.equal(overview.totalRows, 24);
  assert.equal(overview.duplicateRows, 0);

  const numStats = computeNumericStats(afterDup, parsed.columns);
  const unitsStats = numStats.find((s) => s.columnId === 'Units Sold')!;
  assert.equal(unitsStats.validCount, 23); // One row has NULL
  assert.equal(unitsStats.min, 2);
  assert.equal(unitsStats.max, 20);

  const catStats = computeCategoricalStats(afterDup, parsed.columns);
  const regionStats = catStats.find((s) => s.columnId === 'Region')!;
  assert.equal(regionStats.uniqueCount, 5);

  const dateStats = computeDateStats(afterDup, parsed.columns);
  assert.equal(dateStats.length, 1);
  assert.equal(dateStats[0].earliest, '2025-01-04');
  assert.equal(dateStats[0].latest, '2025-05-23');
});

test('dashboard store preserves multi-step applied cleaning history, undo, reset, and custom charts', () => {
  const store = useDashboardStore.getState();
  const parsed = parseCsvText(SAMPLE_CSV_TEXT, SAMPLE_CSV_FILENAME, SAMPLE_CSV_TEXT.length);
  store.loadParsedDataset(parsed);

  store.addCustomChart();
  const beforeCount = useDashboardStore.getState().chartConfigs.length;
  store.updateColumnType('Units Sold', 'decimal');
  assert.equal(useDashboardStore.getState().chartConfigs.length, beforeCount);

  const initialIssues = useDashboardStore.getState().issues;
  const emptyIssue = initialIssues.find((i) => i.issueType === 'empty_rows')!;
  const dupIssue = initialIssues.find((i) => i.issueType === 'duplicate_rows')!;

  store.applyIssue(emptyIssue.issueId);
  store.applyIssue(dupIssue.issueId);

  const afterTwo = useDashboardStore.getState();
  assert.equal(afterTwo.workingRows.length, 24);
  assert.equal(afterTwo.originalRows.length, 26);
  assert.equal(afterTwo.appliedCleaningCount, 2);
  assert.equal(afterTwo.issues.find((i) => i.issueId === emptyIssue.issueId)?.status, 'applied');
  assert.equal(afterTwo.issues.find((i) => i.issueId === dupIssue.issueId)?.status, 'applied');

  store.undoLastCleaning();
  assert.equal(useDashboardStore.getState().workingRows.length, 25);
  assert.equal(useDashboardStore.getState().appliedCleaningCount, 1);

  store.resetToOriginalDataset();
  assert.equal(useDashboardStore.getState().workingRows.length, 26);
  assert.equal(useDashboardStore.getState().appliedCleaningCount, 0);
  store.resetSession();
});

test('chart recommendation, numeric/date filtering, and RFC 4180 export escaping work accurately', () => {
  const parsed = parseCsvText(SAMPLE_CSV_TEXT, SAMPLE_CSV_FILENAME, SAMPLE_CSV_TEXT.length);
  const charts = recommendCharts(parsed.columns);
  assert.ok(charts.length >= 3);

  const barChart = charts.find((c) => c.chartType === 'bar')!;
  const builtAll = buildChartData(parsed.rows, parsed.columns, barChart);
  assert.equal(builtAll.kind, 'categorical');
  assert.ok(builtAll.data.length > 0);

  const filteredByRange = applyDatasetFilters(parsed.rows, parsed.columns, '', {
    'Units Sold': { columnId: 'Units Sold', type: 'numeric_range', min: 15, max: 20 },
    'Order Date': { columnId: 'Order Date', type: 'date_range', startDate: '2025-01-01', endDate: '2025-03-31' },
  });
  assert.ok(filteredByRange.length > 0 && filteredByRange.length < parsed.rows.length);

  const builtFiltered = buildChartData(filteredByRange, parsed.columns, barChart);
  assert.equal(builtFiltered.kind, 'categorical');
  assert.notEqual(
    JSON.stringify(builtFiltered.data),
    JSON.stringify(builtAll.data)
  );

  // Test CSV export escaping of quotes, commas, and newlines
  const cols = [
    {
      columnId: 'Item',
      originalName: 'Item',
      displayName: 'Item',
      detectedType: 'text' as const,
      userSelectedType: null,
      missingCount: 0,
      uniqueCount: 1,
      sampleValues: [],
    },
  ];
  const exported = buildCsvExportString(
    [{ Item: 'Widget "Pro", Deluxe\nEdition' }],
    cols
  );
  assert.ok(exported.includes('"Widget ""Pro"", Deluxe\nEdition"'));
  assert.equal(deriveExportFilename('sales.csv', 'cleaned'), 'sales-cleaned.csv');
});

