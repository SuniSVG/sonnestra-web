/**
 * Thư viện asset có sẵn cho Pixel Forge. Toàn bộ asset do Sonnestra tự vẽ và phát hành theo CC0 1.0
 * (miễn bản quyền), xem `ASSET_LICENSE`. Không lấy từ gói bên thứ ba.
 *
 * Mỗi asset là lưới ký tự: '.' là trong suốt, mỗi ký tự khác tra trong `ASSET_PALETTE`.
 * Mọi dòng của một asset phải có cùng độ rộng (kiểm tra trong test).
 */
import { addLayer, cloneCel, setCel } from './document';
import { putPixel, hexToRgba } from './raster';
import { LIBRARY_ASSETS } from './asset-library';
import { LIBRARY_ASSETS_EXT } from './asset-library-ext';
import type { PixelBuffer, PixelDocument } from './types';

export const ASSET_LICENSE = 'CC0-1.0';
export const ASSET_AUTHOR = 'Sonnestra';

/** Bảng màu chung cho mọi asset. Ký tự '.' luôn là trong suốt, không có trong bảng. */
export const ASSET_PALETTE: Record<string, string> = {
  K: '#000000', // đen, viền
  W: '#FFFFFF', // trắng, điểm sáng
  R: '#E0463C', // đỏ
  Y: '#F59E0B', // vàng
  y: '#FDE68A', // vàng nhạt
  o: '#B45309', // vàng sẫm, bóng
  G: '#3F7D3A', // xanh lá sẫm
  g: '#7BD36A', // xanh lá nhạt
  B: '#1F5E8C', // xanh dương sẫm
  b: '#4FA3E0', // xanh dương nhạt
  S: '#6B6F80', // xám
  s: '#C7CAD6', // xám nhạt
  P: '#5B3A8C', // tím sẫm
  p: '#B38AE6', // tím nhạt
  n: '#8A4B2B', // nâu
  c: '#8FE3F0', // xanh ngọc nhạt
  C: '#1BA3B8', // xanh ngọc sẫm
  M: '#D6457A', // hồng đậm
  m: '#F4A3C0', // hồng nhạt
  O: '#F97316', // cam
  F: '#E9C48B', // cát
  f: '#C29A5B', // cát sẫm
  D: '#2E2A3A', // xanh than, viền tối
  E: '#D9D4C7', // xương, trắng ngà
  e: '#8B8478', // xám nâu
  T: '#2F9E8F', // xanh cổ vịt
  t: '#9AE6D8', // xanh bạc hà
  L: '#65A30D', // xanh lá đậm
  l: '#D9F99D', // xanh lá nhạt
  X: '#7F1D1D', // đỏ thẫm
  x: '#F9B4B4', // hồng đỏ nhạt
  U: '#1E1B4B', // chàm đậm
  u: '#4C51BF', // chàm
  Q: '#0E7490', // xanh nước sâu
  q: '#22D3EE', // xanh nước sáng
  A: '#FFF7D1', // kem
  v: '#CBD5E1', // thép nhạt
};

export type AssetCategory = 'item' | 'creature' | 'nature' | 'tile' | 'character' | 'outfit' | 'equipment' | 'background' | 'imported';

export interface PixelAsset {
  id: string;
  name: { vi: string; en: string };
  category: AssetCategory;
  /** Giấy phép. Asset có sẵn là CC0-1.0, asset người dùng nhập là do họ tự chịu trách nhiệm. */
  license: string;
  /** Asset có sẵn: lưới ký tự. */
  rows?: readonly string[];
  /** Asset nhập từ PNG: bộ đệm RGBA. Chỉ có trong phiên làm việc, không lưu vào file dự án. */
  bitmap?: { width: number; height: number; buf: PixelBuffer };
}

export function assetSize(asset: PixelAsset): { width: number; height: number } {
  if (asset.bitmap) return { width: asset.bitmap.width, height: asset.bitmap.height };
  const rows = asset.rows ?? [];
  return { width: rows[0]?.length ?? 0, height: rows.length };
}

