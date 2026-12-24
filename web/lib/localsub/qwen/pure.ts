/**
 * Phần thuần của luồng Qwen trong trình duyệt: thử lại, tìm khoảng lặng, cắt đoạn, đóng gói WAV,
 * chia lô câu và đọc JSON bản dịch. Không import @gradio/client nên kiểm thử được độc lập.
 * Bản này khớp với engine/qwen-segments.ts và translate/batch.ts trên VPS.
 */

export interface Span { start: number; end: number }
export interface TextChunk { timestamp: [number, number]; text: string }

// ---------- thử lại ----------

const TRANSIENT_RE = /503|502|504|429|Failed to fetch|NetworkError|ECONNRESET|socket|closed|timed? ?out|starting|sleeping|building|network|unavailable/i;

export function isTransientError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '');
  return TRANSIENT_RE.test(msg);
}

/**
 * Thử lại lỗi tạm (Space khởi động, mạng chập chờn) với backoff tăng dần.
 * Lỗi khác (sai tham số, hết quota cố định) ném ngay. AbortError không bao giờ được thử lại.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { tries?: number; baseMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  const tries = Math.max(1, opts.tries ?? 3);
  const baseMs = opts.baseMs ?? 1500;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let last: unknown;
  for (let i = 1; i <= tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (e instanceof Error && e.name === 'AbortError') throw e;
      if (!isTransientError(e) || i === tries) throw e;
      // 429 là giới hạn tốc độ của Space công khai: chờ lâu hơn hẳn các lỗi khởi động.
      const msg = e instanceof Error ? e.message : String(e ?? '');
      await sleep(/429/.test(msg) ? baseMs * 4 * i : baseMs * i);
    }
  }
  throw last;
}

// ---------- khoảng lặng và cắt đoạn ----------

/**
 * Tìm khoảng lặng trong PCM mono. Ngưỡng là 25 dB dưới mức đoạn nói to (phân vị 90 của RMS theo khung),
 * kẹp trong [-60, -35] dBFS. Khoảng lặng ngắn hơn minSilenceSec bị bỏ.
 */
export function silenceSpans(
  pcm: Float32Array,
  sampleRate = 16000,
  opts: { frameMs?: number; minSilenceSec?: number } = {},
): Span[] {
  const frame = Math.max(1, Math.round((sampleRate * (opts.frameMs ?? 30)) / 1000));
  const minSilence = opts.minSilenceSec ?? 0.4;
  const frames = Math.floor(pcm.length / frame);
  if (frames === 0) return [];
  const db: number[] = new Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    const off = f * frame;
    for (let i = 0; i < frame; i++) sum += pcm[off + i] * pcm[off + i];
    db[f] = 20 * Math.log10(Math.sqrt(sum / frame) + 1e-12);
  }
  const sorted = [...db].sort((a, b) => a - b);
  const p90 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))];
  const threshold = Math.max(-60, Math.min(-35, p90 - 25));

  const out: Span[] = [];
  let runStart = -1;
  const flush = (endFrame: number) => {
    if (runStart < 0) return;
    const start = (runStart * frame) / sampleRate;
    const end = (endFrame * frame) / sampleRate;
    if (end - start >= minSilence) out.push({ start, end });
    runStart = -1;
  };
  for (let f = 0; f < frames; f++) {
    if (db[f] < threshold) {
      if (runStart < 0) runStart = f;
    } else {
      flush(f);
    }
  }
  flush(frames);
  return out;
}

/** Khung 30 ms nhỏ tiếng nhất trong [from, to]: điểm cắt an toàn khi không có khoảng lặng. */
function quietestPoint(pcm: Float32Array, from: number, to: number, sampleRate = 16000): number {
  const frame = Math.round(sampleRate * 0.03);
  let best = to;
  let bestEnergy = Infinity;
  for (let off = Math.floor(from * sampleRate); off + frame <= Math.min(pcm.length, to * sampleRate); off += frame) {
    let sum = 0;
    for (let i = 0; i < frame; i++) sum += pcm[off + i] * pcm[off + i];
    if (sum < bestEnergy) { bestEnergy = sum; best = (off + frame / 2) / sampleRate; }
  }
  return best;
}

