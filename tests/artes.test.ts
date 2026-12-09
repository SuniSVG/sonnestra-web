import { check } from './assert.ts';
import { DEFAULT_SYSTEM_PROMPT } from '../lib/chat/settings-core.ts';
import { ARTES_NAME_LINE, artesSystemPrompt } from '../lib/artes/persona.ts';
import { parseArtesBody, ARTES_MAX_HISTORY, ARTES_MAX_MESSAGE_CHARS } from '../lib/artes/validate.ts';
import { checkArtesRate } from '../lib/artes/rate-limit.ts';
import {
  FIG,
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

export function runArtesTests() {
  console.log('\n🧪 Artes');
  testPersona();
  testValidate();
  testRate();
  testMotion();
  console.log('✅ Artes: OK');
}

