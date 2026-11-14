import { z } from 'zod';

/** Lĩnh vực sáng tạo người dùng chọn. Dùng để cá nhân hóa gợi ý trên trang Hồ sơ. */
export const NICHES = [
  { value: 'education', label: 'Giáo dục', tip: 'Video giải thích ngắn 30–60 giây thường giữ người xem tốt hơn. Hãy mở đầu bằng một câu hỏi.', labelEn: 'Education', tipEn: 'Short 30–60 second explainer videos usually keep viewers longer. Open with a question.' },
  { value: 'ecommerce', label: 'Bán hàng', tip: 'Dùng ảnh sản phẩm làm ảnh tham chiếu để giữ đúng hình dáng và màu sắc sản phẩm.', labelEn: 'Retail', tipEn: 'Use product photos as reference images to keep the product shape and colors accurate.' },
  { value: 'entertainment', label: 'Giải trí', tip: 'Thử nhiều phong cách trên cùng một ý tưởng để tìm giọng quay phù hợp nhất.', labelEn: 'Entertainment', tipEn: 'Try several styles on the same idea to find the best visual voice.' },
  { value: 'news', label: 'Tin tức', tip: 'Giữ câu lệnh ngắn gọn, nêu rõ bối cảnh và góc nhìn để video không bị lan man.', labelEn: 'News', tipEn: 'Keep prompts short and state the context and point of view so the video stays focused.' },
  { value: 'travel', label: 'Du lịch', tip: 'Chọn tỷ lệ 9:16 cho video dọc và dùng ảnh địa điểm làm tham chiếu để tăng độ chân thực.', labelEn: 'Travel', tipEn: 'Choose 9:16 for vertical video and use location photos as references to add realism.' },
  { value: 'food', label: 'Ẩm thực', tip: 'Mô tả rõ ánh sáng và màu sắc món ăn trong câu lệnh. Ảnh tham chiếu giúp món giữ đúng vẻ ngoài.', labelEn: 'Food', tipEn: 'Describe the food’s lighting and colors in the prompt. Reference images help the dish look right.' },
  { value: 'other', label: 'Khác', tip: 'Bắt đầu bằng một video thử ở 720p để kiểm tra ý tưởng trước khi nâng chất lượng.', labelEn: 'Other', tipEn: 'Start with a 720p test video to check the idea before upgrading quality.' },
] as const;

export const NICHE_VALUES = NICHES.map((n) => n.value) as [
  (typeof NICHES)[number]['value'],
  ...Array<(typeof NICHES)[number]['value']>,
];

export type Niche = (typeof NICHES)[number]['value'];

/** Màu nền avatar. Mỗi màu là một cặp gradient cố định, không cho phép mã màu tự do. */
export const AVATAR_COLORS = [
  { value: 'amber', label: 'Cam', labelEn: 'Orange', from: '#FF9F1C', to: '#FFB347' },
  { value: 'sky', label: 'Xanh dương', labelEn: 'Blue', from: '#38BDF8', to: '#0EA5E9' },
  { value: 'emerald', label: 'Xanh ngọc', labelEn: 'Emerald', from: '#34D399', to: '#10B981' },
  { value: 'violet', label: 'Tím', labelEn: 'Purple', from: '#A78BFA', to: '#8B5CF6' },
  { value: 'rose', label: 'Hồng', labelEn: 'Pink', from: '#FB7185', to: '#F43F5E' },
] as const;

export const AVATAR_COLOR_VALUES = AVATAR_COLORS.map((c) => c.value) as [
  (typeof AVATAR_COLORS)[number]['value'],
  ...Array<(typeof AVATAR_COLORS)[number]['value']>,
];

export type AvatarColor = (typeof AVATAR_COLORS)[number]['value'];

export const MAX_NICHES = 3;
export const MAX_BIO_LENGTH = 160;

export const settingsSchema = z.object({
  defaultRatio: z.enum(['9:16', '16:9', '1:1']).optional(),
  defaultResolution: z.enum(['720p', '1080p']).optional(),
  bio: z
    .string()
    .trim()
    .max(MAX_BIO_LENGTH, `Giới thiệu tối đa ${MAX_BIO_LENGTH} ký tự.`)
    .optional(),
  niches: z
    .array(z.enum(NICHE_VALUES))
    .max(MAX_NICHES, `Chọn tối đa ${MAX_NICHES} lĩnh vực.`)
    .refine((items) => new Set(items).size === items.length, 'Lĩnh vực không được chọn trùng nhau.')
    .optional(),
  avatarColor: z.enum(AVATAR_COLOR_VALUES).optional(),
});

export type UserSettings = z.infer<typeof settingsSchema>;

/** Giá trị mặc định đầy đủ. Mọi khóa đều có giá trị để giao diện không phải kiểm tra undefined. */
export const DEFAULT_SETTINGS: Required<UserSettings> = {
  defaultRatio: '9:16',
  defaultResolution: '720p',
  bio: '',
  niches: [],
  avatarColor: 'amber',
};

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

/** Ghép cài đặt đã lưu với giá trị mặc định. */
export function resolveSettings(raw: unknown): Required<UserSettings> {
  return { ...DEFAULT_SETTINGS, ...sanitizeSettings(raw) };
}
