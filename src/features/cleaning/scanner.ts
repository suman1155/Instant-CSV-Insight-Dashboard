import type {
  CleaningIssue,
  CleaningPreviewRow,
  ColumnMeta,
  CsvRow,
  MalformedRowRecord,
} from '../../types/dataset';
import {
  getEffectiveColumnType,
  inferDateOrder,
  isEmptyValue,
  NULL_LIKE_TOKENS,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';

export function buildRowSignature(row: CsvRow, headers: string[]): string {
  return headers.map((h) => String(row[h] ?? '').trim()).join('\u0001');
}

export function scanDatasetIssues(
  rows: CsvRow[],
  columns: ColumnMeta[],
  malformedRows: MalformedRowRecord[],
  previousStatuses?: Map<string, CleaningIssue['status']>
): CleaningIssue[] {
  const headers = columns.map((c) => c.columnId);
  const issues: CleaningIssue[] = [];

  // 1. Completely empty rows
  const emptyRowIndices: number[] = [];
  rows.forEach((row, idx) => {
    const allBlank = headers.every((h) => isEmptyValue(row[h]));
    if (allBlank) emptyRowIndices.push(idx);
  });

  if (emptyRowIndices.length > 0) {
    const previewSamples: CleaningPreviewRow[] = emptyRowIndices
      .slice(0, 5)
      .map((idx) => ({
        rowNumber: idx + 1,
        before: '(All cells empty)',
        after: 'Row removed',
      }));
    const id = 'issue-empty-rows';
    issues.push({
      issueId: id,
      issueType: 'empty_rows',
      title: 'Completely blank rows',
      affectedRowCount: emptyRowIndices.length,
      affectedCellCount: emptyRowIndices.length * headers.length,
      description: `${emptyRowIndices.length} row(s) contain no values across any column.`,
      suggestedAction: 'Remove completely empty rows from the working dataset.',
      canAutoApply: true,
      isDestructive: true,
      status: previousStatuses?.get(id) ?? 'suggested',
      previewSamples,
    });
  }

  // 2. Duplicate rows (ignore completely blank rows so they aren't double-counted)
  const seenSignatures = new Set<string>();
  const duplicateSamples: CleaningPreviewRow[] = [];
  let duplicateCount = 0;

  rows.forEach((row, idx) => {
    const allBlank = headers.every((h) => isEmptyValue(row[h]));
    if (allBlank) return;
    const sig = buildRowSignature(row, headers);
    if (seenSignatures.has(sig)) {
      duplicateCount++;
      if (duplicateSamples.length < 5) {
        duplicateSamples.push({
          rowNumber: idx + 1,
          before: headers
            .slice(0, 3)
            .map((h) => `${h}: ${row[h] || '—'}`)
            .join(' | '),
          after: 'Duplicate removed (first occurrence kept)',
        });
      }
    } else {
      seenSignatures.add(sig);
    }
  });

  if (duplicateCount > 0) {
    const id = 'issue-duplicate-rows';
    issues.push({
      issueId: id,
      issueType: 'duplicate_rows',
      title: 'Duplicate records',
      affectedRowCount: duplicateCount,
      affectedCellCount: duplicateCount * headers.length,
      description: `${duplicateCount} row(s) are exact duplicates of earlier rows.`,
      suggestedAction: 'Keep the first occurrence of each record and remove duplicates.',
      canAutoApply: true,
      isDestructive: true,
      status: previousStatuses?.get(id) ?? 'suggested',
      previewSamples: duplicateSamples,
    });
  }

  // 3. Leading / trailing whitespace
  const whitespaceRows = new Set<number>();
  let whitespaceCells = 0;
  const whitespaceSamples: CleaningPreviewRow[] = [];

  rows.forEach((row, idx) => {
    headers.forEach((h) => {
      const raw = row[h] ?? '';
      if (raw !== '' && raw !== raw.trim()) {
        whitespaceRows.add(idx);
        whitespaceCells++;
        if (whitespaceSamples.length < 6) {
          whitespaceSamples.push({
            rowNumber: idx + 1,
            column: h,
            before: `"${raw}"`,
            after: `"${raw.trim()}"`,
          });
        }
      }
    });
  });

  if (whitespaceCells > 0) {
    const id = 'issue-whitespace';
    issues.push({
      issueId: id,
      issueType: 'whitespace',
      title: 'Leading & trailing whitespace',
      affectedRowCount: whitespaceRows.size,
      affectedCellCount: whitespaceCells,
      description: `${whitespaceCells} cell(s) across ${whitespaceRows.size} row(s) have extra spaces before or after the value.`,
      suggestedAction: 'Trim leading and trailing spaces without altering internal characters.',
      canAutoApply: true,
      isDestructive: false,
      status: previousStatuses?.get(id) ?? 'suggested',
      previewSamples: whitespaceSamples,
    });
  }

  // 4. Null-like placeholder tokens ("NULL", "N/A", "-", "undefined")
  const nullTokenRows = new Set<number>();
  let nullTokenCells = 0;
  const nullTokenSamples: CleaningPreviewRow[] = [];

  rows.forEach((row, idx) => {
    headers.forEach((h) => {
      const raw = row[h] ?? '';
      const trimmed = raw.trim();
      if (trimmed !== '' && NULL_LIKE_TOKENS.has(trimmed.toLowerCase())) {
        nullTokenRows.add(idx);
        nullTokenCells++;
        if (nullTokenSamples.length < 6) {
          nullTokenSamples.push({
            rowNumber: idx + 1,
            column: h,
            before: trimmed,
            after: '(empty / missing)',
          });
        }
      }
    });
  });

  if (nullTokenCells > 0) {
    const id = 'issue-null-tokens';
    issues.push({
      issueId: id,
      issueType: 'null_tokens',
      title: 'Placeholder null values (N/A, NULL, -)',
      affectedRowCount: nullTokenRows.size,
      affectedCellCount: nullTokenCells,
      description: `${nullTokenCells} cell(s) use text placeholders such as "N/A", "NULL", or "-" instead of empty missing cells.`,
      suggestedAction: 'Normalize placeholder tokens to empty cells so metrics treat them consistently as missing.',
      canAutoApply: true,
      isDestructive: false,
      status: previousStatuses?.get(id) ?? 'suggested',
      previewSamples: nullTokenSamples,
    });
  }

  // 5. Numbers stored as text (per numeric column)
  columns.forEach((col) => {
    const effType = getEffectiveColumnType(col);
    if (effType !== 'integer' && effType !== 'decimal' && effType !== 'mixed') {
      return;
    }

    const colSamples: CleaningPreviewRow[] = [];
    let affectedCount = 0;

    rows.forEach((row, idx) => {
      const raw = row[col.columnId] ?? '';
      const trimmed = raw.trim();
      if (!trimmed || NULL_LIKE_TOKENS.has(trimmed.toLowerCase())) return;
      const parsed = parseNumericValue(raw, true);
      if (parsed.valid && parsed.value !== null && parsed.wasFormattedText) {
        affectedCount++;
        if (colSamples.length < 5) {
          colSamples.push({
            rowNumber: idx + 1,
            column: col.displayName,
            before: raw,
            after: String(parsed.value),
          });
        }
      }
    });

    if (affectedCount > 0) {
      const id = `issue-numeric-text-${col.columnId}`;
      issues.push({
        issueId: id,
        issueType: 'numeric_text',
        title: `Formatted numbers in "${col.displayName}"`,
        columnId: col.columnId,
        columnName: col.displayName,
        affectedRowCount: affectedCount,
        affectedCellCount: affectedCount,
        description: `${affectedCount} value(s) in "${col.displayName}" include currency symbols, commas, or extra spaces.`,
        suggestedAction: `Convert formatted numeric strings in "${col.displayName}" to clean numbers.`,
        canAutoApply: true,
        isDestructive: false,
        status: previousStatuses?.get(id) ?? 'suggested',
        previewSamples: colSamples,
      });
    }
  });

  // 6. Inconsistent date formats (per date column)
  columns.forEach((col) => {
    const effType = getEffectiveColumnType(col);
    if (effType !== 'date') return;

    const colVals = rows.map((r) => r[col.columnId] ?? '');
    const preferredOrder = inferDateOrder(colVals);
    const formatsFound = new Set<string>();
    const nonIsoSamples: CleaningPreviewRow[] = [];
    let nonIsoCount = 0;

    rows.forEach((row, idx) => {
      const raw = (row[col.columnId] ?? '').trim();
      if (!raw || NULL_LIKE_TOKENS.has(raw.toLowerCase())) return;
      const res = parseDateValue(raw, preferredOrder);
      if (res.valid && res.isoDate && res.formatTag) {
        formatsFound.add(res.formatTag);
        if (raw !== res.isoDate) {
          nonIsoCount++;
          if (nonIsoSamples.length < 5) {
            nonIsoSamples.push({
              rowNumber: idx + 1,
              column: col.displayName,
              before: raw,
              after: res.isoDate,
              note: res.ambiguous ? 'Inferred format' : undefined,
            });
          }
        }
      }
    });

    if (nonIsoCount > 0 && (formatsFound.size > 1 || !formatsFound.has('YYYY-MM-DD'))) {
      const id = `issue-dates-${col.columnId}`;
      issues.push({
        issueId: id,
        issueType: 'inconsistent_dates',
        title: `Inconsistent date formats in "${col.displayName}"`,
        columnId: col.columnId,
        columnName: col.displayName,
        affectedRowCount: nonIsoCount,
        affectedCellCount: nonIsoCount,
        description: `Detected ${formatsFound.size} date format style(s) (${Array.from(formatsFound).join(', ')}). ${nonIsoCount} cell(s) are not yet in ISO YYYY-MM-DD format.`,
        suggestedAction: `Standardize reliably parsed dates in "${col.displayName}" to YYYY-MM-DD.`,
        canAutoApply: true,
        isDestructive: false,
        status: previousStatuses?.get(id) ?? 'suggested',
        previewSamples: nonIsoSamples,
      });
    }
  });

  // 7. Flag unconvertible values in numeric / date / mixed columns (never force conversion)
  columns.forEach((col) => {
    const effType = getEffectiveColumnType(col);
    if (effType !== 'integer' && effType !== 'decimal' && effType !== 'date') {
      return;
    }

    const colVals = rows.map((r) => r[col.columnId] ?? '');
    const preferredOrder = effType === 'date' ? inferDateOrder(colVals) : 'MDY';
    const invalidSamples: CleaningPreviewRow[] = [];
    let invalidCount = 0;

    rows.forEach((row, idx) => {
      const raw = (row[col.columnId] ?? '').trim();
      if (!raw || NULL_LIKE_TOKENS.has(raw.toLowerCase())) return;

      if (effType === 'date') {
        const res = parseDateValue(raw, preferredOrder);
        if (!res.valid) {
          invalidCount++;
          if (invalidSamples.length < 5) {
            invalidSamples.push({
              rowNumber: idx + 1,
              column: col.displayName,
              before: raw,
              after: 'Preserved unchanged (unrecognized date)',
            });
          }
        }
      } else {
        const res = parseNumericValue(raw, true);
        if (!res.valid) {
          invalidCount++;
          if (invalidSamples.length < 5) {
            invalidSamples.push({
              rowNumber: idx + 1,
              column: col.displayName,
              before: raw,
              after: 'Preserved unchanged (non-numeric text)',
            });
          }
        }
      }
    });

    if (invalidCount > 0) {
      const id = `issue-invalid-values-${col.columnId}`;
      issues.push({
        issueId: id,
        issueType: 'malformed_rows',
        title: `Unrecognized ${effType === 'date' ? 'dates' : 'numbers'} in "${col.displayName}"`,
        columnId: col.columnId,
        columnName: col.displayName,
        affectedRowCount: invalidCount,
        affectedCellCount: invalidCount,
        description: `${invalidCount} cell(s) in "${col.displayName}" cannot be safely converted to ${effType === 'date' ? 'a valid date' : 'a number'} and are excluded from ${effType === 'date' ? 'date' : 'numeric'} calculations.`,
        suggestedAction:
          'Review flagged cells in the Data Explorer or change the column type to Mixed/Text if intentional.',
        canAutoApply: false,
        isDestructive: false,
        status: previousStatuses?.get(id) ?? 'suggested',
        previewSamples: invalidSamples,
      });
    }
  });

  // 8. Malformed records (inconsistent column counts during parse)
  if (malformedRows.length > 0) {
    const id = 'issue-malformed-rows';
    issues.push({
      issueId: id,
      issueType: 'malformed_rows',
      title: 'Malformed field counts',
      affectedRowCount: malformedRows.length,
      affectedCellCount: malformedRows.length,
      description: `${malformedRows.length} row(s) did not match the expected number of columns in the CSV header. Missing trailing cells were padded as empty instead of discarding data.`,
      suggestedAction:
        'Review flagged rows in the Data Explorer before deciding whether to edit or remove them externally.',
      canAutoApply: false,
      isDestructive: false,
      status: previousStatuses?.get(id) ?? 'suggested',
      previewSamples: malformedRows.slice(0, 5).map((m) => ({
        rowNumber: m.rowNumber,
        before: `${m.actualColumns} fields: ${m.rawPreview}`,
        after: `Padded/aligned to ${m.expectedColumns} columns (preserved safely)`,
      })),
    });
  }

  return issues;
}
