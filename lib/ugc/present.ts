import { generateMediaUrl } from '../storage';
import type { UgcVideoRow } from '../db/ugc';

/** Dạng video gửi ra trình duyệt. Không có output_key hay khóa nào lộ ra ngoài; chỉ có link đã ký (hết hạn 10 phút). */
export interface PresentedUgcVideo {
  id: string;
  runId: string;
  promptId: string;
  title: string;
  durationSec: number;
  creditCost: number;
  status: UgcVideoRow['status'];
  error: string | null;
  isDemo: boolean;
  playUrl: string | null;
  createdAt: string;
}

export function presentUgcVideo(row: UgcVideoRow, nowSeconds?: number): PresentedUgcVideo {
  let playUrl: string | null = null;
  if (row.status === 'ready') {
    if (row.is_demo && row.demo_src) {
      playUrl = row.demo_src;
    } else if (row.output_key) {
      try {
        playUrl = generateMediaUrl(row.output_key, nowSeconds);
      } catch {
        playUrl = null; // Thiếu cấu hình media: vẫn hiện trạng thái, chưa có link phát
      }
    }
  }
  return {
    id: row.id,
    runId: row.run_id,
    promptId: row.prompt_id,
    title: row.title,
    durationSec: row.duration_sec,
    creditCost: row.credit_cost,
    status: row.status,
    error: row.error,
    isDemo: row.is_demo,
    playUrl,
    createdAt: row.created_at,
  };
}

/** Khóa file đúng quy ước cho video UGC: "<userId>/ugc-<videoId>.mp4" (xem lib/storage.ts). */
export function expectedUgcOutputKey(userId: string, videoId: string): string {
  return `${userId}/ugc-${videoId}.mp4`;
}
