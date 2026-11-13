import { check } from './assert.ts';
import {
  countLookGenerations,
  countLookVideos,
  defaultLookGraph,
  lookGraphSchema,
  lookbookVideoCreditCost,
} from '../lib/lookbook-graph.ts';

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

  // Node video: 1 video cho mỗi look, nối từ node Lookbook (tryon)
  const withVideo = {
    version: 1 as const,
    nodes: [
      { id: 'flat', type: 'flatlay' as const, inputs: [], params: { outfits: ['black jacket', 'cream sweater'] } },
      { id: 'look', type: 'tryon' as const, inputs: ['flat'], params: {} },
      { id: 'video-1', type: 'video' as const, inputs: ['look'], params: { duration: '5s', resolution: '720p', motion: '' } },
    ],
  };
  check(lookGraphSchema.safeParse(withVideo).success, 'graph có video nối từ Lookbook phải hợp lệ');
  check(countLookVideos(withVideo) === 2, 'video 5s cho 2 look phải tạo 2 video');
  check(lookbookVideoCreditCost(withVideo) === 20, '2 video 5s 720p phải tốn 20 token');
  check(countLookGenerations(withVideo) === 4, 'video không được tính vào số ảnh');

  const videoNotFromLook = {
    version: 1 as const,
    nodes: [
      { id: 'flat', type: 'flatlay' as const, inputs: [], params: { outfits: ['black jacket'] } },
      { id: 'look', type: 'tryon' as const, inputs: ['flat'], params: {} },
      { id: 'video-1', type: 'video' as const, inputs: ['flat'], params: { duration: '5s', resolution: '720p' } },
    ],
  };
  check(!lookGraphSchema.safeParse(videoNotFromLook).success, 'video không nối từ tryon phải bị từ chối');

  const badDuration = {
    version: 1 as const,
    nodes: [
      { id: 'flat', type: 'flatlay' as const, inputs: [], params: { outfits: ['black jacket'] } },
      { id: 'look', type: 'tryon' as const, inputs: ['flat'], params: {} },
      { id: 'video-1', type: 'video' as const, inputs: ['look'], params: { duration: '35s', resolution: '720p' } },
    ],
  };
  check(!lookGraphSchema.safeParse(badDuration).success, 'thời lượng video lạ phải bị từ chối');

  console.log('✓ Lookbook graph (web) passed');

  // Bối cảnh: chữ và ảnh địa điểm đi trong params của node tryon
  const U = '0a1b2c3d-0a1b-0a1b-0a1b-0a1b2c3d4e5f';
  const withScene = (params: Record<string, unknown>) => ({
    version: 1 as const,
    nodes: [{ id: 'look', type: 'tryon' as const, inputs: [], params: { outfits: ['black jacket'], ...params } }],
  });
  check(lookGraphSchema.safeParse(withScene({ scene: 'riverside at dusk', sceneRef: `${U}/${U}.jpg` })).success, 'bối cảnh hợp lệ phải qua');
  check(lookGraphSchema.safeParse(withScene({ sceneRef: null })).success, 'sceneRef null được phép');
  check(!lookGraphSchema.safeParse(withScene({ sceneRef: '../../etc/passwd' })).success, 'sceneRef sai định dạng bị từ chối');
  check(!lookGraphSchema.safeParse(withScene({ scene: 'x'.repeat(201) })).success, 'mô tả bối cảnh quá dài bị từ chối');
  console.log('✓ Bối cảnh trong graph');
}
