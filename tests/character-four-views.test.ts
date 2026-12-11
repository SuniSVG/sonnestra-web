import { check } from './assert.ts';
import { VIEWS, VIEW_ASPECT, buildViewPrompt, expressionWarning, PRIMARY_VIEW, REFERENCE_LOCK, type ViewId } from '../lib/character/four-views.ts';
import { NEUTRAL_BACKDROP, NEUTRAL_EXPRESSION } from '../lib/character/neutral-prompt.ts';

const DESC = 'Young female swordswoman, black hair tied high, deep blue hooded robe, leather gloves';

function testFourViews() {
  console.log('  • bốn góc: đủ bốn, đúng thứ tự, đều toàn thân 9:16');
  check(VIEWS.length === 4, 'phải có đúng bốn góc');
  check(JSON.stringify(VIEWS) === JSON.stringify(['front', 'left', 'back', 'right']), 'thứ tự: chính diện, trái, sau, phải');
  check(PRIMARY_VIEW === 'front', 'góc chính diện là góc tạo trước làm tham chiếu');
  check(VIEW_ASPECT === '9:16', 'mọi góc dùng tỉ lệ 9:16');

  const prompts = new Map<ViewId, string>();
  for (const view of VIEWS) {
    const r = buildViewPrompt({ description: DESC, view, hasReference: false });
    check(r.ok, `góc ${view} phải dựng được prompt`);
    if (!r.ok) continue;
    check(r.aspectRatio === '9:16', `góc ${view} sai tỉ lệ`);
    check(r.prompt.startsWith(DESC), `góc ${view}: mô tả nhân vật phải đứng đầu`);
    check(r.prompt.includes(NEUTRAL_BACKDROP), `góc ${view} thiếu nền xám trung tính`);
    check(r.prompt.length <= 1800, `góc ${view} vượt 1800 ký tự`);
    check(!/\b(not|without|avoid|never)\b/i.test(r.prompt), `góc ${view} có từ phủ định`);
    prompts.set(view, r.prompt);
  }
  check(prompts.get('front')!.includes('front view'), 'góc chính diện mô tả đúng hướng');
  check(prompts.get('left')!.includes('left side profile'), 'góc trái mô tả nghiêng trái');
  check(prompts.get('right')!.includes('right side profile'), 'góc phải mô tả nghiêng phải');
  check(prompts.get('back')!.includes('back view'), 'góc sau lưng mô tả đúng');
  // Các góc phải khác nhau thật sự, không chỉ đổi một chữ
  const uniq = new Set(prompts.values());
  check(uniq.size === 4, 'bốn prompt phải khác nhau');
}

function testExpressionRules() {
  console.log('  • biểu cảm: mặt bình thản, góc sau lưng không mô tả mặt');
  const front = buildViewPrompt({ description: DESC, view: 'front', hasReference: false });
  check(front.ok && front.prompt.includes(NEUTRAL_EXPRESSION), 'góc chính diện có biểu cảm bình thản đầy đủ');
  for (const view of ['left', 'right'] as ViewId[]) {
    const r = buildViewPrompt({ description: DESC, view, hasReference: false });
    check(r.ok && r.prompt.includes('resting neutral face in profile'), `góc ${view} có mặt bình thản khi nghiêng`);
  }
  const back = buildViewPrompt({ description: DESC, view: 'back', hasReference: false });
  check(back.ok && back.prompt.includes('face hidden from the camera'), 'góc sau lưng ghi rõ mặt bị khuất');
  check(back.ok && !back.prompt.includes('resting neutral face'), 'góc sau lưng không mô tả khuôn mặt');
}

function testReference() {
  console.log('  • tham chiếu: khoá nhận dạng khi có ảnh');
  const without = buildViewPrompt({ description: DESC, view: 'left', hasReference: false });
  const withRef = buildViewPrompt({ description: DESC, view: 'left', hasReference: true });
  check(without.ok && !without.prompt.includes(REFERENCE_LOCK), 'không có tham chiếu thì không thêm khoá');
  check(withRef.ok && withRef.prompt.includes(REFERENCE_LOCK), 'có tham chiếu thì thêm khoá nhận dạng');
  check(withRef.ok && withRef.prompt.indexOf(REFERENCE_LOCK) < withRef.prompt.lastIndexOf('high detail'), 'khoá đặt trước phần hoàn thiện');
}

function testInputs() {
  console.log('  • kiểm tra đầu vào: độ dài, nội dung gợi dục, góc sai');
  const short = buildViewPrompt({ description: 'ngắn', view: 'front', hasReference: false });
  check(!short.ok, 'mô tả dưới 10 ký tự bị từ chối');
  const long = buildViewPrompt({ description: 'a'.repeat(401), view: 'front', hasReference: false });
  check(!long.ok, 'mô tả trên 400 ký tự bị từ chối');
  const sexy = buildViewPrompt({ description: 'sexy woman in a tight dress, long hair and blue eyes', view: 'front', hasReference: false });
  check(!sexy.ok, 'nội dung gợi dục bị chặn');
  const hipHop = buildViewPrompt({ description: 'hip-hop dancer in a red tracksuit with short black hair', view: 'front', hasReference: false });
  check(hipHop.ok, '"hip-hop" không bị chặn nhầm');
  const enrichedLong = buildViewPrompt({ description: 'a'.repeat(450) + ' knight armour', view: 'front', hasReference: false, enriched: true });
  check(enrichedLong.ok, 'mô tả đã làm giàu tới 520 ký tự được chấp nhận');
  const tooLongEnriched = buildViewPrompt({ description: 'a'.repeat(521), view: 'front', hasReference: false, enriched: true });
  check(!tooLongEnriched.ok, 'mô tả đã làm giàu quá 520 ký tự bị từ chối');
  const bad = buildViewPrompt({ description: DESC, view: 'top' as ViewId, hasReference: false });
  check(!bad.ok, 'góc không tồn tại bị từ chối');
  const messy = buildViewPrompt({ description: '  "Knight"\n\nin  armour  ', view: 'front', hasReference: false });
  check(messy.ok && messy.prompt.startsWith('Knight in armour,'), 'làm sạch khoảng trắng và dấu ngoặc');
}

function testExpressionWarning() {
  console.log('  • nhắc nhở: cảnh báo khi mô tả có biểu cảm');
  check(expressionWarning(DESC) === null, 'mô tả không có biểu cảm thì không cảnh báo');
  check(expressionWarning('Cô gái đang cười rạng rỡ, áo dài trắng') !== null, 'tiếng Việt "cười" được cảnh báo');
  check(expressionWarning('Old man who is smiling warmly, grey coat') !== null, 'tiếng Anh "smiling" được cảnh báo');
  check(expressionWarning('Girl with an angry frown and red hair') !== null, '"angry", "frown" được cảnh báo');
  check(expressionWarning('Vui vẻ, đeo kính tròn') !== null, '"vui" được cảnh báo');
  check(expressionWarning('Woman with a happy-looking jacket of gold') !== null, '"happy" được cảnh báo');
  check(expressionWarning('Knight with a sword and shield, scarred face') === null, 'mô tả trang phục không bị cảnh báo nhầm');
}

export function runCharacterFourViewsTests() {
  console.log('\n🧪 Tạo nhân vật: bốn góc');
  testFourViews();
  testExpressionRules();
  testReference();
  testInputs();
  testExpressionWarning();
}
