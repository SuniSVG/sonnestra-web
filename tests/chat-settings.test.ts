import { check } from './assert.ts';
import {
  CHAT_DEFAULTS,
  DEFAULT_SYSTEM_PROMPT,
  MAX_SYSTEM_PROMPT_CHARS,
  chatSettingsPatchSchema,
  cleanSystemPrompt,
  effectiveSystemPrompt,
  mergeSettings,
  normalizeSettings,
} from '../lib/chat/settings-core.ts';
import { estimateTokens } from '../lib/chat/tokenCounter.ts';

function testDefaults() {
  console.log('  • giá trị mặc định');
  check(effectiveSystemPrompt('') === DEFAULT_SYSTEM_PROMPT, 'để trống thì dùng chỉ dẫn mặc định');
  check(effectiveSystemPrompt('   \n  ') === DEFAULT_SYSTEM_PROMPT, 'toàn khoảng trắng cũng là để trống');
  check(effectiveSystemPrompt(undefined) === DEFAULT_SYSTEM_PROMPT, 'thiếu dữ liệu thì dùng mặc định');
  check(!DEFAULT_SYSTEM_PROMPT.includes('MiniCPM'), 'chỉ dẫn mặc định không nêu tên model nền');
  check(normalizeSettings(null).temperature === CHAT_DEFAULTS.temperature, 'không có dòng DB thì nhận mặc định');
}

function testCleaning() {
  console.log('  • làm sạch chỉ dẫn');
  check(cleanSystemPrompt('a\u0000b\u0007c') === 'abc', 'bỏ ký tự điều khiển');
  check(cleanSystemPrompt('dòng 1\r\ndòng 2') === 'dòng 1\ndòng 2', 'chuẩn hóa xuống dòng');
  check(cleanSystemPrompt(42) === '', 'kiểu không phải chuỗi thì thành rỗng');
  const long = 'x'.repeat(MAX_SYSTEM_PROMPT_CHARS + 500);
  check(cleanSystemPrompt(long).length === MAX_SYSTEM_PROMPT_CHARS, 'cắt đúng giới hạn ký tự');
}

function testNormalizeFromDb() {
  console.log('  • đọc từ DB');
  const s = normalizeSettings({ system_prompt: 'Hỏi ngắn', temperature: '0.70', top_p: 2, thinking: false });
  check(s.temperature === 0.7, 'numeric trả về dạng chuỗi vẫn đọc được');
  check(s.top_p === 1, 'top_p vượt khoảng bị kẹp về 1');
  check(s.thinking === false, 'thinking giữ nguyên khi hợp lệ');
  const bad = normalizeSettings({ temperature: 'abc', thinking: 'yes' });
  check(bad.temperature === CHAT_DEFAULTS.temperature, 'temperature sai kiểu thì về mặc định');
  check(bad.thinking === CHAT_DEFAULTS.thinking, 'thinking sai kiểu thì về mặc định');
}

function testValidation() {
  console.log('  • kiểm tra dữ liệu ghi');
  check(chatSettingsPatchSchema.safeParse({ system_prompt: 'ok', temperature: 0.5 }).success, 'dữ liệu hợp lệ được nhận');
  check(!chatSettingsPatchSchema.safeParse({ temperature: 3 }).success, 'temperature ngoài khoảng bị từ chối');
  check(!chatSettingsPatchSchema.safeParse({ top_p: -0.1 }).success, 'top_p âm bị từ chối');
  check(
    !chatSettingsPatchSchema.safeParse({ system_prompt: 'x'.repeat(MAX_SYSTEM_PROMPT_CHARS + 1) }).success,
    'chỉ dẫn quá dài bị từ chối'
  );
  check(!chatSettingsPatchSchema.safeParse({ user_id: 'abc' }).success, 'trường lạ bị từ chối, không ghi nhầm cột');
}

function testMerge() {
  console.log('  • gộp cấu hình');
  const current = { ...CHAT_DEFAULTS, system_prompt: 'Cũ', top_p: 0.5 };
  const merged = mergeSettings(current, { temperature: 0.2 });
  check(merged.system_prompt === 'Cũ', 'cập nhật một trường không xóa chỉ dẫn cũ');
  check(merged.top_p === 0.5, 'cập nhật một trường giữ nguyên top_p');
  check(merged.temperature === 0.2, 'trường được gửi lên thì được cập nhật');
}

function testEstimateCountsSystemPrompt() {
  console.log('  • ước tính có tính chỉ dẫn');
  const withPrompt = estimateTokens(effectiveSystemPrompt('Trả lời bằng tiếng Việt, ngắn gọn và có ví dụ cụ thể.'));
  const withDefault = estimateTokens(effectiveSystemPrompt(''));
  check(withPrompt > 0 && withDefault > 0, 'chỉ dẫn nào cũng được tính token');
  check(withDefault > withPrompt, 'chỉ dẫn mặc định dài hơn nên có số token lớn hơn');
}

function testSpaceHistoryShape() {
  console.log('  • lịch sử gửi cho Space');
  // Logic này khớp với route: chỉ dẫn là cặp đầu tiên, cặp hội thoại theo sau.
  const system = effectiveSystemPrompt('Luôn trả lời theo gạch đầu dòng.');
  const history: [string, string][] = [['Xin chào', 'Chào bạn']];
  const sent: [string, string][] = [[system, 'Understood.'], ...history];
  check(sent.length === history.length + 1, 'chỉ thêm đúng một cặp chỉ dẫn');
  check(sent[0][0] === system, 'cặp đầu mang chỉ dẫn hệ thống');
}

export function runChatSettingsTests() {
  console.log('\n--- Cấu hình chat (system prompt, tham số) ---');
  testDefaults();
  testCleaning();
  testNormalizeFromDb();
  testValidation();
  testMerge();
  testEstimateCountsSystemPrompt();
  testSpaceHistoryShape();
}