export const ASSET_CATEGORIES: Record<AssetCategory, { vi: string; en: string }> = {
  item: { vi: 'Vật phẩm', en: 'Items' },
  creature: { vi: 'Sinh vật', en: 'Creatures' },
  nature: { vi: 'Thiên nhiên', en: 'Nature' },
  tile: { vi: 'Ô nền', en: 'Tiles' },
  character: { vi: 'Nhân vật', en: 'Characters' },
  outfit: { vi: 'Trang phục', en: 'Outfits' },
  equipment: { vi: 'Trang bị', en: 'Equipment' },
  background: { vi: 'Bối cảnh', en: 'Backgrounds' },
  imported: { vi: 'Đã nhập', en: 'Imported' },
};

const CORE_ASSETS: ReadonlyArray<Omit<PixelAsset, 'license'>> = [
  {
    id: 'heart', name: { vi: 'Trái tim', en: 'Heart' }, category: 'item',
    rows: [
      '.RR.RR.',
      'RWWRRRR',
      'RWRRRRR',
      'RRRRRRR',
      '.RRRRR.',
      '..RRR..',
      '...R...',
    ],
  },
  {
    id: 'coin', name: { vi: 'Đồng xu', en: 'Coin' }, category: 'item',
    rows: [
      '..KKKK..',
      '.KYyyYK.',
      'KYyYYYYK',
      'KyYYYYYK',
      'KYYYYYYK',
      'KYYYYooK',
      '.KoooooK',
      '..KKKK..',
    ],
  },
  {
    id: 'star', name: { vi: 'Ngôi sao', en: 'Star' }, category: 'item',
    rows: [
      '...y...',
      '...Y...',
      'YYYYYYY',
      '.YYYYY.',
      '..YYY..',
      '.YY.YY.',
      '.Y...Y.',
    ],
  },
  {
    id: 'gem', name: { vi: 'Viên ngọc', en: 'Gem' }, category: 'item',
    rows: [
      '..KKKK..',
      '.KbbbbK.',
      'KbWbbbbK',
      'KbbbbbbK',
      'KbbbbBBK',
      '.KbbBBK.',
      '..KBBK..',
      '...KK...',
    ],
  },
  {
    id: 'potion', name: { vi: 'Bình thuốc', en: 'Potion' }, category: 'item',
    rows: [
      '..nn..',
      '..KK..',
      '.KpppK',
      'KpWpPK',
      'KpppPK',
      'KPPPPK',
      'KPPPPK',
      '.KKKK.',
    ],
  },
  {
    id: 'sword', name: { vi: 'Kiếm', en: 'Sword' }, category: 'item',
    rows: [
      '.s.',
      '.W.',
      '.W.',
      '.s.',
      'KKK',
      '.o.',
      '.o.',
      '.o.',
    ],
  },
  {
    id: 'bomb', name: { vi: 'Bom', en: 'Bomb' }, category: 'item',
    rows: [
      '....Y..',
      '...Y...',
      '..KKK..',
      '.KSSSK.',
      'KsSSSSK',
      'KSSSSSK',
      '.KKKKK.',
    ],
  },
  {
    id: 'chest', name: { vi: 'Rương', en: 'Chest' }, category: 'item',
    rows: [
      'KKKKKKKK',
      'KnnnnnnK',
      'KnnnnnnK',
      'KYYYYYYK',
      'KnnnYnnK',
      'KKKKKKKK',
    ],
  },
  {
    id: 'pine', name: { vi: 'Cây thông', en: 'Pine tree' }, category: 'nature',
    rows: [
      '...G...',
      '..GGG..',
      '.GGGGG.',
      '..GGG..',
      '.GGGGG.',
      'GGGGGGG',
      '...n...',
      '...n...',
    ],
  },
  {
    id: 'mushroom', name: { vi: 'Nấm', en: 'Mushroom' }, category: 'nature',
    rows: [
      '..RRR..',
      '.RWRWR.',
      'RWRRRWR',
      '.RRRRR.',
      '...n...',
      '..nnn..',
    ],
  },
  {
    id: 'slime', name: { vi: 'Slime', en: 'Slime' }, category: 'creature',
    rows: [
      '..KKKK..',
      '.KggggK.',
      'KgWggggK',
      'KgggggGK',
      'KgggggGK',
      'KGGGGGGK',
      '.KKKKKK.',
    ],
  },
  {
    id: 'grass_tile', name: { vi: 'Ô cỏ', en: 'Grass tile' }, category: 'tile',
    rows: [
      'gggGgggg',
      'gGgggggG',
      'ggggGggg',
      'gggggGgg',
      'GgggggGG',
      'ggGgggGg',
      'gggGgggg',
      'gGgggGgg',
    ],
  },
];

