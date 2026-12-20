import { z } from 'zod';
import { VIDEO_MODEL_IDS } from './models';

/** Tối đa số asset tham chiếu cho một yêu cầu. Khớp với MAX_REFERENCES bên bridge. */
export const MAX_REFERENCES = 4;

/** Tên file asset do bridge trả về: <uuid>.<ext>. */
const UPLOAD_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp|mp4|webm|mov)$/i;

/** Dữ liệu từ form /progen. Project do bridge trên VPS xoay vòng chọn, web không gửi project. */
export const progenGenerateSchema = z
  .object({
    kind: z.enum(['video', 'image']),
    prompt: z.string().trim().min(1, 'Thiếu mô tả cảnh').max(2000, 'Mô tả quá dài (tối đa 2000 ký tự)'),
    model: z.string().trim().min(1).max(80),
    ratio: z.enum(['9:16', '16:9', '1:1', '4:3', '3:4']),
    duration: z.union([z.literal(4), z.literal(6), z.literal(8), z.literal(10)]).optional(),
    count: z.number().int().min(1).max(4).optional(),
    reference_ids: z
      .array(z.string().regex(UPLOAD_NAME, 'Asset không hợp lệ'))
      .max(MAX_REFERENCES, `Tối đa ${MAX_REFERENCES} asset`)
      .default([]),
    auto_confirm: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'video' && v.duration === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['duration'], message: 'Thiếu thời lượng video' });
    }
    if (v.kind === 'video' && !VIDEO_MODEL_IDS.includes(v.model)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['model'], message: 'Model video không hợp lệ' });
    }
    if (v.kind === 'video' && v.ratio !== '9:16' && v.ratio !== '16:9') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['ratio'], message: 'Video chỉ hỗ trợ 9:16 hoặc 16:9' });
    }
  });

export type FlowTestGenerateInput = z.infer<typeof progenGenerateSchema>;

/** Phần mở rộng cho file tải lên: chỉ các đuôi bridge chấp nhận. */
export const UPLOAD_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'mp4', 'webm', 'mov'] as const;

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidJobId(id: string): boolean {
  return JOB_ID.test(id);
}

/** Tên file phải là một tên thuần, không có thư mục (chặn path traversal). */
export function isSafeFileName(name: string): boolean {
  return name.length > 0 && name.length <= 255 && !name.includes('/') && !name.includes('\\') && name !== '..' && name !== '.';
}
