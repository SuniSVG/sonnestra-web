/** Tài liệu đính kèm trong chat Artes: dùng chung cho trình duyệt và server web. */
export const DOCUMENT_EXTS = [
  'txt', 'md', 'csv', 'json', 'pdf', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'sql', 'xml', 'yaml', 'yml', 'log',
] as const;
/** Netlify giới hạn body 6 MB, nên mỗi tài liệu tối đa 5 MB. */
export const DOCUMENT_MAX_BYTES = 5_000_000;
export const DOCUMENT_MAX_FILES = 3;
export const DOCUMENT_ACCEPT = DOCUMENT_EXTS.map((e) => `.${e}`).join(',');

/** Thông tin tệp lưu trong tin nhắn. Nội dung tệp nằm trên VPS, không nằm trong Supabase. */
export interface DocumentAttachment {
  id: string;
  name: string;
  size: number;
  mime: string;
}

export function documentExt(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? m[1].toLowerCase() : '';
}

export function isAllowedDocument(name: string): boolean {
  return (DOCUMENT_EXTS as readonly string[]).includes(documentExt(name));
}
