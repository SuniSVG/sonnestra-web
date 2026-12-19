import { check } from './assert';
import { VIDEO_DURATIONS, CREDIT_COST_MATRIX, videoCreditCost, durationLabel, videoChunksOf, MAX_VIDEO_SECONDS } from '../config/pricing';
import { createJobSchema } from '../lib/validations/api';
import { lookGraphSchema } from '../lib/lookbook-graph';

export function runVideoDurationTests() {
  console.log('\n--- Video duration up to 30s ---');
  check(MAX_VIDEO_SECONDS === 30, 'Thời lượng tối đa phải là 30 giây');
  check(VIDEO_DURATIONS.length === 6 && VIDEO_DURATIONS[0] === '5s' && VIDEO_DURATIONS[5] === '30s', 'Danh sách thời lượng 5s..30s');
  check(CREDIT_COST_MATRIX.length === VIDEO_DURATIONS.length * 2, 'Mỗi thời lượng có giá 720p và 1080p');
  console.log('✓ danh sách thời lượng và ma trận giá');

  check(videoChunksOf('30s') === 6 && videoChunksOf('5s') === 1, 'Số đoạn: 30s = 6, 5s = 1');
  check(videoCreditCost('wan', '30s', '720p') === 60, 'Wan 30s 720p = 60 credit');
  check(videoCreditCost('wan', '30s', '1080p') === 90, 'Wan 30s 1080p = 90 credit');
  check(videoCreditCost('pika', '30s', '1080p') === 60, 'Pika luôn tính 720p: 30s = 60 credit');
  check(videoCreditCost('wan', '5s', '720p') === 10, 'Giá 5s không đổi');
  check(videoCreditCost('pika', '15s', '1080p') === 30, 'Giá 15s không đổi');
  console.log('✓ giá credit theo thời lượng');

  check(durationLabel('30s').includes('6 đoạn'), 'Nhãn 30s ghi 6 đoạn');
  check(durationLabel('5s').includes('1 đoạn'), 'Nhãn 5s ghi 1 đoạn');
  console.log('✓ nhãn thời lượng');

  const job = (d: string) => createJobSchema.safeParse({ kind: 'video', prompt: 'Một cô gái đi trên phố buổi sáng', duration: d });
  check(job('30s').success, 'Tạo video 30s phải được chấp nhận');
  check(job('25s').success, 'Tạo video 25s phải được chấp nhận');
  check(!job('35s').success, 'Tạo video 35s phải bị từ chối');
  check(!job('45s').success, 'Tạo video 45s phải bị từ chối');
  console.log('✓ schema tạo video nhận 5s..30s');

  const graph = (d: string) => ({
    version: 1 as const,
    nodes: [
      { id: 'flat', type: 'flatlay' as const, inputs: [], params: { outfits: ['black cropped jacket'] } },
      { id: 'look', type: 'tryon' as const, inputs: ['flat'], params: {} },
      { id: 'vid', type: 'video' as const, inputs: ['look'], params: { duration: d, resolution: '720p' } },
    ],
  });
  check(lookGraphSchema.safeParse(graph('30s')).success, 'Node video lookbook 30s hợp lệ');
  check(!lookGraphSchema.safeParse(graph('35s')).success, 'Node video lookbook 35s bị từ chối');
  console.log('✓ graph lookbook nhận 30s');
  console.log('All video duration tests passed!\n');
}
