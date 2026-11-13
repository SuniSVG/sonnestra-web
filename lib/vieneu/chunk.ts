/**
 * Chia văn bản dài thành các đoạn ngắn để sinh giọng, mỗi đoạn một lần chạy model.
 * Ranh giới đoạn văn (xuống dòng) và câu được giữ lại để chèn khoảng lặng đúng chỗ.
 */

export interface SpeechChunk {
  text: string;
  /** Khoảng lặng (giây) sau đoạn này; 0 với đoạn cuối. */
  gapAfter: 'paragraph' | 'sentence' | 'none';
}

const MAX_CHUNK_CHARS = 220;

function splitSentences(paragraph: string): string[] {
  return paragraph
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Cắt một câu quá dài theo khoảng trắng, không để đoạn nào vượt MAX_CHUNK_CHARS. */
function hardSplit(sentence: string): string[] {
  if (sentence.length <= MAX_CHUNK_CHARS) return [sentence];
  const parts: string[] = [];
  let rest = sentence;
  while (rest.length > MAX_CHUNK_CHARS) {
    let cut = rest.lastIndexOf(' ', MAX_CHUNK_CHARS);
    if (cut <= 0) cut = MAX_CHUNK_CHARS;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export function splitForSpeech(input: string): SpeechChunk[] {
  const paragraphs = input
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: SpeechChunk[] = [];
  paragraphs.forEach((para, pIdx) => {
    const pieces = splitSentences(para).flatMap(hardSplit);
    let current = '';
    const flush = (gap: SpeechChunk['gapAfter']) => {
      if (current) chunks.push({ text: current, gapAfter: gap });
      current = '';
    };
    pieces.forEach((piece) => {
      if (current && current.length + 1 + piece.length > MAX_CHUNK_CHARS) flush('sentence');
      current = current ? `${current} ${piece}` : piece;
    });
    const isLastParagraph = pIdx === paragraphs.length - 1;
    flush(isLastParagraph ? 'none' : 'paragraph');
  });

  // Bỏ khoảng lặng ở đoạn cuối cùng (nếu có do lần flush cuối).
  if (chunks.length) chunks[chunks.length - 1].gapAfter = 'none';
  return chunks;
}
