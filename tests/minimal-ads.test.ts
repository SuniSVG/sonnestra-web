import { check } from './assert.ts';
import { createJobSchema } from '../lib/validations/api.ts';
import { minimalAdsCreditCost, minimalAdsProviderLabel } from '../config/pricing.ts';
import { maxReferenceImages } from '../lib/reference-limits.ts';
import { parseMinimalResult, timelineTotal, MINIMAL_MOTIONS, MOTION_NAME, MOTION_GROUPS } from '../lib/minimal-ads/contract.ts';
import { parseDataCsv, parseNumber } from '../lib/minimal-ads/csv.ts';
import { buildShotLibrary, filterShotLibrary, voiceLabelOf } from '../lib/minimal-ads/library.ts';
import { VIENEU_VOICE_IDS } from '../lib/vieneu/voice-ids.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { VideoJob } from '../lib/types/index.ts';

const USER = '11111111-1111-4111-8111-111111111111';
const IMG = `${USER}/22222222-2222-4222-8222-222222222222.png`;

function body(overrides: Record<string, unknown> = {}, ma: Record<string, unknown> = {}) {
  return {
    kind: 'minimal_ads',
    prompt: 'Serum vitamin C | Không cồn, dịu nhẹ',
    minimalAds: { lines: ['Serum vitamin C làm sáng da', 'Không cồn, dịu nhẹ'], images: [IMG], aspectRatio: '9:16', ...ma },
    ...overrides,
  };
}

