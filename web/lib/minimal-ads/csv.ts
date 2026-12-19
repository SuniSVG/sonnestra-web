/**
 * Đọc bảng CSV cho biểu đồ Minimal Ads, dùng để xem trước và báo lỗi ngay trên form.
 * Bản này phải khớp với engine/chart.ts của worker VPS. Hai bản đổi cùng nhau.
 * Cột đầu là nhãn, các cột sau là số. Phân cách bằng dấu phẩy, chấm phẩy hoặc tab.
 */

export const DATA_MAX_BYTES = 20000;
export const DATA_MAX_ROWS = 60;

export interface DataRow { label: string; values: Record<string, number> }
export interface Dataset { columns: string[]; rows: DataRow[] }
export type DataParse = { ok: true; dataset: Dataset } | { ok: false; error: string };

/** Số kiểu Việt Nam (1.234 = 1234), kiểu chuẩn (12.5) hoặc 1.234,5. Không đoán khi không rõ. */
export function parseNumber(raw: string): number {
  const s = raw.trim().replace(/%$/, '').replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  return NaN;
}

function splitRow(line: string, delim: string): string[] {
  return line.split(delim).map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim());
}

export function parseDataCsv(text: string): DataParse {
  if (new TextEncoder().encode(text).length > DATA_MAX_BYTES) return { ok: false, error: 'Bảng dữ liệu vượt quá 20KB.' };
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return { ok: false, error: 'Bảng cần một dòng tiêu đề và ít nhất một dòng dữ liệu.' };
  const first = lines[0];
  const delim = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
  const header = splitRow(first, delim);
  const body = lines.slice(1).map((l) => splitRow(l, delim));
  if (body.length > DATA_MAX_ROWS) return { ok: false, error: `Tối đa ${DATA_MAX_ROWS} dòng dữ liệu.` };

  const numericCols: number[] = [];
  for (let c = 1; c < header.length; c++) {
    if (body.every((r) => r[c] !== undefined && Number.isFinite(parseNumber(r[c])))) numericCols.push(c);
  }
  if (numericCols.length === 0) return { ok: false, error: 'Không có cột số nào trong bảng.' };

  for (let i = 0; i < body.length; i++) {
    if (!body[i][0]) return { ok: false, error: `Dòng ${i + 2} thiếu nhãn.` };
  }
  const rows: DataRow[] = body.map((r) => {
    const values: Record<string, number> = {};
    for (const c of numericCols) values[header[c]] = parseNumber(r[c]);
    return { label: r[0], values };
  });
  return { ok: true, dataset: { columns: numericCols.map((c) => header[c]), rows } };
}
