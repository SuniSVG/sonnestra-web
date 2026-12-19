import type { MessageDTO } from './types';

export interface TranscriptOptions {
  title: string;
  userLabel?: string;
  assistantLabel?: string;
  /** Mặc định 'text' (sao chép). 'markdown' dùng để xuất file .md. */
  format?: 'text' | 'markdown';
  exportedAt?: Date;
}

/** Tin nào đưa vào bản sao chép: có nội dung và không phải bản bị thay thế hay lỗi. */
export function transcriptMessages(messages: MessageDTO[]): MessageDTO[] {
  return messages.filter(
    (m) => m.content.trim().length > 0 && m.status !== 'superseded' && m.status !== 'error',
  );
}

/** Toàn bộ cuộc trò chuyện dưới dạng văn bản, theo đúng thứ tự tin. */
export function buildTranscript(messages: MessageDTO[], opts: TranscriptOptions): string {
  const format = opts.format ?? 'text';
  const userLabel = opts.userLabel ?? 'Bạn';
  const assistantLabel = opts.assistantLabel ?? 'Artes';
  const items = transcriptMessages(messages);
  const when = (opts.exportedAt ?? new Date()).toLocaleString('vi-VN');

  const header = format === 'markdown' ? `# ${opts.title}\n\n_Xuất lúc ${when}_\n` : `${opts.title}\nXuất lúc ${when}\n`;

  const body = items
    .map((m) => {
      const who = m.role === 'user' ? userLabel : assistantLabel;
      const tag = m.status === 'stopped' ? ' (đã dừng)' : '';
      return format === 'markdown'
        ? `## ${who}${tag}\n\n${m.content.trim()}`
        : `${who}${tag}:\n${m.content.trim()}`;
    })
    .join(format === 'markdown' ? '\n\n' : '\n\n');

  return `${header}\n${body}\n`;
}

/** Tên file an toàn từ tiêu đề. */
export function transcriptFilename(title: string, ext = 'md'): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'artes-chat';
  return `${slug}.${ext}`;
}
