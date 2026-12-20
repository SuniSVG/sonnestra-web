/**
 * Tiêu đề và tên file tự động cho video đã dịch. Module thuần: không phụ thuộc Gradio hay ffmpeg.
 * Một lượt gọi model trả về {title, file_name}. Lỗi thì dùng tên file gốc, không làm hỏng job dịch.
 */
export interface TitleResult { title: string; fileName: string }

export class TitleParseError extends Error {}

/** Làm sạch tên file: bỏ ký tự cấm trên hệ điều hành, gọn khoảng trắng, bỏ dấu chấm đầu cuối. */
export function sanitizeFileBase(raw: string, max = 100): string {
  const cleaned = String(raw ?? '')
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, max)
    .trim();
  return cleaned || 'video';
}

/** Tiêu đề dự phòng: chính tên file gốc, bỏ đuôi. */
export function fallbackTitle(originalName: string): TitleResult {
  const name = sanitizeFileBase(originalName.replace(/\.[a-z0-9]+$/i, ''));
  return { title: name, fileName: name };
}

export function buildTitlePrompt(o: { originalName: string; lines: string[]; targetCode: string }): string {
  // Chỉ gửi một phần phụ đề để prompt không quá dài. Đủ để model hiểu chủ đề.
  const sample = o.lines.slice(0, 40).map((l) => l.slice(0, 200)).join('\n');
  return [
    `Dựa trên phụ đề sau (ngôn ngữ đích "${o.targetCode}") và tên file gốc "${o.originalName}", hãy tạo:`,
    '1) "title": tiêu đề ngắn gọn, hấp dẫn, tối đa 80 ký tự, viết bằng ngôn ngữ đích.',
    '2) "file_name": tên file đã dịch sang ngôn ngữ đích, không có đuôi, tối đa 100 ký tự, không chứa \\ / : * ? " < > |.',
    'Chỉ trả về một đối tượng JSON: {"title": "...", "file_name": "..."}.',
    '',
    'Phụ đề:',
    sample,
  ].join('\n');
}

function stripThinkBlocks(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<think>[\s\S]*$/i, '').trim();
}

/** Đọc đối tượng JSON trong phản hồi. Ném TitleParseError nếu thiếu title hoặc file_name. */
export function parseTitleReply(reply: string): TitleResult {
  const m = stripThinkBlocks(reply).match(/\{[\s\S]*\}/);
  if (!m) throw new TitleParseError('Phản hồi không có JSON');
  let obj: any;
  try {
    obj = JSON.parse(m[0]);
  } catch {
    throw new TitleParseError('JSON tiêu đề không đọc được');
  }
  if (!obj || typeof obj.title !== 'string' || typeof obj.file_name !== 'string') {
    throw new TitleParseError('Thiếu title hoặc file_name');
  }
  if (!obj.title.trim() || !obj.file_name.trim()) throw new TitleParseError('Tiêu đề rỗng');
  return { title: sanitizeFileBase(obj.title, 80), fileName: sanitizeFileBase(obj.file_name, 100) };
}

/**
 * Tạo tiêu đề và tên file. Thử lại khi JSON hỏng tới `attempts` lần. Mọi lỗi khác (mạng, Space) cũng
 * rơi về tiêu đề dự phòng, nên bước này không bao giờ làm hỏng job dịch.
 */
export async function generateTitle(o: {
  originalName: string;
  lines: string[];
  targetCode: string;
  translate: (prompt: string) => Promise<string>;
  attempts?: number;
  log?: (m: string) => void;
}): Promise<TitleResult> {
  const attempts = Math.max(1, o.attempts ?? 3);
  const prompt = buildTitlePrompt(o);
  for (let i = 1; i <= attempts; i++) {
    try {
      return parseTitleReply(await o.translate(prompt));
    } catch (e) {
      o.log?.(`Tạo tiêu đề lần ${i} lỗi: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  o.log?.('Không tạo được tiêu đề, dùng tên file gốc');
  return fallbackTitle(o.originalName);
}