/** Toàn bộ asset có sẵn: bộ gốc, thư viện Assets Helper và 100 asset mở rộng (nhân vật, trang phục, trang bị, bối cảnh). */
const BUILTIN_ASSETS: ReadonlyArray<Omit<PixelAsset, 'license'>> = [...CORE_ASSETS, ...LIBRARY_ASSETS, ...LIBRARY_ASSETS_EXT];

/** Asset có sẵn lấy giấy phép CC0 mặc định. */
export function builtinAsset(a: Omit<PixelAsset, 'license'>): PixelAsset {
  return { ...a, license: ASSET_LICENSE };
}

export const ASSETS: readonly PixelAsset[] = BUILTIN_ASSETS.map(builtinAsset);

export function getAsset(id: string): PixelAsset | undefined {
  return ASSETS.find((a) => a.id === id);
}

/** Chuyển asset thành bộ đệm RGBA. Ném lỗi nếu lưới sai độ rộng hoặc có ký tự lạ. */
export function assetToBuffer(asset: PixelAsset): { buf: PixelBuffer; width: number; height: number } {
  if (asset.bitmap) {
    return { buf: asset.bitmap.buf.slice() as PixelBuffer, width: asset.bitmap.width, height: asset.bitmap.height };
  }
  const rows = asset.rows ?? [];
  const width = rows[0]?.length ?? 0;
  const height = rows.length;
  const buf = new Uint8ClampedArray(width * height * 4) as PixelBuffer;
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Asset ${asset.id}: dòng ${y} có độ rộng ${row.length}, cần ${width}`);
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const hex = ASSET_PALETTE[ch];
      if (!hex) throw new Error(`Asset ${asset.id}: ký tự "${ch}" không có trong bảng màu`);
      const c = hexToRgba(hex);
      putPixel(buf, width, height, x, y, c);
    }
  });
  return { buf, width, height };
}

/** Dán asset vào một ô, tại (x, y) của khung. Pixel trong suốt của asset không ghi đè nội dung cũ. */
export function stampAsset(doc: PixelDocument, frameId: string, layerId: string, asset: PixelAsset, x: number, y: number): PixelDocument {
  const { buf, width, height } = assetToBuffer(asset);
  const target = cloneCel(doc, frameId, layerId);
  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const si = (sy * width + sx) * 4;
      if (buf[si + 3] === 0) continue;
      putPixel(target, doc.width, doc.height, x + sx, y + sy, [buf[si], buf[si + 1], buf[si + 2], buf[si + 3]]);
    }
  }
  return setCel(doc, frameId, layerId, target);
}

/** Vị trí căn giữa của asset trong khung. */
export function centreOf(doc: PixelDocument, asset: PixelAsset): { x: number; y: number } {
  const { width, height } = assetSize(asset);
  return { x: Math.floor((doc.width - width) / 2), y: Math.floor((doc.height - height) / 2) };
}

/** Thêm một lớp mới chứa asset, dán tại trung tâm khung hiện tại. Trả về tài liệu và id lớp mới. */
export function insertAssetAsLayer(
  doc: PixelDocument, frameId: string, asset: PixelAsset, name: string,
): { doc: PixelDocument; layerId: string | null } {
  const next = addLayer(doc, name);
  if (next === doc) return { doc, layerId: null };
  const layerId = next.layers[next.layers.length - 1].id;
  const { x, y } = centreOf(next, asset);
  return { doc: stampAsset(next, frameId, layerId, asset, x, y), layerId };
}

