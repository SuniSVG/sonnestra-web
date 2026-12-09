import { check } from './assert.ts';
import { DEFAULT_SYSTEM_PROMPT } from '../lib/chat/settings-core.ts';
import { ARTES_NAME_LINE, artesSystemPrompt } from '../lib/artes/persona.ts';
import { parseArtesBody, ARTES_MAX_HISTORY, ARTES_MAX_MESSAGE_CHARS } from '../lib/artes/validate.ts';
import { checkArtesRate } from '../lib/artes/rate-limit.ts';
import { matchNavIntent } from '../lib/artes/nav.ts';
import { buildPayload, classifySpaceError, extractAnswer, pickEndpoint, withBudget, type SpaceParam } from '../lib/artes/space.ts';
import { looksTruncated } from '../lib/artes/continue.ts';
import { parseDataUrl, kindFromMime } from '../lib/artes/attachments.ts';
import { CHATTER_LINES, pickLine } from '../lib/artes/chatter.ts';
import {
  FIG,
  clampToViewport,
  arcControl,
  easeInOutCubic,
  flightDuration,
  pickRoamTarget,
  quadBezier,
  roamBounds,
  seatTopLeft,
} from '../lib/artes/motion.ts';

function testPersona() {
  console.log('  • persona: đồng bộ chat, giữ tên Artes');
  const fallback = artesSystemPrompt('');
  check(fallback.startsWith(DEFAULT_SYSTEM_PROMPT), 'để trống thì dùng đúng chỉ dẫn mặc định của chat');
  check(fallback.includes(ARTES_NAME_LINE), 'luôn có dòng tên Artes');
  const custom = artesSystemPrompt('Trả lời ngắn gọn bằng tiếng Anh.');
  check(custom.startsWith('Trả lời ngắn gọn bằng tiếng Anh.'), 'dùng chỉ dẫn tùy chỉnh của chat khi có');
  check(custom.includes('Artes'), 'vẫn có tên Artes khi người dùng có chỉ dẫn riêng');
  check(!artesSystemPrompt('').includes('Qwen'), 'không lộ tên model');
}

function testValidate() {
  console.log('  • kiểm tra dữ liệu đầu vào');
  check(parseArtesBody({ message: '   ' }).ok === false, 'tin trống bị từ chối');
  check(parseArtesBody({ message: 'x'.repeat(ARTES_MAX_MESSAGE_CHARS + 1) }).ok === false, 'tin quá dài bị từ chối');
  check(parseArtesBody(null).ok === false, 'dữ liệu không phải object bị từ chối');
  const longHist = Array.from({ length: 25 }, (_, i) => [`u${i}`, `a${i}`]);
  const ok = parseArtesBody({ message: 'chào', history: longHist });
  check(ok.ok === true, 'tin hợp lệ được nhận');
  if (ok.ok) {
    check(ok.value.history.length === ARTES_MAX_HISTORY, 'lịch sử chỉ giữ tối đa 10 lượt');
    check(ok.value.history[ok.value.history.length - 1][0] === 'u24', 'giữ các lượt gần nhất');
  }
  const bad = parseArtesBody({ message: 'a', history: 'sai kiểu' });
  check(bad.ok === false, 'lịch sử sai kiểu bị từ chối');
}

function testRate() {
  console.log('  • giới hạn tần suất');
  const key = `test-${Math.random()}`;
  const t0 = 1_000_000;
  for (let i = 0; i < 10; i++) check(checkArtesRate(key, t0 + i, 10, 60_000).ok, `lượt ${i + 1} được phép`);
  const denied = checkArtesRate(key, t0 + 20, 10, 60_000);
  check(!denied.ok, 'lượt thứ 11 trong một phút bị chặn');
  if (!denied.ok) check(denied.retryAfterS >= 1 && denied.retryAfterS <= 60, 'báo thời gian chờ hợp lý');
  check(checkArtesRate(key, t0 + 60_001, 10, 60_000).ok, 'sau một phút được phép lại');
}

