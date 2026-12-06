import { check } from './assert.ts';
import { createJobSchema } from '../lib/validations/api.ts';
import { minimalAdsCreditCost, minimalAdsProviderLabel } from '../config/pricing.ts';
import { maxReferenceImages } from '../lib/reference-limits.ts';
import { parseMinimalResult, timelineTotal } from '../lib/minimal-ads/contract.ts';
import { parseDataCsv, parseNumber } from '../lib/minimal-ads/csv.ts';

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
}

