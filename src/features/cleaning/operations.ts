import type { CleaningIssue, ColumnMeta, CsvRow } from '../../types/dataset';
import {
  inferDateOrder,
  isEmptyValue,
  NULL_LIKE_TOKENS,
  parseDateValue,
  parseNumericValue,
} from '../csv/typeDetector';
import { buildRowSignature } from './scanner';

/**
 * Applies a single cleaning issue non-destructively to produce a new working row array.
 * Original rows remain untouched.
 */
export function applyCleaningOperation(
  rows: CsvRow[],
  columns: ColumnMeta[],
  issue: CleaningIssue
): CsvRow[] {
  const headers = columns.map((c) => c.columnId);

  switch (issue.issueType) {
    case 'empty_rows': {
      return rows.filter((row) => !headers.every((h) => isEmptyValue(row[h])));
    }

    case 'duplicate_rows': {
      const seen = new Set<string>();
      const result: CsvRow[] = [];
      for (const row of rows) {
        const allBlank = headers.every((h) => isEmptyValue(row[h]));
        if (allBlank) {
          result.push({ ...row });
          continue;
        }
        const sig = buildRowSignature(row, headers);
        if (!seen.has(sig)) {
          seen.add(sig);
          result.push({ ...row });
        }
      }
      return result;
    }

    case 'whitespace': {
      return rows.map((row) => {
        const next: CsvRow = {};
        for (const h of headers) {
          next[h] = (row[h] ?? '').trim();
        }
        return next;
      });
    }

    case 'null_tokens': {
      return rows.map((row) => {
        const next: CsvRow = {};
        for (const h of headers) {
          const val = row[h] ?? '';
          const trimmed = val.trim();
          next[h] =
            trimmed !== '' && NULL_LIKE_TOKENS.has(trimmed.toLowerCase()) ? '' : val;
        }
        return next;
      });
    }

    case 'numeric_text': {
      const colId = issue.columnId;
      if (!colId) return rows;
      return rows.map((row) => {
        const raw = row[colId] ?? '';
        const parsed = parseNumericValue(raw, true);
        if (parsed.valid && parsed.value !== null && parsed.wasFormattedText) {
          return { ...row, [colId]: String(parsed.value) };
        }
        return { ...row };
      });
    }

    case 'inconsistent_dates': {
      const colId = issue.columnId;
      if (!colId) return rows;
      const colVals = rows.map((r) => r[colId] ?? '');
      const preferredOrder = inferDateOrder(colVals);

      return rows.map((row) => {
        const raw = (row[colId] ?? '').trim();
        if (!raw || NULL_LIKE_TOKENS.has(raw.toLowerCase())) {
          return { ...row };
        }
        const parsed = parseDateValue(raw, preferredOrder);
        if (parsed.valid && parsed.isoDate) {
          return { ...row, [colId]: parsed.isoDate };
        }
        return { ...row };
      });
    }

    case 'malformed_rows':
    default:
      return rows;
  }
}
