import { z } from 'zod';
import { FILM_UPLOAD_MAX_BYTES } from '../film/upload-ticket';

/** Yêu cầu cấp vé upload. Chỉ admin mới gọi được (kiểm tra ở route). */
export const filmTicketRequestSchema = z.object({
  jobId: z.string().uuid('Mã job không hợp lệ.'),
  nodeId: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{0,23}$/, 'Mã node chỉ gồm chữ thường, số và dấu gạch ngang.'),
  index: z.number().int().min(1, 'Số thứ tự từ 1 đến 12.').max(12, 'Số thứ tự từ 1 đến 12.'),
  sha256: z.string().regex(/^[0-9a-f]{64}$/, 'Checksum không hợp lệ.'),
  size: z
    .number()
    .int()
    .positive('File rỗng.')
    .max(FILM_UPLOAD_MAX_BYTES, 'File vượt quá 300 MB.'),
});

export const filmListQuerySchema = z.object({
  jobId: z.string().uuid('Mã job không hợp lệ.'),
});

/** Xóa một file: tên file phải đúng dạng VPS đặt cho job đó (`<jobId>_film-….mp4`), không có dấu đường dẫn. */
export const filmDeleteQuerySchema = z
  .object({
    jobId: z.string().uuid('Mã job không hợp lệ.'),
    file: z
      .string()
      .max(200, 'Tên file không hợp lệ.')
      .regex(/^[0-9a-f-]{36}_film-[A-Za-z0-9._-]+\.mp4$/, 'Tên file không hợp lệ.'),
  })
  .refine((d) => d.file.startsWith(`${d.jobId}_film-`), {
    message: 'File không thuộc job này.',
    path: ['file'],
  });

/** Tên và mô tả phim của một job. Giới hạn trùng với bảng public_videos để sau này đăng công khai không bị cắt. */
export const filmMetaSchema = z.object({
  jobId: z.string().uuid('Mã job không hợp lệ.'),
  title: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1, 'Nhập tên phim.').max(200, 'Tên phim tối đa 200 ký tự.')),
  description: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().max(2000, 'Mô tả tối đa 2000 ký tự.')),
});