/**
 * Chia [0, duration] thành các đoạn ≤ maxSec. Ưu tiên khoảng ngắt dài (≥ 0,6 giây, thường là hết câu),
 * rồi đến khoảng lặng gần giới hạn nhất, cuối cùng là chỗ nhỏ tiếng nhất (nếu có pcm).
 */
export function planSegments(
  duration: number,
  silences: Span[],
  opts: { minSec?: number; maxSec?: number; pcm?: Float32Array } = {},
): Span[] {
  const minSec = opts.minSec ?? 1;
  const maxSec = Math.max(minSec + 1, opts.maxSec ?? 10);
  if (!(duration > 0)) return [];
  const cuts = silences
    .map((s) => ({ at: (s.start + s.end) / 2, long: s.end - s.start >= 0.6 }))
    .filter((c) => c.at > 0 && c.at < duration)
    .sort((a, b) => a.at - b.at);
  const spans: Span[] = [];
  let cursor = 0;
  while (cursor < duration - 1e-6) {
    const limit = cursor + maxSec;
    const usable = cuts.filter((c) => c.at >= cursor + minSec && c.at <= limit && c.at < duration - minSec);
    // Lấy khoảng lặng dài GẦN GIỚI HẠN NHẤT (cuối danh sách vì usable đã sắp tăng dần),
    // để mỗi đoạn dài tối đa và số lần gọi Space ít nhất. Lấy khoảng đầu tiên sẽ tạo đoạn vụn.
    let end = [...usable].reverse().find((c) => c.long)?.at;
    if (end === undefined && limit >= duration) end = duration;
    end ??= usable[usable.length - 1]?.at;
    end ??= opts.pcm ? quietestPoint(opts.pcm, cursor + maxSec * 0.6, limit) : limit;
    spans.push({ start: cursor, end });
    cursor = end;
  }
  return spans;
}

/** Cắt khoảng lặng ở hai đầu đoạn để phụ đề hiện đúng lúc nói; bỏ đoạn gần như im lặng hoàn toàn. */
export function trimSpans(spans: Span[], silences: Span[]): Span[] {
  const out: Span[] = [];
  for (const span of spans) {
    let { start, end } = span;
    for (const s of silences) {
      if (s.start <= start + 0.05 && s.end > start) start = Math.max(start, s.end - 0.1);
      if (s.end >= end - 0.05 && s.start < end) end = Math.min(end, s.start + 0.2);
    }
    if (end - start >= 0.3) out.push({ start, end });
  }
  return out;
}

export function speechSegments(pcm: Float32Array, duration: number): Span[] {
  const silences = silenceSpans(pcm, 16000, { minSilenceSec: 0.25 });
  return trimSpans(planSegments(duration, silences, { pcm }), silences);
}

