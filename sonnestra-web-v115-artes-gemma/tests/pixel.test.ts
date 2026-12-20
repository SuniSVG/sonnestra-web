import { check } from './assert.ts';
import {
  createBuffer, drawLine, drawRect, floodFill, getPixel, compositeLayers, resizeBuffer,
  hexToRgba, rgbaToHex, bufferChanged, putPixel,
} from '../lib/pixel/raster.ts';
import {
  createDocument, addLayer, removeLayer, addFrame, removeFrame, moveFrame, setFrameDuration,
  resizeDocument, setCel, cloneCel, getCel, compositeFrame, updateLayer, isValidSize, clampDuration,
} from '../lib/pixel/document.ts';
import { createHistory, commitHistory, undoHistory, redoHistory } from '../lib/pixel/history.ts';
import { serializeProject, parseProject } from '../lib/pixel/project.ts';
import { buildSpriteSheet } from '../lib/pixel/export.ts';
import { PIXEL_MAX_FRAMES, PIXEL_MAX_LAYERS, PIXEL_MAX_DURATION_MS, PIXEL_MIN_DURATION_MS } from '../lib/pixel/types.ts';

const RED = [255, 0, 0, 255] as const;
const BLUE = [0, 0, 255, 255] as const;
const CLEAR = [0, 0, 0, 0] as const;

function countPainted(buf: Uint8ClampedArray): number {
  let n = 0;
  for (let i = 3; i < buf.length; i += 4) if (buf[i] > 0) n++;
  return n;
}

function testRaster() {
  console.log('  • nét vẽ, tô loang, ghép lớp, đổi kích thước');

  const w = 8, h = 8;
  const line = createBuffer(w, h);
  drawLine(line, w, h, 0, 0, 7, 7, RED);
  check(countPainted(line) === 8, 'đường chéo 8x8 phải có đúng 8 pixel');
  check(getPixel(line, w, 0, 0)[0] === 255 && getPixel(line, w, 7, 7)[0] === 255, 'đường thẳng phải gồm cả hai đầu mút');

  const flat = createBuffer(w, h);
  drawLine(flat, w, h, 5, 2, 1, 2, RED);
  check(countPainted(flat) === 5, 'đường ngang từ phải sang trái phải có 5 pixel');

  const outline = createBuffer(w, h);
  drawRect(outline, w, h, 1, 1, 4, 3, RED, false);
  check(countPainted(outline) === 2 * (4 + 3) - 4, 'viền hình chữ nhật 4x3 phải có 10 pixel');
  check(getPixel(outline, w, 2, 2)[3] === 0, 'viền không được tô bên trong');

  const filled = createBuffer(w, h);
  drawRect(filled, w, h, 4, 3, 1, 1, RED, true);
  check(countPainted(filled) === 12, 'hình chữ nhật đặc 4x3 phải có 12 pixel, không phụ thuộc thứ tự hai góc');

  const canvas = createBuffer(4, 4);
  drawRect(canvas, 4, 4, 0, 0, 1, 3, BLUE, true);
  const painted = floodFill(canvas, 4, 4, 3, 0, RED);
  check(painted === 8 && countPainted(canvas) === 16, 'tô loang phải phủ đúng 8 pixel trong suốt liền nhau');
  check(floodFill(canvas, 4, 4, 0, 0, BLUE) === 0, 'tô loang bằng chính màu của điểm thì không đổi gì');

  const enclosed = createBuffer(5, 5);
  drawRect(enclosed, 5, 5, 0, 0, 4, 4, BLUE, false);
  check(floodFill(enclosed, 5, 5, 2, 2, RED) === 9, 'tô loang trong viền 5x5 phải đổ đúng 9 pixel bên trong');

  const base = createBuffer(2, 2);
  putPixel(base, 2, 2, 0, 0, [10, 20, 30, 255]);
  const top = createBuffer(2, 2);
  putPixel(top, 2, 2, 0, 0, [200, 0, 0, 128]);
  const out = compositeLayers(2, 2, [{ buf: base, opacity: 1 }, { buf: top, opacity: 1 }]);
  check(out[3] === 255, 'ghép lớp đục lên lớp đục phải vẫn đục');
  check(out[0] > 100 && out[0] < 110, `ghép lớp nửa trong suốt phải pha màu, nhận được ${out[0]}`);
  check(compositeLayers(2, 2, [{ buf: base, opacity: 0 }])[3] === 0, 'lớp độ mờ 0 không được hiện');

  const small = createBuffer(2, 2);
  putPixel(small, 2, 2, 1, 1, RED);
  const grown = resizeBuffer(small, 2, 2, 4, 4, 1, 1);
  check(getPixel(grown, 4, 2, 2)[0] === 255, 'mở rộng canvas giữ pixel ở đúng vị trí đã dịch');
  const shrunk = resizeBuffer(grown, 4, 4, 2, 2, -1, -1);
  check(getPixel(shrunk, 2, 1, 1)[0] === 255, 'thu nhỏ với offset âm đưa pixel về đúng vị trí');
  const cropped = resizeBuffer(grown, 4, 4, 2, 2, 0, 0);
  check(countPainted(cropped) === 0, 'pixel nằm ngoài khung mới bị cắt');

  check(rgbaToHex(hexToRgba('#7a2e2e')) === '#7A2E2E', 'chuyển hex sang RGBA rồi lại về hex phải khớp');
  check(bufferChanged(line, line.slice()) === false, 'bản sao y hệt không được coi là có thay đổi');
}

