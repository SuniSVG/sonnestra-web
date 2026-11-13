import { check } from './assert.ts';
import { countLookGenerations, defaultLookGraph, lookGraphSchema } from '../lib/lookbook-graph.ts';

export function runLookbookGraphTests() {
  console.log('\n--- Lookbook graph (web) ---');

  const g = {
    version: 1 as const,
    nodes: [
      { id: 'char', type: 'char_sheet' as const, inputs: [], params: {} },
      { id: 'face', type: 'face_sheet' as const, inputs: [], params: {} },
      { id: 'flat', type: 'flatlay' as const, inputs: [], params: { outfits: ['black jacket', 'cream sweater'] } },
      { id: 'look', type: 'tryon' as const, inputs: ['char', 'face', 'flat'], params: {} },
    ],
  };
  check(lookGraphSchema.safeParse(g).success, 'graph hợp lệ phải qua schema');
  check(countLookGenerations(g) === 6, 'graph 2 bộ + 2 bảng phải tạo 6 ảnh');

  check(countLookGenerations(defaultLookGraph(['black blazer', 'white dress'])) === 3, 'graph mặc định: 1 bảng + 2 look');

  const badType = { version: 1, nodes: [{ id: 'a', type: 'ffmpeg', inputs: [], params: {} }] };
  check(!lookGraphSchema.safeParse(badType).success, 'loại node lạ phải bị từ chối');

  const badId = { version: 1, nodes: [{ id: 'Bad Id', type: 'char_sheet', inputs: [], params: {} }] };
  check(!lookGraphSchema.safeParse(badId).success, 'id node không hợp lệ phải bị từ chối');

  console.log('✓ Lookbook graph (web) passed');
}
