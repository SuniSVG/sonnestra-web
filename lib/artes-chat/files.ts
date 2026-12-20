import { ARTES_LIMITS } from './limits';

/**
 * Nhận diện "file" trong câu trả lời của trợ lý. Một file là một khối code có tên file:
 *  - tên nằm trong info string của khối: ```ts title="next.config.mjs"
 *  - hoặc là dòng ngay trước khối (có thể in đậm, đánh số, có dấu hai chấm): **next.config.mjs**, "3. tailwind.config.ts"
 * Chỉ đọc cú pháp markdown, không render HTML. Khối không có tên file thì không tính là file.
 */

export interface ChatFile {
  /** Tên file, ví dụ next.config.mjs hoặc src/app/page.tsx. */
  name: string;
  language: string | null;
  content: string;
}

const MAX_FILES_PER_MESSAGE = 20;
const LOOKBACK_LINES = 3;
/** Tên file: có phần mở rộng, không có khoảng trắng. */
const FILE_NAME = /^[\w@.\-/[\]()]+\.[A-Za-z0-9]{1,8}$/;

/** Bỏ định dạng markdown quanh một dòng để lấy tên file. */
function cleanLine(line: string): string {
  return line
    .trim()
    .replace(/^#{1,6}\s*/, '')
    .replace(/^(?:\d+[.)]|[-*•])\s+/, '')
    .replace(/[*_`]/g, '')
    .replace(/^(?:file|tệp)\s*:?\s*/i, '')
    .replace(/\s*:$/, '')
    .trim();
}

function nameFromInfo(info: string): string | null {
  const m = info.match(/(?:title|file|filename)\s*=\s*"?([^"\s]+)"?/i);
  if (m && FILE_NAME.test(m[1])) return m[1];
  return null;
}

function nameFromContext(lines: string[], fenceIndex: number): string | null {
  let seen = 0;
  for (let k = fenceIndex - 1; k >= 0 && seen < LOOKBACK_LINES; k--) {
    if (!lines[k].trim()) continue;
    seen++;
    const candidate = cleanLine(lines[k]);
    if (FILE_NAME.test(candidate)) return candidate;
    // Dòng có chữ khác (câu văn) thì không phải tiêu đề file: dừng tìm.
    return null;
  }
  return null;
}

/** Tách các file từ một tin của trợ lý, theo thứ tự xuất hiện. */
export function extractFiles(markdown: string): ChatFile[] {
  const out: ChatFile[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length && out.length < MAX_FILES_PER_MESSAGE) {
    const fence = lines[i].match(/^\s*(`{3,}|~{3,})\s*(.*?)\s*$/);
    if (!fence) {
      i++;
      continue;
    }
    const marker = fence[1];
    const info = fence[2];
    const language = info.split(/\s+/)[0]?.replace(/[{}]/g, '') || null;
    const body: string[] = [];
    let j = i + 1;
    while (j < lines.length && !lines[j].trim().startsWith(marker)) {
      body.push(lines[j]);
      j++;
    }
    const name = nameFromInfo(info) ?? nameFromContext(lines, i);
    if (name) {
      out.push({ name, language: language && !FILE_NAME.test(language) ? language : null, content: body.join('\n') });
    }
    i = j + 1;
  }
  return out;
}

/** Tên file để tải xuống (bỏ thư mục). */
export function downloadName(name: string): string {
  return name.split('/').pop() || 'file.txt';
}

/**
 * Dựng tin nhắn yêu cầu AI sửa file. Trả về null nếu tin vượt giới hạn độ dài của Artes.
 * Yêu cầu AI trả lại toàn bộ file trong một khối code có tên file, để có thể nhận diện và sửa tiếp.
 */
export function buildEditPrompt(file: ChatFile, instruction: string): string | null {
  const req = instruction.trim();
  if (!req) return null;
  const fenceLang = file.language ?? '';
  const text = [
    `Sửa file ${file.name} theo yêu cầu sau.`,
    'Trả lại toàn bộ nội dung file đã sửa trong một khối code, ghi tên file ngay trên khối.',
    '',
    `Yêu cầu: ${req}`,
    '',
    `File hiện tại (${file.name}):`,
    '```' + fenceLang,
    file.content,
    '```',
  ].join('\n');
  return text.length <= ARTES_LIMITS.maxMessageChars ? text : null;
}
