/**
 * Ảnh xem trước (khung đầu do FLUX.2 Klein tạo từ ảnh tham chiếu) của một job video.
 * Worker lưu ảnh vào storage và ghi `result_text = {"preview": "<output_key>"}` khi job đang chạy.
 * Hàm này không import server, dùng được cả phía trình duyệt.
 */
export interface PreviewableJob {
  id: string;
  kind?: string | null;
  result_text?: string | null;
}

/** output_key của ảnh xem trước, hoặc null nếu job không có. Chỉ áp dụng cho job video (kind video hoặc không có kind). */
export function previewKeyOf(job: PreviewableJob): string | null {
  if (job.kind && job.kind !== 'video') return null;
  if (!job.result_text) return null;
  try {
    const parsed = JSON.parse(job.result_text);
    return typeof parsed?.preview === 'string' && parsed.preview ? parsed.preview : null;
  } catch {
    return null;
  }
}

/** Đường dẫn trong web để xem ảnh xem trước (route này ký link và chuyển hướng). Null nếu không có ảnh. */
export function previewUrlOf(job: PreviewableJob): string | null {
  return previewKeyOf(job) ? `/api/jobs/${job.id}/preview` : null;
}