function testDocument() {
  console.log('  • tài liệu: lớp, khung, kích thước, ghép khung');

  check(isValidSize(32, 32) && !isValidSize(2, 32) && !isValidSize(32, 999) && !isValidSize(16.5, 16), 'kiểm tra kích thước');
  check(clampDuration(1) === PIXEL_MIN_DURATION_MS && clampDuration(1e9) === PIXEL_MAX_DURATION_MS, 'thời lượng khung bị kẹp trong khoảng cho phép');

  let doc = createDocument({ width: 16, height: 16, name: '  Hiệp sĩ  ' });
  check(doc.name === 'Hiệp sĩ' && doc.layers.length === 1 && doc.frames.length === 1, 'dự án mới có một lớp và một khung');
  const f0 = doc.frames[0].id;
  const l0 = doc.layers[0].id;

  doc = addLayer(doc);
  const l1 = doc.layers[1].id;
  check(doc.layers.length === 2 && doc.layers[1].name === 'Lớp 2', 'thêm lớp đặt ở trên cùng');

  const red = cloneCel(doc, f0, l1);
  drawRect(red, doc.width, doc.height, 0, 0, 3, 3, RED, true);
  doc = setCel(doc, f0, l1, red);
  check(getCel(doc, f0, l1) !== undefined && getCel(doc, f0, l0) === undefined, 'ô chưa vẽ là trong suốt, không có dữ liệu');

  const dup = addFrame(doc, f0, f0);
  doc = dup.doc;
  const f1 = dup.frameId;
  check(getPixel(getCel(doc, f1, l1)!, doc.width, 0, 0)[0] === 255, 'nhân bản khung phải sao chép nội dung ô');

  const editedCopy = cloneCel(doc, f1, l1);
  drawRect(editedCopy, doc.width, doc.height, 8, 8, 9, 9, BLUE, true);
  doc = setCel(doc, f1, l1, editedCopy);
  check(getPixel(getCel(doc, f0, l1)!, doc.width, 8, 8)[3] === 0, 'sửa khung nhân bản không được làm đổi khung gốc');

  const moved = moveFrame(doc, f1, -1);
  check(moved.frames[0].id === f1, 'chuyển khung lên đầu');
  check(moveFrame(moved, f1, -1) === moved, 'chuyển khung đã ở đầu thì không đổi');

  doc = setFrameDuration(doc, f1, 250);
  check(doc.frames.find((f) => f.id === f1)!.duration === 250, 'đổi thời lượng khung');

  const noLast = removeFrame(removeFrame(doc, f1), f0);
  check(noLast.frames.length === 1 && removeFrame(noLast, noLast.frames[0].id) === noLast, 'không xóa được khung cuối cùng');

  let stacked = doc;
  for (let i = 0; i < PIXEL_MAX_LAYERS + 5; i++) stacked = addLayer(stacked);
  check(stacked.layers.length === PIXEL_MAX_LAYERS, 'số lớp không vượt giới hạn');

  const withoutTop = removeLayer(doc, l1);
  check(withoutTop.layers.length === 1 && getCel(withoutTop, f0, l1) === undefined, 'xóa lớp thì xóa luôn các ô của lớp đó');

  const hidden = updateLayer(doc, l1, { visible: false });
  const frameComposite = compositeFrame(hidden, f0);
  check(getPixel(frameComposite, doc.width, 1, 1)[3] === 0, 'lớp ẩn không xuất hiện trong ảnh ghép');
  const faded = updateLayer(doc, l1, { opacity: 0.5 });
  check(Math.round(getPixel(compositeFrame(faded, f0), doc.width, 1, 1)[3]) === 128, 'độ mờ lớp ảnh hưởng ảnh ghép');

  const grown = resizeDocument(doc, 24, 20, 'center');
  check(grown.width === 24 && grown.height === 20, 'đổi kích thước đúng');
  check(getPixel(getCel(grown, f0, l1)!, 24, 1 + 4, 1 + 2)[3] === 255, 'neo giữa dịch nội dung đúng vị trí');
  const topLeft = resizeDocument(doc, 8, 8, 'tl');
  check(getPixel(getCel(topLeft, f0, l1)!, 8, 1, 1)[3] === 255, 'neo góc trên trái giữ nguyên tọa độ');

  let frameCount = doc;
  while (frameCount.frames.length < PIXEL_MAX_FRAMES) frameCount = addFrame(frameCount, null).doc;
  check(addFrame(frameCount, null).doc === frameCount, 'số khung không vượt giới hạn');

  const one = createDocument({ width: 4, height: 4 });
  const oneSheet = buildSpriteSheet(one);
  check(oneSheet.width === 4 && oneSheet.height === 4, 'sprite sheet một khung có kích thước bằng khung');
  const two = addFrame(one, one.frames[0].id).doc;
  const twoSheet = buildSpriteSheet(two);
  check(twoSheet.width === 8 && twoSheet.height === 4, 'sprite sheet hai khung nối theo chiều ngang');
}

