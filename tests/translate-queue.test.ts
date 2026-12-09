import { check } from './assert.ts';
import { parseTranslateResult, originalNameOf, shapeTranslateJob, summarizeTranslateJobs, type TranslateJobRow } from '../lib/admin/translate-queue.ts';

const base: TranslateJobRow = {
  id: 'j1', status: 'done', error: null, created_at: '2026-12-09T10:00:00Z', finished_at: '2026-12-09T10:20:00Z',
  options: { translate: { inputKey: 'source/x.mp4', publish: true, originalName: 'Phim tập 1.mp4' } },
  result_text: JSON.stringify({ title: 'Bài học bánh', fileName: 'bai-hoc-banh.mp4', sourceLanguage: 'zh', publicVideoId: 'v-1', publicKey: 'k.mp4', publicTitle: 'Bài học bánh' }),
};

export function runTranslateQueueTests() {
  console.log('\n--- Testing hàng chờ dịch video ---');
  const r = parseTranslateResult(base.result_text);
  check(r.title === 'Bài học bánh' && r.publicVideoId === 'v-1' && r.fileName === 'bai-hoc-banh.mp4', 'Đọc đúng tiêu đề, id video và tên file');
  check(r.publishError === null, 'Không có lỗi đăng thì publishError là null');
  check(parseTranslateResult('{hỏng').title === null, 'JSON hỏng không làm sập, trả về rỗng');
  check(parseTranslateResult(null).publicVideoId === null, 'Thiếu result_text thì trả về rỗng');
  check(parseTranslateResult('"chuỗi"').title === null, 'result_text không phải object thì trả về rỗng');
  console.log('✓ Đọc result_text an toàn');

  check(originalNameOf(base.options) === 'Phim tập 1.mp4', 'Lấy tên file gốc từ options');
  check(originalNameOf(null) === null && originalNameOf({ translate: 'x' }) === null, 'Options thiếu hoặc sai kiểu thì null');
  console.log('✓ Tên file gốc đúng');

  const v = shapeTranslateJob(base);
  check(v.statusLabel.vi === 'Xong' && v.tone === 'ok', 'Trạng thái done hiển thị Xong, màu ok');
  check(v.originalName === 'Phim tập 1.mp4' && v.title === 'Bài học bánh' && v.publicVideoId === 'v-1', 'Gộp đúng các trường hiển thị');
  const failed = shapeTranslateJob({ ...base, status: 'failed', error: 'ffmpeg lỗi', result_text: null, options: null });
  check(failed.tone === 'bad' && failed.error === 'ffmpeg lỗi' && failed.originalName === null, 'Job lỗi giữ thông báo lỗi, không có tên gốc');
  const unknown = shapeTranslateJob({ ...base, status: 'lạ' });
  check(unknown.tone === 'muted' && unknown.statusLabel.vi === 'lạ', 'Trạng thái lạ hiển thị nguyên và màu trung tính');
  console.log('✓ Gộp hiển thị đúng');

  const sum = summarizeTranslateJobs([v, failed, shapeTranslateJob({ ...base, id: 'j2', status: 'queued', result_text: null })]);
  check(sum.total === 3 && sum.done === 1 && sum.failed === 1 && sum.queued === 1 && sum.published === 1, 'Tóm tắt đếm đúng theo trạng thái và số video đã đăng');
  console.log('✓ Tóm tắt hàng chờ đúng');
}