/** Chạy song song tối đa `limit` việc, giữ đúng thứ tự kết quả. Một việc lỗi thì không nhận việc mới. */
export async function mapPool<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const i = next++;
      try {
        out[i] = await fn(items[i], i);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Đóng gói PCM float mono thành WAV 16-bit. */
export function encodeWav16(pcm: Float32Array, sampleRate = 16000): Uint8Array {
  const dataLen = pcm.length * 2;
  const buf = new ArrayBuffer(44 + dataLen);
  const v = new DataView(buf);
  const writeStr = (off: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  v.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  writeStr(36, 'data');
  v.setUint32(40, dataLen, true);
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buf);
}

/** Lấy văn bản từ kết quả Space ASR (tuple [text, detected_language]). */
export function asrText(data: unknown[]): { text: string; language: string } {
  const text = typeof data?.[0] === 'string' ? data[0].replace(/\s+/g, ' ').trim() : '';
  const language = typeof data?.[1] === 'string' ? data[1].trim() : '';
  return { text, language };
}

// ---------- dịch theo lô ----------

export interface SourceLine { id: number; text: string }

export class TranslationParseError extends Error {}

export function chunkForTranslation(texts: string[], opts: { maxChars?: number; maxCues?: number } = {}): SourceLine[][] {
  const maxChars = Math.max(200, opts.maxChars ?? 1500);
  const maxCues = Math.max(1, opts.maxCues ?? 40);
  const chunks: SourceLine[][] = [];
  let current: SourceLine[] = [];
  let chars = 0;
  texts.forEach((text, i) => {
    const len = text.length;
    if (current.length > 0 && (chars + len > maxChars || current.length >= maxCues)) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push({ id: i + 1, text });
    chars += len;
  });
  if (current.length > 0) chunks.push(current);
  return chunks;
}

const LANGUAGE_NAMES: Record<string, string> = {
  vi: 'tiếng Việt', en: 'tiếng Anh', zh: 'tiếng Trung', ja: 'tiếng Nhật', ko: 'tiếng Hàn', th: 'tiếng Thái',
  fr: 'tiếng Pháp', de: 'tiếng Đức', es: 'tiếng Tây Ban Nha', ru: 'tiếng Nga', id: 'tiếng Indonesia',
};
const languageName = (code: string) => (LANGUAGE_NAMES[code] ? `${LANGUAGE_NAMES[code]} (${code})` : `"${code}"`);

export interface ContextLine { src: string; text: string }

export function buildTranslationPrompt(lines: SourceLine[], sourceCode: string, targetCode: string, context: ContextLine[] = []): string {
  const source = sourceCode === 'auto' ? 'ngôn ngữ gốc (tự nhận diện)' : languageName(sourceCode);
  return [
    `Dịch từng câu phụ đề sau từ ${source} sang ${languageName(targetCode)}, tự nhiên như lời thoại và ngắn gọn để đọc kịp trên màn hình.`,
    'Đọc cả đoạn trước khi dịch. Giữ tên riêng, thuật ngữ và cách xưng hô nhất quán. Câu gốc do máy nghe nên có thể sai chữ đồng âm: hãy hiểu theo ngữ cảnh.',
    ...(targetCode === 'vi' && sourceCode !== 'en' ? ['Tên người, địa danh tiếng Trung viết theo âm Hán Việt.'] : []),
    'Giữ nguyên số id. Không gộp, không bỏ, không thêm câu. Không giải thích.',
    'Chỉ trả về một mảng JSON, mỗi phần tử có dạng {"id": <số>, "text": "<bản dịch>"}.',
    ...(context.length ? ['', 'Ngữ cảnh đã dịch ngay trước đó (chỉ tham khảo, không dịch lại):', JSON.stringify(context)] : []),
    '',
    'Câu cần dịch:',
    JSON.stringify(lines.map((l) => ({ id: l.id, src: l.text }))),
  ].join('\n');
}

/**
 * Dịch theo lô, kèm vài câu trước làm ngữ cảnh. Lô hỏng được thử lại, sau đó chia đôi.
 * Bản dịch còn sót chữ Hán/Kana (khi đích không dùng chữ đó) cũng bị coi là hỏng, trừ khi chỉ còn một câu.
 */
const FOREIGN_SCRIPT = /[\u3040-\u30ff\u3400-\u9fff]/;

/**
 * Dịch theo lô, kèm vài câu trước làm ngữ cảnh.
 *  - JSON hỏng hoặc thiếu id: thử lại một lần, vẫn hỏng thì chia đôi lô.
 *  - Còn sót chữ gốc: thử lại cả lô một lần. Nếu vẫn sót, chỉ dịch lại riêng câu đó
 *    (không kéo cả lô xuống từng câu, tránh tốn lượt gọi khi chỉ có một tên riêng).
 *  - Một câu lỗi hoàn toàn: giữ câu gốc, không dừng cả video. Gọi onLineFailed để báo.
 */
export async function translateLines(
  texts: string[],
  sourceCode: string,
  targetCode: string,
  chat: (prompt: string) => Promise<string>,
  onProgress?: (done: number, total: number) => void,
  onLineFailed?: (index: number, text: string) => void,
): Promise<string[]> {
  const out: string[] = new Array(texts.length);
  let done = 0;
  const checkScript = !['zh', 'ja'].includes(targetCode);

  const run = async (lines: SourceLine[]): Promise<void> => {
    const first = lines[0].id - 1;
    const from = Math.max(0, first - 4);
    const context = texts.slice(from, first).map((src, i) => ({ src, text: out[from + i] }));
    const prompt = buildTranslationPrompt(lines, sourceCode, targetCode, context);

    for (let attempt = 1; attempt <= 2; attempt++) {
      let map: Map<number, string>;
      try {
        map = parseTranslationReply(await chat(prompt), lines.map((l) => l.id));
      } catch (e) {
        if (!(e instanceof TranslationParseError)) throw e;
        continue;
      }
      const foreign = checkScript
        ? lines.filter((l) => FOREIGN_SCRIPT.test(map.get(l.id)!)).map((l) => l.id)
        : [];
      if (foreign.length > 0 && attempt === 1) continue; // thử lại cả lô một lần

      // Lần cuối: nhận phần đã sạch. Câu còn sót chữ gốc sẽ được dịch riêng (nếu lô có nhiều câu).
      const alone: SourceLine[] = [];
      for (const l of lines) {
        if (lines.length > 1 && foreign.includes(l.id)) alone.push(l);
        else out[l.id - 1] = map.get(l.id)!;
      }
      done += lines.length - alone.length;
      onProgress?.(done, texts.length);
      for (const l of alone) await run([l]);
      return;
    }

    if (lines.length > 1) {
      const half = Math.ceil(lines.length / 2);
      await run(lines.slice(0, half));
      await run(lines.slice(half));
      return;
    }

    // Một câu vẫn lỗi: giữ nguyên câu gốc để không làm hỏng cả video, và báo lại.
    const idx = lines[0].id - 1;
    out[idx] = texts[idx];
    onLineFailed?.(idx, texts[idx]);
    done += 1;
    onProgress?.(done, texts.length);
  };

  for (const chunk of chunkForTranslation(texts, { maxCues: 30 })) await run(chunk);
  return out;
}

/** Bỏ khối suy luận <think>...</think>, kể cả khối chưa đóng. */
export function stripThink(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<think>[\s\S]*$/i, '').trim();
}