function testMotion() {
  console.log('  • chuyển động: đường bay, điểm ngồi, vùng bay');
  check(easeInOutCubic(0) === 0 && easeInOutCubic(1) === 1, 'easing đi từ 0 đến 1');
  check(Math.abs(easeInOutCubic(0.5) - 0.5) < 1e-9, 'easing đối xứng quanh 0.5');
  const a = { x: 0, y: 0 };
  const b = { x: 300, y: 120 };
  const c = arcControl(a, b, () => 0.5);
  const p0 = quadBezier(a, c, b, 0);
  const p1 = quadBezier(a, c, b, 1);
  check(p0.x === 0 && p0.y === 0 && p1.x === 300 && p1.y === 120, 'đường cong bắt đầu và kết thúc đúng điểm');
  check(flightDuration(a, b, 360) >= 900 && flightDuration(a, b, 1) <= 5000, 'thời gian bay nằm trong khoảng 0,9 đến 5 giây');

  const panel = { x: 900, y: 300, w: 380, h: 560 };
  const top = seatTopLeft(panel);
  check(top.x + FIG.seatX === panel.x + panel.w / 2, 'điểm mông nằm đúng giữa mép trên khung chat');
  check(Math.abs(top.y + FIG.seatY - panel.y) <= 2, 'điểm mông nằm trên mép trên khung chat');

  const vp = { w: 1280, h: 800 };
  const bounds = roamBounds(vp, false);
  const mobile = roamBounds({ w: 390, h: 844 }, true);
  check(bounds.w > 0 && bounds.h > 0 && mobile.h < bounds.h + 200, 'vùng bay trên điện thoại được thu nhỏ');

  // Điểm đích luôn trong vùng bay và không chồng lên vùng cần né
  const avoid = [panel];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 200; i++) {
    const t = pickRoamTarget(bounds, avoid, FIG, rnd);
    check(t.x >= bounds.x - 0.001 && t.x + FIG.w <= bounds.x + bounds.w + 0.001, 'điểm đích nằm trong chiều ngang');
    check(t.y >= bounds.y - 0.001 && t.y + FIG.h <= bounds.y + bounds.h + 0.001, 'điểm đích nằm trong chiều dọc');
    const overlap =
      t.x < panel.x + panel.w && t.x + FIG.w > panel.x && t.y < panel.y + panel.h && t.y + FIG.h > panel.y;
    check(!overlap, 'điểm đích không đè lên khung chat');
  }
}

function testNav() {
  console.log('  • dẫn trang tới chỗ có sẵn');
  check(matchNavIntent('dẫn tôi đến bảng giá')?.path === '/pricing', 'dẫn tới bảng giá');
  check(matchNavIntent('Đưa mình tới trang lồng tiếng')?.path === '/voice', 'đưa tới lồng tiếng');
  check(matchNavIntent('mở trang cài đặt giúp mình')?.path === '/settings', 'mở cài đặt');
  check(matchNavIntent('chuyển sang dịch phụ đề')?.path === '/translate', 'chuyển sang dịch phụ đề');
  check(matchNavIntent('bảng giá là bao nhiêu?') === null, 'hỏi giá không có động từ chuyển trang thì không tạo nút');
  check(matchNavIntent('tạo video quảng cáo cho tôi') === null, 'yêu cầu tạo nội dung không bị coi là dẫn trang');
  check(matchNavIntent('dẫn tôi đi đâu đó') === null, 'không có tên trang thì không đoán');
}

function testChatter() {
  console.log('  • lời nói ngẫu nhiên');
  check(CHATTER_LINES.length >= 5, 'có đủ câu nói');
  let seed = 3;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  let last: string | undefined;
  for (let i = 0; i < 50; i++) {
    const l = pickLine(CHATTER_LINES, rnd, last);
    check(CHATTER_LINES.includes(l), 'câu nói nằm trong danh sách');
    check(l !== last, 'không lặp lại câu vừa nói');
    last = l;
  }
  check(pickLine(['a'], rnd) === 'a', 'một câu thì luôn trả về câu đó');
}

