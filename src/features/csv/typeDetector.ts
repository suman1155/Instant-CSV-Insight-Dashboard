import type { ColumnMeta, ColumnType, CsvRow } from '../../types/dataset';

export const NULL_LIKE_TOKENS = new Set([
  '',
  'null',
  'n/a',
  'na',
  'nan',
  'none',
  'nil',
  '-',
  '--',
  'undefined',
]);

export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return String(value).trim() === '';
}

export function isNullLikeToken(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const trimmed = String(value).trim();
  if (trimmed === '') return true;
  return NULL_LIKE_TOKENS.has(trimmed.toLowerCase());
}

/**
 * Parses clean numeric values and safely formatted numbers (e.g. "$1,250.00", " 42.5 ").
 * Rejects dates, IDs with multiple dashes, or text containing letters.
 */
export function parseNumericValue(
  raw: unknown,
  allowFormattedText = true
): { valid: boolean; value: number | null; wasFormattedText: boolean } {
  if (raw === null || raw === undefined) {
    return { valid: false, value: null, wasFormattedText: false };
  }
  const str = String(raw);
  const trimmed = str.trim();
  if (trimmed === '' || NULL_LIKE_TOKENS.has(trimmed.toLowerCase())) {
    return { valid: false, value: null, wasFormattedText: false };
  }

  // Plain canonical number
  if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) {
      return { valid: true, value: n, wasFormattedText: str !== trimmed };
    }
  }

  if (!allowFormattedText) {
    return { valid: false, value: null, wasFormattedText: false };
  }

  // Formatted currency or thousands-separated number e.g. "$1,234.56", "€ -450.00", "(1,200.50)", "45%"
  const isParenNegative = /^\(.*\)$/.test(trimmed);
  let normalized = trimmed.replace(/^\((.*)\)$/, '$1').trim();
  const hasCurrencyOrGrouping =
    /[$€£¥₹%,\s]/.test(normalized) || str !== trimmed;

  normalized = normalized.replace(/[$€£¥₹\s]/g, '');
  const isPercent = normalized.endsWith('%');
  if (isPercent) {
    normalized = normalized.slice(0, -1);
  }

  // Validate US-style thousands commas e.g. 1,234,567.89 or plain digits
  if (/^[+-]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(normalized)) {
    const cleaned = normalized.replace(/,/g, '');
    let num = Number(cleaned);
    if (Number.isFinite(num)) {
      if (isParenNegative) num = -Math.abs(num);
      if (isPercent) {
        // Keep raw numeric scale unless explicitly formatted, strip % only
      }
      return { valid: true, value: num, wasFormattedText: hasCurrencyOrGrouping };
    }
  }

  return { valid: false, value: null, wasFormattedText: false };
}

const MONTH_NAMES: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface ParsedDateResult {
  valid: boolean;
  isoDate: string | null;
  timestamp: number | null;
  formatTag: string | null;
  ambiguous: boolean;
}

/**
 * Parses common date formats reliably and flags ambiguous slash/dash formats when needed.
 */
export function parseDateValue(
  raw: unknown,
  preferredOrder: 'MDY' | 'DMY' = 'MDY'
): ParsedDateResult {
  if (raw === null || raw === undefined) {
    return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
  }
  const trimmed = String(raw).trim();
  if (trimmed === '' || NULL_LIKE_TOKENS.has(trimmed.toLowerCase())) {
    return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
  }

  // Reject pure numbers (e.g. "2024" or "42") so integers aren't misclassified as dates
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
  }

  // 1. ISO YYYY-MM-DD or YYYY/MM/DD (with optional time)
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      const iso = formatIsoDate(year, month, day);
      return {
        valid: true,
        isoDate: iso,
        timestamp: Date.parse(`${iso}T00:00:00Z`),
        formatTag: trimmed.includes('/') ? 'YYYY/MM/DD' : 'YYYY-MM-DD',
        ambiguous: false,
      };
    }
    return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
  }

  // 2. Slash or dash numeric: MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})([-/])(\d{1,2})\2(\d{4})(?:\s.*)?$/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const sep = slashMatch[2];
    const p2 = Number(slashMatch[3]);
    const year = Number(slashMatch[4]);

    let month: number;
    let day: number;
    let ambiguous = false;
    let formatTag = '';

    if (p1 > 12 && p2 <= 12) {
      day = p1;
      month = p2;
      formatTag = sep === '/' ? 'DD/MM/YYYY' : 'DD-MM-YYYY';
    } else if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
      formatTag = sep === '/' ? 'MM/DD/YYYY' : 'MM-DD-YYYY';
    } else if (p1 <= 12 && p2 <= 12) {
      ambiguous = p1 !== p2;
      if (preferredOrder === 'DMY') {
        day = p1;
        month = p2;
        formatTag = sep === '/' ? 'DD/MM/YYYY' : 'DD-MM-YYYY';
      } else {
        month = p1;
        day = p2;
        formatTag = sep === '/' ? 'MM/DD/YYYY' : 'MM-DD-YYYY';
      }
    } else {
      return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
    }

    if (isValidCalendarDate(year, month, day)) {
      const iso = formatIsoDate(year, month, day);
      return {
        valid: true,
        isoDate: iso,
        timestamp: Date.parse(`${iso}T00:00:00Z`),
        formatTag,
        ambiguous,
      };
    }
  }

  // 3. Named month formats: "Mar 15, 2025", "15 Mar 2025", "March 15 2025"
  const namedMonthFirst = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (namedMonthFirst) {
    const month = MONTH_NAMES[namedMonthFirst[1].toLowerCase()];
    const day = Number(namedMonthFirst[2]);
    const year = Number(namedMonthFirst[3]);
    if (month && isValidCalendarDate(year, month, day)) {
      const iso = formatIsoDate(year, month, day);
      return {
        valid: true,
        isoDate: iso,
        timestamp: Date.parse(`${iso}T00:00:00Z`),
        formatTag: 'MMM DD, YYYY',
        ambiguous: false,
      };
    }
  }

  const namedDayFirst = trimmed.match(/^(\d{1,2})[-\s]([A-Za-z]+)[-\s](\d{4})$/);
  if (namedDayFirst) {
    const day = Number(namedDayFirst[1]);
    const month = MONTH_NAMES[namedDayFirst[2].toLowerCase()];
    const year = Number(namedDayFirst[3]);
    if (month && isValidCalendarDate(year, month, day)) {
      const iso = formatIsoDate(year, month, day);
      return {
        valid: true,
        isoDate: iso,
        timestamp: Date.parse(`${iso}T00:00:00Z`),
        formatTag: 'DD MMM YYYY',
        ambiguous: false,
      };
    }
  }

  return { valid: false, isoDate: null, timestamp: null, formatTag: null, ambiguous: false };
}

