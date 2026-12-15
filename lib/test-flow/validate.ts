import { z } from 'zod';

const PROJECT_HOSTS = ['labs.google', 'flow.google.com'];

/** Dữ liệu từ form /test. Server tự gắn output_dir, không nhận đường dẫn file từ client. */
export const flowTestGenerateSchema = z
  .object({
    kind: z.enum(['video', 'image']),
    prompt: z.string().trim().min(1, 'Thiếu mô tả cảnh').max(2000, 'Mô tả quá dài (tối đa 2000 ký tự)'),
    model: z.string().trim().min(1).max(80),
    ratio: z.enum(['9:16', '16:9', '1:1', '4:3', '3:4']),
    duration: z.union([z.literal(4), z.literal(6), z.literal(8), z.literal(10)]).optional(),
    count: z.number().int().min(1).max(4).optional(),
    project_url: z
      .string()
      .trim()
      .url('Link project không hợp lệ')
      .refine((u) => {
        try {
          return PROJECT_HOSTS.includes(new URL(u).hostname);
        } catch {
          return false;
        }
      }, 'Link project phải là labs.google hoặc flow.google.com'),
    auto_confirm: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'video' && v.duration === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['duration'], message: 'Thiếu thời lượng video' });
    }
    if (v.kind === 'video' && v.ratio !== '9:16' && v.ratio !== '16:9') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['ratio'], message: 'Video chỉ hỗ trợ 9:16 hoặc 16:9' });
    }
  });

export type FlowTestGenerateInput = z.infer<typeof flowTestGenerateSchema>;

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidJobId(id: string): boolean {
  return JOB_ID.test(id);
}

/** Tên file phải là một tên thuần, không có thư mục (chặn path traversal). */
export function isSafeFileName(name: string): boolean {
  return name.length > 0 && name.length <= 255 && !name.includes('/') && !name.includes('\\') && name !== '..' && name !== '.';
}
