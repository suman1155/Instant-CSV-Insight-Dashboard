import Papa from 'papaparse';
import type { ColumnMeta, CsvRow } from '../../types/dataset';

export function buildCsvExportString(rows: CsvRow[], columns: ColumnMeta[]): string {
  const headers = columns.map((c) => c.columnId);
  const matrix = rows.map((row) => headers.map((h) => row[h] ?? ''));
  return Papa.unparse({
    fields: headers,
    data: matrix,
  });
}

export function deriveExportFilename(
  originalFileName: string,
  suffix: 'cleaned' | 'filtered'
): string {
  const base = originalFileName.replace(/\.csv$/i, '').trim() || 'dataset';
  return `${base}-${suffix}.csv`;
}

export function triggerCsvDownload(
  rows: CsvRow[],
  columns: ColumnMeta[],
  originalFileName: string,
  suffix: 'cleaned' | 'filtered'
): string {
  const csvContent = buildCsvExportString(rows, columns);
  const fileName = deriveExportFilename(originalFileName, suffix);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
}

export async function exportChartContainerToPng(
  containerEl: HTMLElement,
  fileName: string,
  chartTitle?: string
): Promise<void> {
  const candidates = Array.from(
    containerEl.querySelectorAll('svg.recharts-surface, svg')
  ) as SVGSVGElement[];

  let svg: SVGSVGElement | null = null;
  let maxArea = 0;
  for (const candidate of candidates) {
    const r = candidate.getBoundingClientRect();
    const area = r.width * r.height;
    if (area > maxArea) {
      maxArea = area;
      svg = candidate;
    }
  }

  if (!svg || maxArea < 100) {
    throw new Error('No chart graphic is available to export.');
  }

  const rect = svg.getBoundingClientRect();
  const width = Math.max(Math.round(rect.width), 320);
  const height = Math.max(Math.round(rect.height), 240);
  const titleOffset = chartTitle ? 40 : 0;

  // Collect HTML legend items if present (Recharts renders Legend outside the main SVG)
  const legendItems = Array.from(
    containerEl.querySelectorAll('.recharts-legend-item')
  ).map((item) => {
    const text = item.textContent?.trim() ?? '';
    const iconEl = item.querySelector('.recharts-legend-icon, path, rect, circle');
    const color =
      iconEl?.getAttribute('fill') ||
      iconEl?.getAttribute('stroke') ||
      '#4F46E5';
    return { text, color };
  }).filter((item) => item.text.length > 0);

  const legendOffset = legendItems.length > 0 ? 34 : 0;

  const clonedSvg = svg.cloneNode(true) as SVGSVGElement;
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!clonedSvg.getAttribute('viewBox')) {
    clonedSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  clonedSvg.setAttribute('width', String(width));
  clonedSvg.setAttribute('height', String(height));

  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(clonedSvg);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to render chart image.'));
      img.src = svgUrl;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = (height + titleOffset + legendOffset) * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);

    if (chartTitle) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(chartTitle, 16, 26, width - 32);
    }

    ctx.drawImage(img, 0, titleOffset, width, height);

    if (legendItems.length > 0) {
      ctx.font = '500 12px "DM Sans", system-ui, sans-serif';
      const totalLegendWidth = legendItems.reduce(
        (acc, item) => acc + 18 + ctx.measureText(item.text).width + 18,
        -18
      );
      let curX = Math.max(16, (width - totalLegendWidth) / 2);
      const yPos = titleOffset + height + 18;
      for (const item of legendItems) {
        if (curX > width - 40) break;
        ctx.fillStyle = item.color;
        ctx.fillRect(curX, yPos - 9, 10, 10);
        ctx.fillStyle = '#475569';
        ctx.fillText(item.text, curX + 15, yPos);
        curX += 15 + ctx.measureText(item.text).width + 18;
      }
    }

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
