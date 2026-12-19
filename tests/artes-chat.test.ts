import { check } from './assert.ts';
import { pickEndpoint, buildPayload, extractReply } from '../lib/artes-chat/gradio.ts';
import { extractArtifacts } from '../lib/artes-chat/artifacts.ts';
import { groupConversations } from '../lib/artes-chat/grouping.ts';
import { deriveTitle, splitChunks } from '../lib/artes-chat/title.ts';
import { chatBodySchema, patchConversationSchema } from '../lib/artes-chat/validate.ts';
import { allowChat } from '../lib/artes-chat/rate-limit.ts';
import { isInflight, STALE_MS } from '../lib/artes-chat/status.ts';
import { secretMatches } from '../lib/artes-chat/secret.ts';
import type { ConversationDTO } from '../lib/artes-chat/types.ts';

function testEndpointPick() {
  console.log('  • chọn endpoint Gradio');
  check(pickEndpoint(['/predict', '/chat'], '') === '/chat', 'ưu tiên /chat');
  check(pickEndpoint(['/predict', '/my_chat_fn'], '') === '/my_chat_fn', 'tên có chữ chat');
  check(pickEndpoint(['/predict'], '') === '/predict', 'rơi về endpoint đầu tiên');
  check(pickEndpoint(['/a', '/b'], 'b') === '/b', 'tên cấu hình có "/" hoặc không đều được');
  check(pickEndpoint(['/a'], '/missing') === null, 'tên cấu hình không tồn tại thì null');
}

function testPayload() {
  console.log('  • dựng payload Gradio');
  const params = [
    { parameter_name: 'message', label: 'Message' },
    { parameter_name: 'history', label: 'History' },
  ];
  const data = buildPayload(params, { message: 'xin chào', history: [{ user: 'a', assistant: 'b' }] }, 'pairs');
  check(data[0] === 'xin chào', 'message đứng đúng vị trí');
  check(JSON.stringify(data[1]) === JSON.stringify([['a', 'b']]), 'history dạng cặp');

  const params2 = [
    { parameter_name: 'history', label: 'History' },
    { parameter_name: 'message', label: 'Prompt' },
    { parameter_name: 'temp', label: 'Temperature', parameter_has_default: true, parameter_default: 0.7 },
  ];
  const d2 = buildPayload(params2, { message: 'hi', history: [{ user: 'u', assistant: 'a' }] }, 'messages');
  check(JSON.stringify(d2[0]) === JSON.stringify([{ role: 'user', content: 'u' }, { role: 'assistant', content: 'a' }]), 'history dạng messages');
  check(d2[1] === 'hi', 'prompt được nhận là message');
  check(d2[2] === 0.7, 'tham số có mặc định giữ giá trị mặc định');

  let threw = false;
  try {
    buildPayload([{ parameter_name: 'mystery', label: 'Mystery' }], { message: 'x', history: [] }, 'pairs');
  } catch (e) {
    threw = /mystery/.test((e as Error).message);
  }
  check(threw, 'tham số lạ không có mặc định phải báo lỗi và nêu tên tham số');
}

function testPersonaSystemParam() {
  console.log('  • persona vào tham số system');
  // system_prompt khớp cả "system" lẫn "prompt": phải thành system, không được nhận tin nhắn.
  const params = [
    { parameter_name: 'system_prompt', label: 'System prompt', parameter_has_default: true, parameter_default: '' },
    { parameter_name: 'message', label: 'Message' },
    { parameter_name: 'history', label: 'History' },
  ];
  const d = buildPayload(params, { message: 'xin chào', history: [], system: 'Bạn là Artes' }, 'pairs');
  check(d[0] === 'Bạn là Artes', 'system_prompt nhận persona');
  check(d[1] === 'xin chào', 'message vẫn đúng vị trí, không bị nhầm sang system');
  const d2 = buildPayload(params, { message: 'hi', history: [] }, 'pairs');
  check(d2[0] === '', 'không có persona thì dùng giá trị mặc định của Space');
  check(d2[1] === 'hi', 'không có persona vẫn gửi đúng tin nhắn');
}

function testReplyExtraction() {
  console.log('  • đọc câu trả lời Gradio');
  check(extractReply(['chuỗi']) === 'chuỗi', 'chuỗi');
  check(extractReply([[['q1', 'a1'], ['q2', 'a2']]]) === 'a2', 'cặp hội thoại lấy cặp cuối');
  check(extractReply([[{ role: 'user', content: 'q' }, { role: 'assistant', content: 'trả lời' }]]) === 'trả lời', 'messages lấy assistant cuối');
  check(extractReply([{ content: 'obj' }]) === 'obj', 'object có content');
  check(extractReply([null]) === '', 'null thành chuỗi rỗng');
}

