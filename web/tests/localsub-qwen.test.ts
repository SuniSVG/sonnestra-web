import { check } from './assert.ts';
import {
  asrText,
  buildTranslationPrompt,
  chunkForTranslation,
  encodeWav16,
  parseTranslationReply,
  planSegments,
  qwenAsrLanguage,
  silenceSpans,
  speechSegments,
  mapPool,
  translateLines,
  stripThink,
  TranslationParseError,
  withRetry,
} from '../lib/localsub/qwen/pure.ts';
import { filterAndBuildCues } from '../lib/localsub/hallucination-filter.ts';

export async function runLocalsubQwenTests() {
  console.log('\n--- Testing LocalSub Qwen (ASR, dịch, thử lại) ---');

  // Thử lại
  let calls = 0;
  const v = await withRetry(
    async () => {
      calls++;
      if (calls < 3) throw new Error('503 Service Unavailable');
      return 'ok';
    },
    { tries: 3, baseMs: 0, sleep: async () => {} },
  );
  check(v === 'ok' && calls === 3, 'Lỗi tạm 503 phải được thử lại đến khi thành công');
  let fatal = 0;
  let thrown = '';
  try {
    await withRetry(async () => { fatal++; throw new Error('400 bad request'); }, { tries: 3, baseMs: 0, sleep: async () => {} });
  } catch (e) { thrown = (e as Error).message; }
  check(fatal === 1 && thrown.includes('400'), 'Lỗi không tạm thời phải ném ngay, không thử lại');
  let aborts = 0;
  const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
  try { await withRetry(async () => { aborts++; throw abort; }, { tries: 3, baseMs: 0, sleep: async () => {} }); } catch { /* ném ra */ }
  check(aborts === 1, 'AbortError không được thử lại');
  let exhausted = 0;
  try { await withRetry(async () => { exhausted++; throw new Error('Failed to fetch'); }, { tries: 3, baseMs: 0, sleep: async () => {} }); } catch { /* hết lượt */ }
  check(exhausted === 3, 'Lỗi tạm hết lượt thì thử đúng số lần tối đa');
  console.log('✓ Thử lại đúng: lỗi tạm thử lại, lỗi thường và AbortError ném ngay');

  // Khoảng lặng và cắt đoạn (16 kHz)
  const sr = 16000;
  const pcm = new Float32Array(sr * 6);
  for (let i = 0; i < sr * 6; i++) {
    const inSilence = i >= sr * 2 && i < sr * 4;
    pcm[i] = inSilence ? 0 : 0.3 * Math.sin((2 * Math.PI * 440 * i) / sr);
  }
  const sil = silenceSpans(pcm, sr);
  check(sil.length === 1 && Math.abs(sil[0].start - 2) < 0.1 && Math.abs(sil[0].end - 4) < 0.1, 'Phải tìm đúng khoảng lặng 2-4 giây');
  const spans = planSegments(6, sil, { maxSec: 4 });
  check(spans.length === 2 && spans.every((s) => s.end - s.start <= 4), 'Đoạn không được dài quá giới hạn, cắt tại khoảng lặng');
  check(planSegments(0, []).length === 0, 'Thời lượng 0 không có đoạn nào');
  console.log('✓ Tìm khoảng lặng và cắt đoạn đúng');

  // WAV
  const wav = encodeWav16(new Float32Array([0, 0.5, -0.5, 2, -2]), sr);
  const dv = new DataView(wav.buffer);
  const tag = String.fromCharCode(...wav.slice(0, 4));
  check(tag === 'RIFF' && wav.length === 44 + 10, 'WAV phải có header RIFF và 5 mẫu 16-bit');
  check(dv.getUint32(24, true) === sr && dv.getUint16(34, true) === 16, 'WAV phải ghi đúng tần số và 16 bit');
  check(dv.getInt16(44 + 6, true) === 32767 && dv.getInt16(44 + 8, true) === -32768, 'Mẫu vượt biên bị kẹp đúng');
  console.log('✓ Đóng gói WAV đúng');

  // ASR text và ngôn ngữ
  check(asrText(['  你好   世界 ', 'zh']).text === '你好 世界', 'Văn bản ASR phải được làm gọn');
  check(asrText([]).text === '', 'Kết quả rỗng không gây lỗi');
  check(qwenAsrLanguage('vi') === 'auto' && qwenAsrLanguage('zh') === 'zh', 'Ngôn ngữ ngoài danh sách của Qwen dùng auto');
  console.log('✓ Đọc kết quả ASR và chọn ngôn ngữ đúng');

  // Dịch theo lô và đọc JSON
  const texts = Array.from({ length: 5 }, (_, i) => `câu ${i + 1}`);
  const chunks = chunkForTranslation(texts, { maxChars: 200, maxCues: 2 });
  check(chunks.map((c) => c.map((l) => l.id)).join('|') === '1,2|3,4|5', 'Chia lô theo số câu, id liên tục');
  const prompt = buildTranslationPrompt(chunks[0], 'zh', 'vi');
  check(prompt.includes('"id":1') && prompt.includes('zh') && prompt.includes('vi'), 'Prompt có id và mã ngôn ngữ');
  const map = parseTranslationReply('```json\n[{"id":1,"text":"Xin chào"},{"id":2,"text":" Cảm  ơn "}]\n```', [1, 2]);
  check(map.get(1) === 'Xin chào' && map.get(2) === 'Cảm ơn', 'Đọc JSON trong khối markdown, gọn khoảng trắng');
  let parseErr = false;
  try { parseTranslationReply('[{"id":1,"text":"a"}]', [1, 2]); } catch (e) { parseErr = e instanceof TranslationParseError; }
  check(parseErr, 'Thiếu id phải ném TranslationParseError để thử lại lô');
  check(stripThink('<think>nghĩ [x]</think>[{"id":1,"text":"a"}]') === '[{"id":1,"text":"a"}]', 'Bỏ khối suy luận trước khi đọc JSON');
  console.log('✓ Chia lô và đọc bản dịch đúng');

  // Đoạn nói: bỏ im lặng, cắt khi không có khoảng lặng
  const speech = speechSegments(pcm, 6);
  check(speech.length === 2 && speech[0].end < 2.4 && speech[1].start > 3.7, 'Mốc phụ đề không được gồm khoảng im lặng');
  check(speechSegments(new Float32Array(sr * 3), 3).length === 0, 'Âm thanh im lặng không gửi lên Space');
  check(planSegments(25, []).every((s) => s.end - s.start <= 10), 'Không có khoảng lặng vẫn giữ tối đa 10 giây');
  check((await mapPool([3, 1, 2], 2, async (n) => n * 2)).join() === '6,2,4', 'Song song phải giữ thứ tự');

  // Lô lỗi được chia đôi
  const out = await translateLines(['a', 'b'], 'en', 'vi', async (p) => {
    const lines = JSON.parse(p.slice(p.lastIndexOf('\n') + 1)) as { id: number; src: string }[];
    return lines.length > 1 ? 'hỏng' : JSON.stringify(lines.map((l) => ({ id: l.id, text: l.src.toUpperCase() })));
  });
  check(out.join() === 'A,B', 'Lô hỏng phải được chia nhỏ để dịch tiếp');

  // Câu tiếng Trung dài phải được tách
  const zh = filterAndBuildCues([{ timestamp: [0, 8], text: '我们今天要去北京看望一位很久没有见面的老朋友然后一起吃饭聊天到很晚才回家' }], 8).cues;
  check(zh.length > 1 && zh.every((c) => c.text.length <= 30), 'Câu tiếng Trung dài phải tách thành nhiều phụ đề');
  console.log('✓ Đoạn nói, dịch chia lô và tách câu tiếng Trung đúng');
}
