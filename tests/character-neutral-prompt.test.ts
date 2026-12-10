import { check } from './assert.ts';
import {
  buildCharacterPrompt,
  CHARACTER_FRAMINGS,
  CHARACTER_IDEAS,
  MAX_DESCRIPTION,
  MAX_FINAL_PROMPT,
  NEUTRAL_BACKDROP,
  NEUTRAL_EXPRESSION,
  type CharacterFraming,
} from '../lib/character/neutral-prompt.ts';

const DESC = 'Young female swordswoman, black hair tied high, deep blue hooded robe, leather gloves';

export function runCharacterPromptTests() {
  console.log('\n--- Testing Neutral Character Prompt ---');

  const framings: CharacterFraming[] = ['portrait', 'full', 'sheet'];

  // 1) Mỗi khung trả đúng tỉ lệ đã khai báo và có ràng buộc nền + biểu cảm trung tính
  for (const f of framings) {
    const r = buildCharacterPrompt({ description: DESC, framing: f });
    check(r.ok === true, `khung ${f} phải dựng được prompt`);
    if (!r.ok) continue;
    const spec = CHARACTER_FRAMINGS.find((x) => x.value === f)!;
    check(r.aspectRatio === spec.aspect, `khung ${f} sai tỉ lệ`);
    check(r.prompt.includes(NEUTRAL_EXPRESSION), `khung ${f} thiếu biểu cảm bình thản`);
    check(r.prompt.includes(NEUTRAL_BACKDROP), `khung ${f} thiếu nền xám trung tính`);
    check(r.prompt.length <= MAX_FINAL_PROMPT, `khung ${f} vượt giới hạn prompt`);
    check(!/\b(not|without|avoid|never)\b/i.test(r.prompt), `khung ${f} dùng phủ định, FLUX dễ bỏ qua`);
    check(!/\badult\b/i.test(r.prompt), `khung ${f} không được ép tuổi người lớn`);
  }
  console.log('✓ Ba khung đúng tỉ lệ, có nền xám và biểu cảm bình thản');

  // 2) Mô tả người dùng đứng đầu prompt, ràng buộc đứng sau
  const pf = buildCharacterPrompt({ description: DESC, framing: 'portrait' });
  check(pf.ok && pf.prompt.startsWith(DESC), 'mô tả nhân vật phải đứng đầu prompt');
  console.log('✓ Mô tả nhân vật đứng đầu, ràng buộc đứng sau');

  // 3) Khung 3 góc nói rõ ba góc và không nói "một nhân vật"
  const sheet = buildCharacterPrompt({ description: DESC, framing: 'sheet' });
  check(sheet.ok && /front view, side profile view and back view/.test(sheet.prompt), 'khung 3 góc thiếu đủ 3 góc');
  check(sheet.ok && /the subject alone/.test(sheet.prompt) && !/the figure alone/.test(sheet.prompt), 'khung 3 góc không được mô tả một nhân vật');
  console.log('✓ Khung 3 góc mô tả đủ 3 góc, không mâu thuẫn số lượng');

  // 4) Làm sạch đầu vào: khoảng trắng, xuống dòng, dấu ngoặc kép
  const messy = buildCharacterPrompt({ description: '  "Ông   lão\nđeo  kính"  tròn, áo len xám  ', framing: 'portrait' });
  check(messy.ok && messy.prompt.startsWith('Ông lão đeo kính tròn, áo len xám,'), 'phải làm sạch khoảng trắng và dấu ngoặc');
  console.log('✓ Làm sạch khoảng trắng, xuống dòng và dấu ngoặc');

  // 5) Từ chối khi quá ngắn, quá dài, hoặc khung lạ
  check(buildCharacterPrompt({ description: 'ngắn', framing: 'portrait' }).ok === false, 'mô tả quá ngắn phải bị từ chối');
  check(buildCharacterPrompt({ description: 'a'.repeat(MAX_DESCRIPTION + 1), framing: 'portrait' }).ok === false, 'mô tả quá dài phải bị từ chối');
  check(buildCharacterPrompt({ description: DESC, framing: 'top' as CharacterFraming }).ok === false, 'khung lạ phải bị từ chối');
  console.log('✓ Từ chối mô tả quá ngắn, quá dài, khung không hợp lệ');

  // 6) Chặn nội dung gợi dục, cả tiếng Anh lẫn tiếng Việt (kể cả từ có dấu như "đùi")
  for (const bad of ['nude woman in a forest', 'sexy outfit, tall', 'cô gái đùi trần', 'mặc nội y màu đỏ', 'young man with ngực trần']) {
    check(buildCharacterPrompt({ description: bad, framing: 'full' }).ok === false, `phải chặn: ${bad}`);
  }
  check(buildCharacterPrompt({ description: 'Người đàn ông hip-hop, áo hoodie xám, mũ lưỡi trai', framing: 'full' }).ok === true,
    'từ "hip-hop" không được bị chặn nhầm');
  console.log('✓ Chặn nội dung gợi dục tiếng Anh và tiếng Việt');

  // 7) Cảnh báo khi mô tả đòi nền hoặc biểu cảm khác (không từ chối)
  const conflict = buildCharacterPrompt({ description: 'Ông lão cười lớn trong rừng tối, áo nâu', framing: 'portrait' });
  check(conflict.ok && conflict.warnings.length === 1, 'mô tả có nền/biểu cảm khác phải có cảnh báo');
  const clean = buildCharacterPrompt({ description: DESC, framing: 'portrait' });
  check(clean.ok && clean.warnings.length === 0, 'mô tả sạch không được có cảnh báo');
  console.log('✓ Cảnh báo đúng khi xung đột nền / biểu cảm');

  // 8) Gợi ý nhanh đều dựng được prompt
  for (const idea of CHARACTER_IDEAS) {
    check(buildCharacterPrompt({ description: idea.en, framing: 'portrait' }).ok, `gợi ý không dựng được: ${idea.en}`);
  }
  console.log('✓ Các gợi ý nhanh đều dựng được prompt');
}