function testArtifacts() {
  console.log('  • tách bảng và mã nguồn');
  const longCode = Array.from({ length: 12 }, (_, i) => `line ${i}`).join('\n');
  const md = ['Đây là code:', '```python', longCode, '```', 'Ví dụ ngắn:', '```js', 'console.log(1)', '```', '', '| Tên | Giá |', '|---|---|', '| A | 1 |', '| B | 2 |'].join('\n');
  const out = extractArtifacts(md);
  check(out.length === 2, 'lấy đúng 2 mục (bỏ code ngắn)');
  check(out[0].kind === 'code' && out[0].language === 'python', 'mã python');
  check(out[1].kind === 'table' && /Bảng 2 dòng/.test(out[1].title), 'bảng 2 dòng');
  check(extractArtifacts('| a | b |\n| c | d |').length === 0, 'thiếu dòng phân cách thì không tách bảng');
}

function testGrouping() {
  console.log('  • nhóm hội thoại theo ngày');
  const now = new Date(2026, 11, 19, 15, 0, 0);
  const mk = (id: string, at: Date, pinned = false): ConversationDTO => ({
    id, title: id, isPinned: pinned, messageCount: 1,
    lastMessageAt: at.toISOString(), updatedAt: at.toISOString(), createdAt: at.toISOString(),
  });
  const groups = groupConversations(
    [
      mk('today', new Date(2026, 11, 19, 9)),
      mk('yesterday', new Date(2026, 11, 18, 23)),
      mk('week', new Date(2026, 11, 14, 12)),
      mk('old', new Date(2026, 0, 1)),
      mk('pinned', new Date(2026, 0, 1), true),
    ],
    now,
  );
  const labels = groups.map((g) => g.label).join('|');
  check(labels === 'Đã ghim|Hôm nay|Hôm qua|7 ngày trước|Cũ hơn', `thứ tự nhóm: ${labels}`);
}

function testTitleAndChunks() {
  console.log('  • tiêu đề và cắt đoạn');
  check(deriveTitle('   ') === 'Cuộc trò chuyện mới', 'tin trống');
  check(deriveTitle('a\n\nb') === 'a b', 'gộp khoảng trắng');
  check(deriveTitle('x'.repeat(100)).length <= 60, 'tối đa 60 ký tự');
  check(splitChunks('abcdefg', 3).join('|') === 'abc|def|g', 'cắt đoạn');
}

function testValidation() {
  console.log('  • kiểm tra đầu vào');
  check(!chatBodySchema.safeParse({ message: '   ' }).success, 'tin trống bị từ chối');
  check(chatBodySchema.safeParse({ message: 'hi' }).success, 'tin hợp lệ');
  check(!chatBodySchema.safeParse({ message: 'x'.repeat(8001) }).success, 'quá 8000 ký tự bị từ chối');
  const id = '11111111-1111-4111-8111-111111111111';
  check(chatBodySchema.safeParse({ conversationId: id, regenerate: true }).success, 'tạo lại hợp lệ');
  check(!chatBodySchema.safeParse({ message: 'hi', role: 'system' }).success, 'trường lạ bị từ chối');
  check(!patchConversationSchema.safeParse({}).success, 'PATCH rỗng bị từ chối');
  check(patchConversationSchema.safeParse({ isPinned: true }).success, 'ghim hợp lệ');
}

function testRateLimit() {
  console.log('  • giới hạn tần suất');
  const user = `u-${Math.random()}`;
  const t = 1_000_000;
  let ok = 0;
  for (let i = 0; i < 20; i++) if (allowChat(user, t + i)) ok++;
  check(ok === 12, `cho phép 12 lượt trong 1 phút, thực tế ${ok}`);
  check(allowChat(user, t + 61_000) === true, 'sau 1 phút được gửi lại');
}

function testStatusAndSecret() {
  console.log('  • trạng thái đang xử lý và khóa worker');
  check(isInflight('pending') && isInflight('streaming'), 'pending và streaming là đang xử lý');
  check(['complete', 'error', 'superseded', 'stopped', 'truncated'].every((s) => !isInflight(s)), 'các trạng thái khác không');
  check(STALE_MS === 5 * 60 * 1000, 'quá 5 phút là kẹt');
  const key = 'k'.repeat(32);
  check(secretMatches(key, key), 'khóa đúng');
  check(!secretMatches('k'.repeat(31) + 'x', key), 'khóa sai');
  check(!secretMatches(undefined, key), 'thiếu khóa');
  check(!secretMatches(key, undefined), 'chưa cấu hình khóa thì luôn từ chối');
}

export function runArtesChatTests() {
  console.log('▶ Artes chat');
  testEndpointPick();
  testPayload();
  testPersonaSystemParam();
  testReplyExtraction();
  testArtifacts();
  testGrouping();
  testTitleAndChunks();
  testValidation();
  testRateLimit();
  testStatusAndSecret();
}
