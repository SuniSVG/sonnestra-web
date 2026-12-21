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

/** Nút trong cây file: thư mục hoặc file. */
export type FileTreeNode =
  | { kind: 'dir'; name: string; path: string; children: FileTreeNode[] }
  | { kind: 'file'; name: string; path: string; file: ChatFile; index: number };

/**
 * Dựng cây thư mục từ danh sách file (theo đường dẫn trong tên file).
 * Thư mục đứng trước file ở mỗi cấp, các mục sắp theo tên.
 */
export function buildFileTree(files: ChatFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  files.forEach((file, index) => {
    const parts = file.name.split('/').filter(Boolean);
    let level = root;
    let acc = '';
    for (const seg of parts.slice(0, -1)) {
      acc = acc ? `${acc}/${seg}` : seg;
      let dir = level.find((n): n is Extract<FileTreeNode, { kind: 'dir' }> => n.kind === 'dir' && n.name === seg);
      if (!dir) {
        dir = { kind: 'dir', name: seg, path: acc, children: [] };
        level.push(dir);
      }
      level = dir.children;
    }
    const leaf = parts[parts.length - 1] ?? file.name;
    level.push({ kind: 'file', name: leaf, path: file.name, file, index });
  });
  sortTree(root);
  return root;
}

function sortTree(nodes: FileTreeNode[]): void {
  nodes.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const n of nodes) if (n.kind === 'dir') sortTree(n.children);
}

/** Số file nằm trong một thư mục (kể cả thư mục con). */
export function countTreeFiles(node: FileTreeNode): number {
  if (node.kind === 'file') return 1;
  return node.children.reduce((sum, c) => sum + countTreeFiles(c), 0);
}
