import { z } from 'zod';

export const settingsSchema = z.object({
  defaultRatio: z.enum(['9:16', '16:9', '1:1']).optional(),
  defaultResolution: z.enum(['720p', '1080p']).optional(),
});

export type UserSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS = {
  defaultRatio: '9:16',
  defaultResolution: '720p',
} as const satisfies Required<UserSettings>;

export const profilePatchSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, 'Tên hiển thị không được để trống.')
    .max(60, 'Tên hiển thị tối đa 60 ký tự.')
    .optional(),
  settings: settingsSchema.optional(),
});

/** Chỉ giữ các khóa cài đặt hợp lệ, bỏ mọi thứ khác lưu trong JSON. */
export function sanitizeSettings(raw: unknown): UserSettings {
  const parsed = settingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : {};
}
