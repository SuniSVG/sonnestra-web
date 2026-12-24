/**
 * Hàng chờ dịch video của admin (job video_translate). Module thuần: đọc dòng jobs, không đụng database.
 * Không trả về khóa API hay đường dẫn nội bộ của VPS.
 */

export interface TranslateJobRow {
  id: string;
  status: string;
  error: string | null;
  created_at: string;
  finished_at: string | null;
  options: unknown;
  result_text: string | null;
}

export interface TranslateResultInfo {
  title: string | null;
  fileName: string | null;
  sourceLanguage: string | null;
  publicVideoId: string | null;
  publishError: string | null;
}

export interface TranslateJobView {
  id: string;
  status: string;
  statusLabel: { vi: string; en: string };
  tone: 'ok' | 'busy' | 'warn' | 'bad' | 'muted';
  originalName: string | null;
  title: string | null;
  publicVideoId: string | null;
  publishError: string | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
}

const STATUS: Record<string, { vi: string; en: string; tone: TranslateJobView['tone'] }> = {
  queued: { vi: 'Đang chờ', en: 'Queued', tone: 'muted' },
  running: { vi: 'Đang dịch', en: 'Translating', tone: 'busy' },
  done: { vi: 'Xong', en: 'Done', tone: 'ok' },
  failed: { vi: 'Lỗi', en: 'Failed', tone: 'bad' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled', tone: 'muted' },
  refunded: { vi: 'Lỗi, đã hoàn credit', en: 'Failed, credit refunded', tone: 'warn' },
};

const EMPTY: TranslateResultInfo = { title: null, fileName: null, sourceLanguage: null, publicVideoId: null, publishError: null };

function str(v: unknown, max = 300): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
}

/** Đọc result_text của job dịch. JSON hỏng hoặc thiếu trường thì trả về giá trị rỗng, không ném lỗi. */
export function parseTranslateResult(text: string | null): TranslateResultInfo {
  if (!text) return { ...EMPTY };
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ...EMPTY };
  }
  if (typeof obj !== 'object' || obj === null) return { ...EMPTY };
  const o = obj as Record<string, unknown>;
  return {
    title: str(o.publicTitle) ?? str(o.title),
    fileName: str(o.fileName),
    sourceLanguage: str(o.sourceLanguage, 20),
    publicVideoId: str(o.publicVideoId, 64),
    publishError: str(o.publishError, 300),
  };
}

export function originalNameOf(options: unknown): string | null {
  if (typeof options !== 'object' || options === null) return null;
  const tr = (options as Record<string, unknown>).translate;
  if (typeof tr !== 'object' || tr === null) return null;
  return str((tr as Record<string, unknown>).originalName, 200);
}

export function statusLabelOf(status: string): { vi: string; en: string; tone: TranslateJobView['tone'] } {
  return STATUS[status] ?? { vi: status, en: status, tone: 'muted' };
}

export function shapeTranslateJob(row: TranslateJobRow): TranslateJobView {
  const info = parseTranslateResult(row.result_text);
  const st = statusLabelOf(row.status);
  return {
    id: row.id,
    status: row.status,
    statusLabel: { vi: st.vi, en: st.en },
    tone: st.tone,
    originalName: originalNameOf(row.options) ?? info.fileName,
    title: info.title,
    publicVideoId: info.publicVideoId,
    publishError: info.publishError,
    error: str(row.error, 300),
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

/** Đếm theo trạng thái để hiển thị tóm tắt hàng chờ. */
export function summarizeTranslateJobs(jobs: TranslateJobView[]): { total: number; queued: number; running: number; done: number; failed: number; published: number } {
  const out = { total: jobs.length, queued: 0, running: 0, done: 0, failed: 0, published: 0 };
  for (const j of jobs) {
    if (j.status === 'queued') out.queued++;
    else if (j.status === 'running') out.running++;
    else if (j.status === 'done') out.done++;
    else if (j.status === 'failed' || j.status === 'refunded') out.failed++;
    if (j.publicVideoId) out.published++;
  }
  return out;
}

export type TranslateSummary = ReturnType<typeof summarizeTranslateJobs>;
