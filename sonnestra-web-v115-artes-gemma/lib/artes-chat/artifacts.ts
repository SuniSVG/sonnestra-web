export interface ExtractedArtifact {
  kind: 'code' | 'table';
  title: string;
  language: string | null;
  content: string;
}

const MAX_PER_MESSAGE = 5;
const MIN_CODE_LINES = 10; // khối code ngắn để nguyên trong bong bóng, không đưa vào Bảng

/**
 * Tách khối code dài và bảng markdown từ tin của trợ lý để hiện ở panel
 * "Bảng". Chỉ đọc cú pháp markdown, không render HTML.
 */
export function extractArtifacts(markdown: string): ExtractedArtifact[] {
  const out: ExtractedArtifact[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length && out.length < MAX_PER_MESSAGE) {
    const fence = lines[i].match(/^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2] || null;
      const body: string[] = [];
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith(marker)) {
        body.push(lines[j]);
        j++;
      }
      if (body.length >= MIN_CODE_LINES) {
        out.push({
          kind: 'code',
          title: `Mã ${lang ?? 'văn bản'} (${body.length} dòng)`,
          language: lang,
          content: body.join('\n'),
        });
      }
      i = j + 1;
      continue;
    }

    if (isTableHeader(lines, i)) {
      let j = i;
      while (j < lines.length && lines[j].trim().startsWith('|')) j++;
      const content = lines.slice(i, j).join('\n');
      const rows = j - i - 2; // trừ header và dòng phân cách
      out.push({ kind: 'table', title: `Bảng ${rows} dòng`, language: 'markdown', content });
      i = j;
      continue;
    }
    i++;
  }

  // Đánh số lại tiêu đề để tránh trùng trong cùng một tin.
  return out.map((a, idx) => ({ ...a, title: `${a.title} · ${idx + 1}` }));
}

function isTableHeader(lines: string[], i: number): boolean {
  if (i + 1 >= lines.length) return false;
  const head = lines[i].trim();
  const sep = lines[i + 1].trim();
  return head.startsWith('|') && /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(sep);
}
