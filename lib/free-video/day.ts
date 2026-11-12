import { FREE_VIDEO } from '../../config/free-video';

/** Thời điểm bắt đầu ngày hôm nay theo giờ Việt Nam, trả về ISO (UTC). */
export function vietnamDayStart(now: Date = new Date()): string {
  const offsetMs = FREE_VIDEO.utcOffsetHours * 3600_000;
  const local = new Date(now.getTime() + offsetMs);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offsetMs).toISOString();
}
