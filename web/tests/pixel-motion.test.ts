import { check } from './assert.ts';
import { applyMotionStep, insertMotionFrames, MOTION_PRESETS, scaleNearestBottom, tintWhite, type MotionPresetId } from '../lib/pixel/motion.ts';
import { ASSETS, ASSET_PALETTE, ASSET_LICENSE, assetToBuffer, assetSize, insertAssetAsLayer, stampAsset, getAsset, centreOf, type PixelAsset } from '../lib/pixel/assets.ts';
import { importedAsset } from '../lib/pixel/import.ts';
import { createDocument, addFrame, setCel, cloneCel, getCel, compositeFrame, addLayer } from '../lib/pixel/document.ts';
import { getPixel, putPixel, createBuffer } from '../lib/pixel/raster.ts';
import { PIXEL_MAX_FRAMES, PIXEL_MIN_DURATION_MS, PIXEL_MAX_DURATION_MS } from '../lib/pixel/types.ts';

const RED: [number, number, number, number] = [224, 70, 60, 255];

function countPainted(buf: Uint8ClampedArray): number {
  let n = 0;
  for (let i = 3; i < buf.length; i += 4) if (buf[i] > 0) n++;
  return n;
}

function testAssets() {
  console.log('  • thư viện asset: lưới, bảng màu, metadata');
  const ids = new Set<string>();
  for (const a of ASSETS) {
    check(!ids.has(a.id), `id asset trùng: ${a.id}`);
    ids.add(a.id);
    check(a.name.vi && a.name.en, `asset ${a.id} thiếu tên song ngữ`);
    const { buf, width, height } = assetToBuffer(a);
    check(width >= 1 && height >= 1, `asset ${a.id} có kích thước 0`);
    check(buf.length === width * height * 4, `asset ${a.id} sai độ dài bộ đệm`);
    check(countPainted(buf) > 0, `asset ${a.id} không có pixel nào`);
  }
  check(ASSETS.length >= 12, 'thư viện phải có ít nhất 12 asset');
  for (const [k, v] of Object.entries(ASSET_PALETTE)) {
    check(k.length === 1 && k !== '.', `ký tự bảng màu không hợp lệ: ${k}`);
    check(/^#[0-9A-F]{6}$/.test(v), `mã màu sai cho ${k}: ${v}`);
  }
  check(getAsset('heart')?.id === 'heart' && getAsset('khong-co') === undefined, 'tra cứu asset theo id');
  for (const a of ASSETS) {
    check(a.license === ASSET_LICENSE, `asset ${a.id} phải mang giấy phép CC0`);
    const size = assetSize(a);
    check(size.width === a.rows!.reduce((m, r) => Math.max(m, r.length), 0) && size.height === a.rows!.length, `assetSize khớp lưới của ${a.id}`);
  }
}

function testMotionOps() {
  console.log('  • phép biến đổi: dịch, co giãn, nháy trắng');
  const w = 6, h = 6;
  const one = createBuffer(w, h);
  putPixel(one, w, h, 2, 4, RED);

  const up = applyMotionStep(one, w, h, { dy: -2, duration: 100 });
  check(getPixel(up, w, 2, 2)[3] === 255 && getPixel(up, w, 2, 4)[3] === 0, 'dịch dy=-2 đưa pixel lên 2 dòng');
  check(applyMotionStep(one, w, h, { duration: 100 }) !== one, 'bước không đổi vẫn trả về bộ đệm mới');

  const shrunk = scaleNearestBottom(one, w, h, 1, 0.5);
  const topPainted = countPainted(shrunk.subarray(0, w * 3 * 4));
  check(topPainted === 0, 'co chiều cao neo dưới thì nửa trên không có pixel');

  const flash = tintWhite(one);
  check(getPixel(flash, w, 2, 4)[0] === 255 && getPixel(flash, w, 2, 4)[3] === 255, 'nháy trắng giữ alpha, đổi màu thành trắng');
  check(getPixel(one, w, 2, 4)[0] === 224, 'nháy trắng không sửa bộ đệm gốc');

  const far = createBuffer(w, h);
  putPixel(far, w, h, 4, 4, RED);
  const slide = applyMotionStep(far, w, h, { dxFrac: -0.5, duration: 70 });
  check(getPixel(slide, w, 1, 4)[3] === 255 && getPixel(slide, w, 4, 4)[3] === 0, 'trượt dxFrac=-0.5 dịch đúng 3 pixel trên khung 6');
  check(countPainted(applyMotionStep(one, w, h, { dxFrac: -0.5, duration: 70 })) === 0, 'pixel bị dịch ra ngoài khung thì biến mất');
}

function testMotionInsert() {
  console.log('  • tạo khung chuyển động từ preset');
  let doc = createDocument({ width: 8, height: 8, name: 'motion' });
  const f0 = doc.frames[0].id;
  const l0 = doc.layers[0].id;
  const second = addLayer(doc);
  const l1 = second.layers[second.layers.length - 1].id;
  doc = second;
  const b0 = cloneCel(doc, f0, l0);
  putPixel(b0, 8, 8, 3, 5, RED);
  doc = setCel(doc, f0, l0, b0);
  const b1 = cloneCel(doc, f0, l1);
  putPixel(b1, 8, 8, 1, 1, [0, 0, 255, 255]);
  doc = setCel(doc, f0, l1, b1);
  const sourceBefore = getCel(doc, f0, l0)!.slice();

  for (const preset of MOTION_PRESETS) {
    const r = insertMotionFrames(doc, f0, preset.id as MotionPresetId);
    check(r.frameIds.length === preset.steps.length, `preset ${preset.id}: số khung ${r.frameIds.length} khác số bước ${preset.steps.length}`);
    check(r.doc.frames.length === doc.frames.length + preset.steps.length, `preset ${preset.id}: tổng số khung sai`);
    r.frameIds.forEach((fid, i) => {
      const d = r.doc.frames.find((f) => f.id === fid)!.duration;
      check(d === preset.steps[i].duration, `preset ${preset.id}: thời lượng khung ${i} sai`);
      check(d >= PIXEL_MIN_DURATION_MS && d <= PIXEL_MAX_DURATION_MS, `preset ${preset.id}: thời lượng ngoài khoảng cho phép`);
      check(getCel(r.doc, fid, l1) !== undefined, `preset ${preset.id}: lớp thứ hai không được chuyển động`);
    });
    const after = getCel(r.doc, f0, l0)!;
    check(after.every((v, i) => v === sourceBefore[i]), `preset ${preset.id}: khung nguồn bị đổi`);
  }

  const bob = insertMotionFrames(doc, f0, 'bob');
  const order = bob.doc.frames.map((f) => f.id);
  check(order.indexOf(bob.frameIds[0]) === order.indexOf(f0) + 1, 'khung chuyển động đặt ngay sau khung nguồn');

  const nearFull = { ...doc, frames: [...doc.frames] };
  let full = nearFull;
  while (full.frames.length < PIXEL_MAX_FRAMES - 2) full = addFrame(full, null).doc;
  const capped = insertMotionFrames(full, f0, 'hop');
  check(capped.frameIds.length === 2 && capped.skipped > 0, 'chạm giới hạn khung thì bỏ bớt, không vượt quá');
  check(capped.doc.frames.length <= PIXEL_MAX_FRAMES, 'không vượt số khung tối đa');
}

function testStamp() {
  console.log('  • dán asset vào khung và lớp');
  const doc = createDocument({ width: 16, height: 16 });
  const f = doc.frames[0].id;
  const l = doc.layers[0].id;
  const heart = getAsset('heart')!;
  const c = centreOf(doc, heart);
  check(c.x === Math.floor((16 - 7) / 2), 'căn giữa theo chiều rộng');

  const existing = cloneCel(doc, f, l);
  putPixel(existing, 16, 16, c.x + 1, c.y + 1, [1, 2, 3, 255]);
  const base = setCel(doc, f, l, existing);
  const stamped = stampAsset(base, f, l, heart, c.x, c.y);
  const img = getCel(stamped, f, l)!;
  const a = getPixel(img, 16, c.x + 1, c.y + 1);
  check(a[0] === 255 && a[1] === 255 && a[2] === 255, 'pixel trắng của asset đè lên nền');
  const bottomRight = getPixel(img, 16, c.x + 6, c.y + 6);
  check(bottomRight[3] === 0, 'pixel trong suốt của asset không vẽ gì');
  check(getPixel(img, 16, c.x, c.y)[3] === 0, 'góc trên trái của lưới trái tim là trong suốt');

  const inserted = insertAssetAsLayer(doc, f, getAsset('coin')!, 'Đồng xu');
  check(inserted.layerId !== null && inserted.doc.layers.length === 2, 'dán asset thành lớp mới');
  const coinLayer = getCel(inserted.doc, f, inserted.layerId!);
  check(coinLayer !== undefined && countPainted(coinLayer) > 0, 'lớp mới có nội dung asset');
  const flat = compositeFrame(inserted.doc, f);
  check(countPainted(flat) > 0, 'ảnh ghép của khung có asset');
}

function testImportedAsset() {
  console.log('  • asset nhập từ ảnh (bộ đệm RGBA)');
  const buf = new Uint8ClampedArray(2 * 2 * 4) as Uint8ClampedArray<ArrayBuffer>;
  buf.set([255, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 0, 128], 0);
  const asset: PixelAsset = importedAsset('import-test', 'tia-chop.png', 2, 2, buf);
  check(asset.name.vi === 'tia-chop' && asset.category === 'imported', 'tên và nhóm của asset nhập');
  check(asset.license.includes('người dùng'), 'asset nhập ghi rõ người dùng tự chịu trách nhiệm bản quyền');
  check(assetSize(asset).width === 2 && assetSize(asset).height === 2, 'kích thước asset nhập');
  const copy = assetToBuffer(asset);
  copy.buf[0] = 9;
  check(asset.bitmap!.buf[0] === 255, 'lấy bộ đệm asset nhập không sửa bản gốc');

  const doc = createDocument({ width: 6, height: 6 });
  const f = doc.frames[0].id;
  const l = doc.layers[0].id;
  const placed = stampAsset(doc, f, l, asset, 1, 1);
  const img = getCel(placed, f, l)!;
  check(getPixel(img, 6, 1, 1)[0] === 255, 'dán asset nhập đúng vị trí');
  check(getPixel(img, 6, 2, 1)[3] === 0, 'pixel trong suốt của ảnh nhập không ghi đè');
  check(getPixel(img, 6, 2, 2)[3] === 128, 'alpha bán trong suốt của ảnh nhập được giữ');
}

export function runPixelMotionTests() {
  console.log('\n🧪 Pixel Forge: chuyển động và asset');
  testAssets();
  testMotionOps();
  testMotionInsert();
  testStamp();
  testImportedAsset();
}