function testClamp() {
  console.log('  • giữ Artes trong khung nhìn khi kéo');
  const vp = { w: 1000, h: 700 };
  const p = clampToViewport({ x: -300, y: 9999 }, vp);
  check(p.x === 0 && p.y === vp.h - FIG.h, 'kéo ra ngoài thì dừng ở mép');
  const q = clampToViewport({ x: 400, y: 200 }, vp);
  check(q.x === 400 && q.y === 200, 'trong khung nhìn thì giữ nguyên');
}

const SPACE_PARAMS: SpaceParam[] = [
  { parameter_name: 'text', label: 'Task text', parameter_has_default: false, example_input: 'hi' },
  { parameter_name: 'audio', label: 'Audio', parameter_has_default: true },
  { parameter_name: 'image', label: 'Image', parameter_has_default: true },
  { parameter_name: 'video', label: 'Video', parameter_has_default: true },
  { parameter_name: 'history', label: 'History', example_input: [] },
  { parameter_name: 'system_prompt', label: 'System Prompt', parameter_has_default: true },
  { parameter_name: 'temperature', label: 'Temperature', parameter_has_default: true },
  { parameter_name: 'top_p', label: 'Top P', parameter_has_default: true },
  { parameter_name: 'top_k', label: 'Top K', parameter_has_default: true },
  { parameter_name: 'enable_thinking', label: 'Thinking', parameter_has_default: true },
];

function testSpaceCall() {
  console.log('  • gọi Space theo schema thật');
  check(pickEndpoint(['/chat_predict', '/other']) === '/chat_predict', 'ưu tiên /chat_predict');
  check(pickEndpoint(['/run_chat', '/asr']) === '/run_chat', 'tìm endpoint có chữ chat khi tên đổi');
  check(pickEndpoint(['/asr']) === null, 'không có endpoint chat thì trả về null');

  const input = {
    message: 'xin chào',
    history: [['hỏi', 'đáp']] as [string, string][],
    system: 'SYS',
    temperature: 0.7,
    top_p: 0.8,
    top_k: 20,
    attachment: null,
  };
  const p = buildPayload(SPACE_PARAMS, input);
  check(p.text === 'xin chào', 'tin nhắn vào đúng tham số text');
  check(p.system_prompt === 'SYS', 'system prompt vào đúng tham số');
  check(p.temperature === 0.7 && p.top_p === 0.8 && p.top_k === 20, 'tham số sinh được truyền đúng');
  check(p.image === null && p.audio === null && p.video === null, 'không đính kèm thì các tệp là null');
  check(!('enable_thinking' in p), 'tham số có mặc định và không liên quan thì bỏ qua');
  check(Array.isArray(p.history) && (p.history as any[])[0].role === 'user', 'lịch sử theo dạng role/content khi ví dụ là object');

  const pairParams: SpaceParam[] = [{ parameter_name: 'history', example_input: [['a', 'b']] }];
  const pairs = buildPayload(pairParams, input).history as unknown[];
  check(Array.isArray(pairs) && Array.isArray(pairs[0]), 'lịch sử theo dạng cặp khi ví dụ là cặp');

  const withImg = buildPayload(SPACE_PARAMS, { ...input, attachment: { kind: 'image', file: 'FILE' } });
  check(withImg.image === 'FILE' && withImg.audio === null, 'ảnh đính kèm vào đúng tham số image');

  const unknownReq = buildPayload([{ parameter_name: 'mystery', example_input: 'ex' }], input);
  check(unknownReq.mystery === 'ex', 'tham số bắt buộc lạ dùng ví dụ của Space');
}