/** Đọc mảng JSON trong phản hồi. Ném TranslationParseError nếu thiếu id hoặc bản dịch rỗng. */
export function parseTranslationReply(reply: string, expectedIds: number[]): Map<number, string> {
  const match = stripThink(reply).match(/\[[\s\S]*\]/);
  if (!match) throw new TranslationParseError('Phản hồi không có mảng JSON');
  let arr: unknown;
  try {
    arr = JSON.parse(match[0]);
  } catch {
    throw new TranslationParseError('JSON dịch không đọc được');
  }
  if (!Array.isArray(arr)) throw new TranslationParseError('Phản hồi không phải mảng');
  const out = new Map<number, string>();
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const id = Number((item as { id?: unknown }).id);
    const text = String((item as { text?: unknown }).text ?? '').replace(/\s+/g, ' ').trim();
    if (Number.isInteger(id) && text.length > 0) out.set(id, text);
  }
  const missing = expectedIds.filter((id) => !out.has(id));
  if (missing.length > 0) throw new TranslationParseError(`Thiếu bản dịch cho id: ${missing.join(', ')}`);
  return out;
}

/** Mã ngôn ngữ mà Qwen3-ASR nhận. Mã khác thì dùng auto để model tự nhận diện. */
export const QWEN_ASR_LANGUAGES = ['auto', 'zh', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'ar', 'it', 'ru', 'pt'] as const;
export function qwenAsrLanguage(code: string): string {
  return (QWEN_ASR_LANGUAGES as readonly string[]).includes(code) ? code : 'auto';
}