function testHistory() {
  console.log('  • lịch sử undo/redo');
  let h = createHistory('a');
  h = commitHistory(h, 'b', 10);
  h = commitHistory(h, 'c', 10);
  h = undoHistory(h);
  check(h.present === 'b', 'undo về trạng thái trước');
  h = redoHistory(h);
  check(h.present === 'c', 'redo về trạng thái sau');
  h = undoHistory(undoHistory(h));
  h = commitHistory(h, 'x', 10);
  check(h.future.length === 0 && h.present === 'x', 'vẽ mới sau undo thì xóa nhánh redo');
  let long = createHistory(0);
  for (let i = 1; i <= 30; i++) long = commitHistory(long, i, 5);
  check(long.past.length === 5, 'lịch sử không vượt giới hạn');
  check(commitHistory(long, long.present, 5) === long, 'commit cùng tham chiếu thì không ghi thêm');
}

function testProjectRoundtrip() {
  console.log('  • lưu và mở dự án JSON');
  let doc = createDocument({ width: 6, height: 5, name: 'Test' });
  const f = doc.frames[0].id;
  const l = doc.layers[0].id;
  const buf = cloneCel(doc, f, l);
  drawRect(buf, 6, 5, 0, 0, 5, 4, RED, true);
  doc = setCel(doc, f, l, buf);

  const json = JSON.parse(JSON.stringify(serializeProject(doc)));
  const back = parseProject(json);
  check(back.width === 6 && back.height === 5 && back.name === 'Test', 'mở lại giữ kích thước và tên');
  check(back.frames[0].id === f && back.layers[0].id === l, 'mở lại giữ nguyên mã khung và lớp');
  check(getPixel(getCel(back, f, l)!, 6, 5, 4)[0] === 255, 'mở lại giữ nguyên điểm ảnh');
  check(back.palette.length === doc.palette.length, 'mở lại giữ bảng màu');

  let rejected = false;
  try {
    parseProject({ ...json, width: 9999 });
  } catch {
    rejected = true;
  }
  check(rejected, 'kích thước vượt giới hạn phải bị từ chối');

  rejected = false;
  try {
    parseProject({ ...json, cels: { [`${f}|không-tồn-tại`]: json.cels[`${f}|${l}`] } });
  } catch {
    rejected = true;
  }
  check(rejected, 'ô trỏ tới lớp không tồn tại phải bị từ chối');

  rejected = false;
  try {
    parseProject({ ...json, cels: { [`${f}|${l}`]: 'AAAA' } });
  } catch {
    rejected = true;
  }
  check(rejected, 'dữ liệu pixel sai kích thước phải bị từ chối');
}

export function runPixelTests() {
  console.log('\n🧪 Pixel Forge');
  testRaster();
  testDocument();
  testHistory();
  testProjectRoundtrip();
}