async function testBudget() {
  console.log('  • ngân sách thời gian và phân loại lỗi');
  check(classifySpaceError('timeout: Space trả lời quá lâu') === 'timeout', 'hết giờ được nhận ra');
  check(classifySpaceError('Request failed with status 503') === 'warming', 'lỗi 503 của Space là đang khởi động');
  check(classifySpaceError('Space is sleeping') === 'warming', 'Space đang ngủ là đang khởi động');
  check(classifySpaceError('lỗi khác') === 'other', 'lỗi lạ là other');
  const fast = await withBudget(Promise.resolve('ok'), 500);
  check(fast === 'ok', 'trong hạn thì trả kết quả');
  let caught = '';
  try {
    await withBudget(new Promise((r) => setTimeout(r, 2000)), 20);
  } catch (e) {
    caught = e instanceof Error ? e.message : '';
  }
  check(caught.startsWith('timeout'), 'quá hạn thì ném lỗi timeout');
}

function testAnswer() {
  console.log('  • đọc câu trả lời');
  check(extractAnswer(['Xin chào']) === 'Xin chào', 'chuỗi đầu tiên là câu trả lời');
  check(extractAnswer(['', 'Trả lời']) === 'Trả lời', 'bỏ qua chuỗi rỗng');
  check(extractAnswer([['hỏi', 'đáp']]) === 'đáp', 'lịch sử dạng cặp: lấy phần trả lời cuối');
  check(extractAnswer([[['q1', 'a1'], ['q2', 'a2']]]) === 'a2', 'danh sách cặp lồng trong một phần tử: lấy trả lời cuối');
  check(extractAnswer([{ role: 'assistant', content: 'ok' }]) === 'ok', 'object có content');
  check(extractAnswer([]) === null && extractAnswer(null) === null, 'kết quả rỗng trả về null');
}

function testTruncation() {
  console.log('  • tự tiếp tục khi bị cắt');
  check(!looksTruncated('Câu ngắn'), 'câu ngắn không coi là bị cắt');
  const full = 'Đây là câu trả lời đầy đủ. '.repeat(40) + 'Hết.';
  check(!looksTruncated(full), 'đoạn dài kết thúc bằng dấu chấm thì không cắt');
  const cut = 'Đây là câu trả lời dài nhưng đang viết dở dang và ' .repeat(20) + 'đoạn cuối chưa xong';
  check(looksTruncated(cut), 'đoạn dài kết thúc giữa câu thì coi là bị cắt');
  const code = 'Mở đầu. '.repeat(90) + '\n```js\nconst a = 1;';
  check(looksTruncated(code), 'khối code chưa đóng thì coi là bị cắt');
}

function testAttachments() {
  console.log('  • tệp đính kèm');
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const parts = parseDataUrl(png);
  check(parts?.mime === 'image/png', 'đọc được data URL ảnh');
  check(kindFromMime('video/mp4') === 'video' && kindFromMime('audio/mpeg') === 'audio', 'nhận diện loại tệp theo MIME');
  check(kindFromMime('application/pdf') === null, 'từ chối tệp không hỗ trợ');
  check(parseDataUrl('không phải data url') === null, 'từ chối chuỗi sai định dạng');
  const huge = 'data:image/png;base64,' + 'A'.repeat(Math.ceil((4 * 1024 * 1024 * 4) / 3) + 8);
  check(parseDataUrl(huge) === null, 'từ chối tệp quá 4 MB');
  const bad = parseArtesBody({ message: 'x', attachment: { name: 'a.pdf', dataUrl: 'data:application/pdf;base64,QUFB' } });
  check(bad.ok === false, 'tệp PDF bị từ chối khi xác thực');
  const ok = parseArtesBody({ message: '', attachment: { name: 'a.png', dataUrl: png } });
  check(ok.ok === true && ok.value.attachment?.kind === 'image' && ok.value.message.length > 0, 'chỉ đính kèm không có chữ vẫn được nhận và có câu mặc định');
  check(parseArtesBody({ message: '  ' }).ok === false, 'không chữ và không tệp thì bị từ chối');
}

export async function runArtesTests() {
  console.log('\n🧪 Artes');
  await testBudget();
  testPersona();
  testValidate();
  testRate();
  testMotion();
  testNav();
  testChatter();
  testClamp();
  testSpaceCall();
  testAnswer();
  testTruncation();
  testAttachments();
  console.log('✅ Artes: OK');
}

