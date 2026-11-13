import { check } from './assert.ts';
import {
  boardHeight, expectedItemCount, finishSummary, groupResults, layoutBoards, progressPercent, summarizeItems, waitingNotice,
} from '../lib/lookbook-progress.ts';

export function runLookbookProgressTests() {
  console.log('\n--- Lookbook progress (web) ---');

  const items = [
    { kind: 'sheet', url: 'u1' },
    { kind: 'look', url: 'u2' },
    { kind: 'look', error: 'lỗi' },
    { kind: 'look', skipped: true, error: 'Bỏ qua' },
    { kind: 'grid', url: 'u5' },
    { kind: 'video', error: 'lỗi video' },
  ];
  const s = summarizeItems(items);
  check(s.ok === 3 && s.failed === 2 && s.skipped === 1, 'đếm ok/lỗi/bỏ qua');
  check(s.settled === 6, 'tổng mục đã có kết quả');
  check(s.imagesOk === 2, 'ảnh thành công không tính bảng tổng và video');
  check(s.imagesUnfinished === 2, 'ảnh không ra gồm lỗi và bỏ qua, không tính video');

  // Bảng tổng là một mục kết quả nhưng không nằm trong số ảnh tính token
  check(expectedItemCount({ generations: 3, sheets: 1, videoClips: 2, items: [] }) === 4, 'có bảng tổng: dự kiến +1');
  // Video do n8n dựng: worker không tạo mục video nên không được chờ chúng
  check(expectedItemCount({ generations: 3, sheets: 0, videoClips: 2, items: [{ kind: 'look', url: 'x' }] }) === 3, 'chưa thấy mục video: không tính video');
  check(expectedItemCount({ generations: 3, sheets: 0, videoClips: 2, items: [{ kind: 'video' }] }) === 5, 'worker tạo video (wan): tính video');

  check(progressPercent({ settled: 3, expected: 6, finished: false }) === 50, '3/6 = 50%');
  check(progressPercent({ settled: 6, expected: 6, finished: false }) === 98, 'chưa kết thúc thì không chạm 100%');
  check(progressPercent({ settled: 4, expected: 6, finished: true }) === 100, 'xong là 100% dù thiếu mục video');
  check(progressPercent({ settled: 0, expected: 0, finished: false }) === 8, 'chưa biết tổng: mức tối thiểu');

  check(waitingNotice({ status: 'queued', requeued: false, attempts: 0 }) === null, 'job mới xếp hàng: không có thông báo');
  check(/tạm hết lượt GPU/.test(waitingNotice({ status: 'queued', requeued: true, attempts: 1 }) ?? ''), 'về hàng đợi do quota: có giải thích');
  check(/lần 2/.test(waitingNotice({ status: 'running', requeued: true, attempts: 2 }) ?? ''), 'chạy lại: báo số lần');
  check(waitingNotice({ status: 'done', requeued: true, attempts: 3 }) === null, 'đã xong: không còn thông báo chờ');

  check(finishSummary(summarizeItems([])) === null, 'chưa có mục: không tóm tắt');
  check(finishSummary(summarizeItems([{ url: 'a' }, { url: 'b' }])) === 'Hoàn tất: 2/2 mục thành công.', 'tóm tắt thành công hết');
  check(/1 mục lỗi/.test(finishSummary(summarizeItems([{ url: 'a' }, { kind: 'look', error: 'x' }])) ?? ''), 'tóm tắt có lỗi');


  // Bảng kết quả trên canvas
  const mixed = [
    { kind: 'video', url: 'v1' },
    { kind: 'look', url: 'l1' },
    { kind: 'sheet', url: 's1' },
    { kind: 'look', url: 'l2' },
    { kind: 'face', url: 'f1' },
    { kind: 'grid', url: 'g1' },
  ];
  const groups = groupResults(mixed);
  check(groups.map((g) => g.key).join() === 'base,look,grid,video', 'thứ tự bảng: nhân vật, look, bảng tổng, video');
  check(groups[0].items.length === 2 && groups[1].items.length === 2, 'sheet và face gom vào bảng nhân vật');
  check(groups[1].items[0].url === 'l1' && groups[1].items[1].url === 'l2', 'giữ thứ tự tạo trong bảng');
  check(groupResults([]).length === 0, 'không có kết quả: không có bảng');
  check(groupResults([{ kind: null, url: 'x' }])[0].key === 'look', 'kind rỗng coi là look');

  check(boardHeight(1) === boardHeight(3), '1 đến 3 ảnh: cùng một hàng');
  check(boardHeight(4) > boardHeight(3), 'sang hàng thứ hai thì cao hơn');
  const placed = layoutBoards(groups, 100, 50);
  check(placed[0].y === 50 && placed.every((p) => p.x === 100), 'cột dọc bắt đầu đúng chỗ');
  check(placed[1].y === placed[0].y + placed[0].h + 36, 'các bảng không chồng lên nhau');

  console.log('✓ Lookbook progress (web) passed');
}
