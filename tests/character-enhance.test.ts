import { check } from './assert.ts';
import { enhanceCharacterDescription, geminiKeys, ENHANCE_MODEL } from '../lib/character/enhance-gemini.ts';
import {
  buildCharacterPrompt,
  buildEnrichedPrompt,
  MAX_ENRICHED,
  MAX_FINAL_PROMPT,
  sanitizeEnrichedDescription,
} from '../lib/character/neutral-prompt.ts';

const ORIG = 'Young female swordswoman, black hair tied high, deep blue hooded robe';
const GOOD = 'Young female swordswoman with black hair tied high in a tight bun, deep blue hooded robe of heavy wool, dark leather gloves, slender build, sharp dark eyes and a narrow chin.';

/** fetch giả: trả lần lượt các phản hồi, ghi lại khoá đã dùng. */
function fakeFetch(responses: Array<{ status: number; body?: unknown }>) {
  const keys: string[] = [];
  const urls: string[] = [];
  let i = 0;
  const fn = (async (url: string, init?: RequestInit) => {
    urls.push(String(url));
    keys.push(String((init?.headers as Record<string, string>)['x-goog-api-key']));
    const r = responses[Math.min(i++, responses.length - 1)];
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status, headers: { 'Content-Type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { fn, keys, urls };
}
const ok = (text: string) => ({ status: 200, body: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] } });

export async function runCharacterEnhanceTests() {
  console.log('\n--- Testing Gemini Character Enhancement ---');

  // 1) Kiểm tra đầu ra của model
  check(sanitizeEnrichedDescription(GOOD, ORIG) !== null, 'mô tả tốt phải được nhận');
  check(sanitizeEnrichedDescription('Mô tả: ' + GOOD, ORIG)?.startsWith('Young female') === true, 'phải bỏ tiền tố "Mô tả:"');
  check(sanitizeEnrichedDescription(GOOD.replace('wool', 'wool, no sleeves'), ORIG) === null, 'phủ định phải bị loại');
  check(sanitizeEnrichedDescription(GOOD + ' Standing in a forest at sunset.', ORIG) === null, 'cảnh nền phải bị loại');
  check(sanitizeEnrichedDescription(GOOD + ' She smiles warmly.', ORIG) === null, 'biểu cảm phải bị loại');
  check(sanitizeEnrichedDescription(GOOD + ' Sexy and revealing.', ORIG) === null, 'nội dung gợi dục phải bị loại');
  check(sanitizeEnrichedDescription('Too short.', ORIG) === null, 'mô tả quá ngắn phải bị loại');
  check(sanitizeEnrichedDescription('x'.repeat(MAX_ENRICHED + 1), ORIG) === null, 'mô tả quá dài phải bị loại');
  check(sanitizeEnrichedDescription('A tall knight in silver armour, a long red cape, a steel helmet with a visor, black boots, a broad belt and a sword at the hip.', ORIG) === null,
    'model không giữ chi tiết gốc (tóc đen, áo choàng xanh) thì phải bị loại');
  check(sanitizeEnrichedDescription('Một nữ kiếm khách trẻ, tóc đen buộc cao, áo choàng xanh đậm, găng tay da, dáng người mảnh khảnh, ánh mắt sắc.', 'Nữ kiếm khách trẻ, tóc đen buộc cao, áo choàng xanh đậm') !== null,
    'mô tả gốc tiếng Việt không kiểm tra từ khoá (model có thể dịch sang tiếng Anh)');
  console.log('✓ Kiểm tra đầu ra: phủ định, nền, biểu cảm, gợi dục, độ dài, giữ chi tiết gốc');

  // 2) Thiếu khoá: không gọi mạng, dùng mô tả gốc
  const none = await enhanceCharacterDescription({ description: ORIG, framing: 'portrait', env: {}, fetchImpl: (() => { throw new Error('không được gọi mạng'); }) as unknown as typeof fetch });
  check(none.source === 'template' && none.description === ORIG, 'thiếu khoá phải dùng mô tả gốc');
  console.log('✓ Thiếu GEMINI_API_KEY: dùng mô tả gốc, không gọi mạng');

  // 3) Khoá: tách theo dấu phẩy / xuống dòng, bỏ trống và trùng
  check(geminiKeys({ GEMINI_API_KEY: ' a ,b\n\na, c ' }).join('|') === 'a|b|c', 'phải tách và làm sạch danh sách khoá');
  console.log('✓ Tách danh sách khoá');

  // 4) Thành công: đúng model, đúng khoá trong header, trả mô tả đã làm giàu
  const f1 = fakeFetch([ok(GOOD)]);
  const r1 = await enhanceCharacterDescription({ description: ORIG, framing: 'full', env: { GEMINI_API_KEY: 'key-1' }, fetchImpl: f1.fn });
  check(r1.source === 'gemini' && r1.description === GOOD, 'phải trả mô tả Gemini khi hợp lệ');
  check(f1.urls[0].includes(`models/${ENHANCE_MODEL}:generateContent`) && ENHANCE_MODEL === 'gemini-3.5-flash', 'phải gọi đúng gemini-3.5-flash');
  check(!JSON.stringify(r1).includes('key-1'), 'khoá API không được lộ trong kết quả');
  console.log('✓ Gọi đúng gemini-3.5-flash, khoá không lộ ra kết quả');

  // 5) Hết quota khoá 1 thì xoay sang khoá 2
  const f2 = fakeFetch([{ status: 429, body: { error: { message: 'quota' } } }, ok(GOOD)]);
  const r2 = await enhanceCharacterDescription({ description: ORIG, framing: 'portrait', env: { GEMINI_API_KEY: 'k1,k2' }, fetchImpl: f2.fn });
  check(r2.source === 'gemini' && f2.keys.join('|') === 'k1|k2', 'hết quota phải xoay sang khoá kế tiếp');
  console.log('✓ Hết quota: xoay sang khoá kế tiếp');

  // 6) Lỗi khác (không phải quota): dừng và dùng mô tả gốc, không thử khoá khác
  const f3 = fakeFetch([{ status: 500, body: {} }, ok(GOOD)]);
  const r3 = await enhanceCharacterDescription({ description: ORIG, framing: 'portrait', env: { GEMINI_API_KEY: 'k1,k2' }, fetchImpl: f3.fn });
  check(r3.source === 'template' && f3.keys.length === 1, 'lỗi không phải quota phải dừng và dùng mô tả gốc');
  console.log('✓ Lỗi khác quota: dùng mô tả gốc');

  // 7) Đầu ra không đạt kiểm tra: dùng mô tả gốc
  const f4 = fakeFetch([ok('A woman with no hat, smiling, in a forest background.')]);
  const r4 = await enhanceCharacterDescription({ description: ORIG, framing: 'portrait', env: { GEMINI_API_KEY: 'k1' }, fetchImpl: f4.fn });
  check(r4.source === 'template' && r4.description === ORIG, 'đầu ra không đạt phải dùng mô tả gốc');
  console.log('✓ Đầu ra không đạt: dùng mô tả gốc');

  // 8) Mô tả đã làm giàu vẫn nằm trong giới hạn prompt cuối
  const longest = ('Young female swordswoman with black hair, deep blue robe, dark gloves, slender build. ').repeat(20).slice(0, MAX_ENRICHED);
  check(longest.length === MAX_ENRICHED, 'chuỗi kiểm tra phải đúng độ dài tối đa');
  for (const f of ['portrait', 'full', 'sheet'] as const) {
    const built = buildEnrichedPrompt({ description: longest, framing: f });
    check(built.ok && built.prompt.length <= MAX_FINAL_PROMPT, `mô tả làm giàu dài nhất (${f}) phải vừa giới hạn prompt`);
  }
  check(buildEnrichedPrompt({ description: longest + 'x', framing: 'full' }).ok === false, 'mô tả làm giàu vượt MAX_ENRICHED phải bị từ chối');
  check(buildEnrichedPrompt({ description: GOOD + ' sexy', framing: 'full' }).ok === false, 'mô tả làm giàu có nội dung gợi dục phải bị chặn');
  // mô tả làm giàu dài hơn giới hạn người dùng vẫn phải đi qua được (đây là lỗi đã sửa)
  check(buildCharacterPrompt({ description: longest, framing: 'full' }).ok === false, 'giới hạn người dùng vẫn giữ nguyên (400)');
  check(buildEnrichedPrompt({ description: longest, framing: 'full' }).ok === true, 'mô tả làm giàu 520 ký tự phải được dựng');
  console.log('✓ Prompt cuối với mô tả làm giàu nằm trong giới hạn');
}
