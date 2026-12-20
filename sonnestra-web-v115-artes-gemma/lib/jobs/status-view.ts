import type { JobStatus } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

/**
 * Cách hiển thị trạng thái một job, dùng chung cho dashboard, trang chi tiết, trang tạo và trang ảnh.
 *
 * Quy tắc hoàn credit của hệ thống:
 *  - job lỗi: status 'failed' rồi chuyển sang 'refunded' khi credit đã được hoàn (refund_failed_job).
 *  - job bị hủy khi đang chờ: status 'cancelled', credit được hoàn đủ (cancel_queued_job).
 *  - credit_cost không đổi khi hoàn đủ, nên số đã hoàn = credit_cost.
 */

export type JobStatusTone = 'ok' | 'busy' | 'error' | 'refund' | 'muted';

export interface JobStatusView {
  status: JobStatus;
  /** Nhãn ngắn, ví dụ "Lỗi · đã hoàn credit". */
  label: string;
  /** Mô tả một câu cho người dùng biết chuyện gì đang xảy ra. */
  detail: string;
  tone: JobStatusTone;
  /** true khi job còn đang xử lý (hiện spinner). */
  spinning: boolean;
  /** true khi job đã kết thúc (không còn thay đổi nữa). */
  terminal: boolean;
  /** Số credit đã được hoàn về số dư, null nếu chưa hoàn. */
  refunded: number | null;
  /** true khi job lỗi nhưng hệ thống chưa ghi nhận hoàn credit. */
  refundPending: boolean;
}

interface JobLike {
  status: JobStatus;
  credit_cost?: number | null;
}

export function jobStatusView(job: JobLike, locale: Locale): JobStatusView {
  const v = (vi: string, e: string) => pick(locale, { vi, en: e });
  const cost = Math.max(0, Number(job.credit_cost ?? 0));
  const base = { status: job.status, spinning: false, terminal: true, refunded: null, refundPending: false };

  switch (job.status) {
    case 'queued':
      return { ...base, label: v('Trong hàng đợi', 'In queue'), detail: v('Đang chờ worker GPU xử lý.', 'Waiting for a GPU worker.'), tone: 'busy', spinning: true, terminal: false };
    case 'running':
      return { ...base, label: v('Đang tạo', 'Generating'), detail: v('Đang xử lý, trang sẽ tự cập nhật khi xong.', 'Processing. This page updates automatically when done.'), tone: 'busy', spinning: true, terminal: false };
    case 'done':
      return { ...base, label: v('Hoàn thành', 'Completed'), detail: v('Tác vụ đã xong.', 'The job is complete.'), tone: 'ok' };
    case 'refunded':
      return {
        ...base,
        label: v('Lỗi · đã hoàn credit', 'Failed · credits refunded'),
        detail: v(`Đã hoàn ${cost} credit về số dư của bạn.`, `${cost} credits were returned to your balance.`),
        tone: 'refund',
        refunded: cost,
      };
    case 'cancelled':
      return {
        ...base,
        label: v('Đã hủy · đã hoàn credit', 'Cancelled · credits refunded'),
        detail: v(`Đã hủy khi đang chờ. Đã hoàn ${cost} credit.`, `Cancelled while queued. ${cost} credits were returned.`),
        tone: 'muted',
        refunded: cost,
      };
    case 'failed':
    default:
      return {
        ...base,
        label: v('Lỗi · đang hoàn credit', 'Failed · refund pending'),
        detail: v('Hệ thống đang hoàn credit cho tác vụ này. Nếu sau vài phút chưa thấy credit, hãy báo lỗi.', 'The system is refunding this job. If credits have not returned after a few minutes, report the issue.'),
        tone: 'error',
        refundPending: true,
      };
  }
}

/** Lớp màu cho badge theo tone. */
export const TONE_BADGE: Record<JobStatusTone, string> = {
  ok: 'bg-[#34D399]/15 text-[#34D399]',
  busy: 'bg-[#FF9F1C]/15 text-[#FF9F1C]',
  error: 'bg-[#F87171]/15 text-[#F87171]',
  refund: 'bg-[#FBBF24]/15 text-[#FBBF24]',
  muted: 'bg-[#94A3B8]/15 text-[#94A3B8]',
};