export function isBooleanValue(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  const v = String(raw).trim().toLowerCase();
  return v === 'true' || v === 'false' || v === 'yes' || v === 'no';
}

/**
 * Infers preferred MDY vs DMY order across a sample of values in a column.
 */
export function inferDateOrder(values: string[]): 'MDY' | 'DMY' {
  let mdyEvidence = 0;
  let dmyEvidence = 0;
  for (const val of values) {
    const m = val.trim().match(/^(\d{1,2})([-/])(\d{1,2})\2(\d{4})/);
    if (!m) continue;
    const p1 = Number(m[1]);
    const p2 = Number(m[3]);
    if (p1 > 12 && p2 <= 12) dmyEvidence++;
    if (p2 > 12 && p1 <= 12) mdyEvidence++;
  }
  return dmyEvidence > mdyEvidence ? 'DMY' : 'MDY';
}

export function detectColumnType(values: string[]): ColumnType {
  const nonEmpty = values.filter((v) => !isNullLikeToken(v));
  if (nonEmpty.length === 0) return 'text';

  const dateOrder = inferDateOrder(nonEmpty);
  let intCount = 0;
  let decCount = 0;
  let dateCount = 0;
  let boolCount = 0;
  let textCount = 0;

  for (const val of nonEmpty) {
    if (isBooleanValue(val)) {
      boolCount++;
      continue;
    }

    const numRes = parseNumericValue(val, true);
    if (numRes.valid && numRes.value !== null) {
      if (Number.isInteger(numRes.value) && !String(val).includes('.')) {
        intCount++;
      } else {
        decCount++;
      }
      continue;
    }

    const dateRes = parseDateValue(val, dateOrder);
    if (dateRes.valid) {
      dateCount++;
      continue;
    }

    textCount++;
  }

  const total = nonEmpty.length;
  const numericTotal = intCount + decCount;

  if (boolCount / total >= 0.9) return 'boolean';
  if (dateCount / total >= 0.85) return 'date';
  if (numericTotal / total >= 0.85) {
    return decCount > 0 ? 'decimal' : 'integer';
  }
  if (textCount / total >= 0.85) return 'text';

  // Significant mix of numeric/date and text
  if (numericTotal > 0 && textCount > 0) return 'mixed';
  if (dateCount > 0 && textCount > 0) return 'mixed';

  return 'text';
}

export function buildColumnsMetadata(
  headers: string[],
  rows: CsvRow[],
  previousColumns?: ColumnMeta[]
): ColumnMeta[] {
  const prevMap = new Map(previousColumns?.map((c) => [c.columnId, c]) ?? []);

  return headers.map((header) => {
    const colValues = rows.map((row) => row[header] ?? '');
    const missingCount = colValues.filter((v) => isNullLikeToken(v)).length;
    const uniqueValues = new Set(
      colValues.filter((v) => !isNullLikeToken(v)).map((v) => v.trim())
    );
    const detectedType = detectColumnType(colValues);
    const prev = prevMap.get(header);

    return {
      columnId: header,
      originalName: prev?.originalName ?? header,
      displayName: header,
      detectedType,
      userSelectedType: prev?.userSelectedType ?? null,
      missingCount,
      uniqueCount: uniqueValues.size,
      sampleValues: colValues.filter((v) => !isNullLikeToken(v)).slice(0, 4),
    };
  });
}

export function getEffectiveColumnType(col: ColumnMeta): ColumnType {
  return col.userSelectedType ?? col.detectedType;
}
