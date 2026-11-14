import type { VideoJob } from '../types';

/**
 * Hình dạng job khi trả qua API riêng. Chỉ lộ các trường cần thiết,
 * không lộ options nội bộ (tham số pipeline, khóa dịch vụ, đường dẫn lưu trữ).
 */
export function presentJob(job: VideoJob) {
  const kind = job.kind ?? 'video';
  const hasFile = job.status === 'done' && kind !== 'prompt' && kind !== 'script' && !!job.output_key;
  const hasText = job.status === 'done' && (kind === 'prompt' || kind === 'script');

  return {
    id: job.id,
    kind,
    status: job.status,
    prompt: job.prompt,
    credit_cost: job.credit_cost,
    provider: job.provider,
    attempts: job.attempts,
    error: job.error ?? null,
    created_at: job.created_at,
    started_at: job.started_at ?? null,
    finished_at: job.finished_at ?? null,
    /** Có file để tải: gọi GET /api/v1/jobs/{id}/download (trả 302 tới link có chữ ký). */
    has_file: hasFile,
    /** Chỉ có với job kind prompt/script đã xong. */
    result_text: hasText ? (job.result_text ?? null) : null,
  };
}