export function runMinimalAdsTests() {
  console.log('\n--- Minimal Ads ---');

  const ok = createJobSchema.safeParse(body());
  check(ok.success, 'Minimal Ads hợp lệ phải qua schema');
  if (ok.success) {
    check(ok.data.minimalAds?.subtitles === true, 'Phụ đề mặc định là bật');
    check(ok.data.minimalAds?.lines.length === 2, 'Giữ nguyên số cảnh');
  }
  console.log('✓ Schema nhận Minimal Ads hợp lệ và bật phụ đề mặc định');

  check(!createJobSchema.safeParse(body({}, { lines: [] })).success, 'Không có cảnh nào phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { lines: Array(7).fill('Một cảnh') })).success, 'Quá 6 cảnh phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { lines: ['   '] })).success, 'Cảnh rỗng sau khi cắt khoảng trắng phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { lines: ['x'.repeat(161)] })).success, 'Câu quá 160 ký tự phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { images: [] })).success, 'Không có ảnh sản phẩm phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { images: ['../../etc/passwd'] })).success, 'Đường dẫn ảnh sai định dạng phải bị từ chối');
  check(!createJobSchema.safeParse(body({}, { aspectRatio: '4:3' })).success, 'Tỉ lệ ngoài danh sách phải bị từ chối');
  console.log('✓ Schema chặn số cảnh, độ dài câu, ảnh và tỉ lệ không hợp lệ');

  check(minimalAdsCreditCost() > 0, 'Giá Minimal Ads phải dương');
  check(minimalAdsProviderLabel() === 'vieneu-ffmpeg', 'Nhãn nhà cung cấp Minimal Ads');
  check(maxReferenceImages({ kind: 'minimal_ads' }) === 0, 'Minimal Ads không nhận ảnh tham chiếu riêng');
  console.log('✓ Giá, nhãn và giới hạn ảnh tham chiếu đúng');

  // result_text: timeline và shot, bỏ qua dữ liệu hỏng thay vì làm vỡ giao diện
  const good = JSON.stringify({
    timeline: [{ index: 1, start: 0, end: 2.5, duration: 2.5, line: 'Một', image: IMG, voiceSeconds: 2 }],
    shots: [{ index: 1, key: `${USER}/job-shot1.mp4`, duration: 2.5 }, { bad: true }],
  });
  const parsed = parseMinimalResult(good);
  check(parsed !== null, 'result_text hợp lệ phải đọc được');
  check(parsed?.timeline.length === 1 && parsed?.shots.length === 1, 'Bỏ được mục shot sai dạng');
  check(parseMinimalResult(null) === null, 'Không có result_text thì trả null');
  check(parseMinimalResult('{not json') === null, 'JSON hỏng thì trả null');
  check(parseMinimalResult('{"timeline":"x"}') === null, 'Sai kiểu timeline thì trả null');
  check(timelineTotal(parsed!.timeline) === 2.5, 'Tổng thời lượng tính từ timeline');
  console.log('✓ Đọc timeline và shot từ result_text, bỏ qua dữ liệu hỏng');

  // Mẫu dựng: mặc định 'minimal', nhận 'split', từ chối mẫu lạ
  const def = createJobSchema.safeParse(body());
  check(def.success && def.data.minimalAds?.template === 'minimal', 'Mẫu mặc định là minimal');
  const split = createJobSchema.safeParse(body({}, { template: 'split' }));
  check(split.success && split.data.minimalAds?.template === 'split', 'Nhận mẫu split');
  check(!createJobSchema.safeParse(body({}, { template: 'neon' })).success, 'Mẫu lạ phải bị từ chối');
  const mDef = createJobSchema.safeParse(body());
  check(mDef.success && mDef.data.minimalAds?.motion === 'auto', 'Chuyển động mặc định là auto');
  const mPan = createJobSchema.safeParse(body({}, { motion: 'pan_left' }));
  check(mPan.success && mPan.data.minimalAds?.motion === 'pan_left', 'Giữ nguyên chuyển động đã chọn (không bị schema bỏ mất)');
  check(!createJobSchema.safeParse(body({}, { motion: 'spin' })).success, 'Chuyển động lạ phải bị từ chối');
  // Danh sách phải khớp đúng 47 shot của VPS (engine/shot-presets.ts), để web không chọn được thứ VPS không dựng
  const VPS_SHOTS = ['push_in','punch_in','pull_out','pan_left','pan_right','detail_push','hold','tilt_up','tilt_down','diagonal_rise','diagonal_fall','orbit_lite','handheld_drift','rise_from_base','macro_label','reveal_wide','corner_ken_burns','left_third_push','right_third_reveal','ease_in_close','hook_snap','slow_breath','dolly_in_steady','dolly_out_steady','tight_pulse','soft_settle','fast_end_push','drift_up_left','drift_down_right','sweep_left_slow','sweep_right_slow','vertical_rise_long','vertical_drop_long','swipe_left','swipe_right','jitter_tight','spiral_in','top_corner_reveal','bottom_corner_reveal','corner_zoom_out','macro_drift','center_breath_out','slow_pulse','zoom_pop','wobble_settle','pulse_end_hold','hold_then_push'];
  check(MINIMAL_MOTIONS.length === 48 && VPS_SHOTS.every((id) => (MINIMAL_MOTIONS as readonly string[]).includes(id)), 'Web có đủ 47 shot của VPS và auto');
  check(MINIMAL_MOTIONS.every((id) => MOTION_NAME[id].vi && MOTION_NAME[id].en && MOTION_NAME[id].hint.vi && MOTION_NAME[id].hint.en), 'Mỗi shot có tên và mô tả tiếng Việt, tiếng Anh');
  check(MOTION_GROUPS.flatMap((g) => g.ids).length === 48, 'Nhóm chọn chuyển động phủ đủ 48 mục');
  console.log('✓ Chuyển động: 47 shot khớp VPS, có tên và nhóm hai ngôn ngữ');
  console.log('✓ Mẫu dựng: mặc định minimal, nhận split, chặn mẫu lạ');

  // Tài sản: logo phải thuộc tài khoản, bảng CSV đọc đúng, lỗi được báo rõ
  check(createJobSchema.safeParse(body({}, { logo: IMG })).success, 'Logo đúng định dạng phải qua schema');
  check(!createJobSchema.safeParse(body({}, { logo: '../x.png' })).success, 'Logo sai định dạng phải bị từ chối');
  const withData = createJobSchema.safeParse(body({}, { data: 'Tháng,Doanh thu\nT1,120\nT2,340', charts: 'auto', exportFull: false }));
  check(withData.success && withData.data.minimalAds?.charts === 'auto' && withData.data.minimalAds?.exportFull === false, 'Bảng và tuỳ chọn xuất được giữ nguyên');
  check(createJobSchema.safeParse(body({}, { exportFull: undefined })).success && createJobSchema.safeParse(body()).data?.minimalAds?.exportFull === false, 'Mặc định chỉ xuất từng shot');
  check(!createJobSchema.safeParse(body({}, { data: 'x'.repeat(20001) })).success, 'Bảng quá 20KB phải bị từ chối');
  const ds = parseDataCsv('Tháng,Doanh thu\nT1,120\nT2,340');
  check(ds.ok && ds.dataset.columns.length === 1 && ds.dataset.rows[1].values['Doanh thu'] === 340, 'CSV đọc đúng số');
  const bad = parseDataCsv('Tên,Ghi chú\nA,xin chào');
  check(!bad.ok && bad.error.includes('cột số'), 'CSV không có cột số báo lỗi rõ');
  check(parseNumber('1.234') === 1234 && parseNumber('12.5') === 12.5, 'Quy tắc số khớp với worker');
  console.log('✓ Tài sản: logo, bảng CSV và tuỳ chọn xuất theo shot');

  // Giọng đọc: 25 giọng theo tên, khớp với voices.json; giọng lạ bị từ chối
  const catalog = JSON.parse(readFileSync(join(process.cwd(), 'public/vieneu/voices.json'), 'utf-8'));
  const catalogIds = Object.keys(catalog.presets).sort();
  check(VIENEU_VOICE_IDS.length === 25, 'Phải có đúng 25 giọng');
  check(JSON.stringify([...VIENEU_VOICE_IDS].sort()) === JSON.stringify(catalogIds), 'Danh sách giọng phải khớp voices.json');
  check(createJobSchema.safeParse(body({}, { voice: 'Trúc Ly' })).success, 'Giọng hợp lệ phải qua schema');
  check(!createJobSchema.safeParse(body({}, { voice: 'Giọng không tồn tại' })).success, 'Giọng ngoài 25 giọng phải bị từ chối');
  check(createJobSchema.safeParse(body({}, { gender: 'nam' })).success, 'Job cũ dùng gender vẫn phải qua schema');
  console.log('✓ Giọng đọc: 25 giọng khớp voices.json, giọng lạ bị chặn');

  // Thư viện tổng: gom shot từ nhiều video, mới nhất trước, lọc đúng
  const mkJob = (id: string, createdAt: string, ma: Record<string, unknown> | null, shots: number, extra: Partial<VideoJob> = {}): VideoJob => ({
    id,
    user_id: USER,
    status: 'done',
    kind: 'minimal_ads',
    prompt: `Quảng cáo ${id}`,
    options: { duration: '5s', aspectRatio: '9:16', resolution: '720p', style: '', ...(ma ? { minimalAds: ma } : {}) } as VideoJob['options'],
    credit_cost: 1,
    provider: 'vieneu-ffmpeg',
    attempts: 1,
    created_at: createdAt,
    result_text: JSON.stringify({
      timeline: Array.from({ length: shots }, (_, i) => ({ index: i + 1, start: i, end: i + 1, duration: 1, line: `Câu ${id} ${i + 1}`, image: IMG, voiceSeconds: 1 })),
      shots: Array.from({ length: shots }, (_, i) => ({ index: i + 1, key: `${USER}/${id}-${i + 1}.mp4`, duration: 1 })),
    }),
    ...extra,
  } as VideoJob);
  const jobs = [
    mkJob('old', '2026-01-01T00:00:00Z', { gender: 'nu', aspectRatio: '16:9', template: 'split' }, 2),
    mkJob('new', '2026-03-01T00:00:00Z', { voice: 'Trúc Ly', aspectRatio: '1:1', template: 'minimal' }, 3, { output_key: 'k' }),
    mkJob('failed', '2026-04-01T00:00:00Z', { voice: 'Hải Đăng' }, 2, { status: 'failed' }),
  ];
  const lib = buildShotLibrary(jobs);
  check(lib.length === 5, 'Chỉ gom shot của video đã xong (5 shot)');
  check(lib[0].jobId === 'new' && lib[0].index === 1, 'Mới nhất đứng trước');
  check(lib.find((s) => s.jobId === 'new')?.voice === 'Trúc Ly', 'Ghi đúng tên giọng');
  check(lib.find((s) => s.jobId === 'old')?.voice === 'Nữ (cũ)', 'Job cũ ghi rõ là giọng cũ');
  check(lib.find((s) => s.jobId === 'new')?.aspectRatio === '1:1' && lib.find((s) => s.jobId === 'old')?.aspectRatio === '16:9', 'Mỗi shot giữ tỉ lệ của video');
  check(lib.find((s) => s.jobId === 'new')?.hasCombined === true, 'Đánh dấu video đã có bản ghép');
  check(voiceLabelOf(undefined) === 'Mặc định', 'Không có tuỳ chọn thì là giọng mặc định');
  check(filterShotLibrary(lib, { voice: 'Trúc Ly' }).length === 3, 'Lọc theo giọng');
  check(filterShotLibrary(lib, { template: 'split' }).length === 2, 'Lọc theo mẫu');
  check(filterShotLibrary(lib, { aspectRatio: '16:9' }).length === 2, 'Lọc theo tỉ lệ');
  check(filterShotLibrary(lib, { query: 'câu old' }).length === 2, 'Tìm theo nội dung câu, không phân biệt hoa thường');
  check(filterShotLibrary(lib, { query: 'quảng cáo new' }).length === 3, 'Tìm theo prompt');
  check(buildShotLibrary([{ ...jobs[0], result_text: '{bad' }]).length === 0, 'Dữ liệu hỏng bị bỏ qua');
  console.log('✓ Thư viện tổng: gom, sắp xếp, lọc và bỏ qua dữ liệu hỏng');
}

