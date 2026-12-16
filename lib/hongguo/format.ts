/** Định dạng số giây thành m:ss hoặc h:mm:ss. Trả về '' nếu không hợp lệ. */
export function formatDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '';
  const s = Math.round(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Tổng thời lượng ước tính dạng "~1 giờ 25 phút" hoặc "~45 phút". */
export function formatApproxTotal(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '';
  const minutes = Math.round(totalSec / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `~${m} phút`;
  return m === 0 ? `~${h} giờ` : `~${h} giờ ${m} phút`;
}

/** Số phim tải mỗi lượt cho mỗi mục (ban đầu và mỗi lần cuộn thêm). */
export const PAGE_STEP = 50;
