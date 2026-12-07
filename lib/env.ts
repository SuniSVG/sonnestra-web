import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.string().url(),
  PAYMENT_PREFIX: z.string().min(2).max(6).default('SON'),

  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(10),
  SUPABASE_SECRET_KEY: z.string().min(10),

  SEPAY_API_KEY: z.string().min(16),
  SEPAY_WEBHOOK_SECRET: z.string().optional(),

  // n8n: dựng phim chuyên nghiệp từ lookbook. Khóa phải dài ít nhất 32 ký tự và giống hệt trên n8n.
  N8N_FILM_WEBHOOK_URL: z.string().url().optional(),
  N8N_WEBHOOK_SECRET: z.string().min(32).optional(),

  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().default('noreply@sonnestra.io.vn'),

  // Media server trên VPS (nginx secure_link). Phải khớp với STORAGE_SECRET bên VPS.
  MEDIA_BASE_URL: z.string().url().optional(),
  STORAGE_SECRET: z.string().min(32).optional(),
  // Địa chỉ công khai của dịch vụ ingest trên VPS (ví dụ https://media.ten-mien.com/ingest). Dùng cho upload phim của admin.
  INGEST_PUBLIC_URL: z.string().url().optional(),

  ADMIN_EMAILS: z.string().default(''),
});

export type ServerEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);
// Next.js đặt NEXT_PHASE khi đang build. Lúc đó cho phép thiếu biến để build không dừng.
const isBuild = process.env.NEXT_PHASE === 'phase-production-build';

if (!parsed.success && !isBuild) {
  const details = Object.entries(parsed.error.flatten().fieldErrors)
    .map(([key, msgs]) => `  - ${key}: ${(msgs ?? []).join(', ')}`)
    .join('\n');
  throw new Error(
    `Cấu hình môi trường không hợp lệ:\n${details}\n` +
    `Khi chạy local: tạo file .env.local ở thư mục gốc (sao chép từ .env.example) rồi điền đủ giá trị, sau đó khởi động lại npm run dev.`
  );
}

export const env = (parsed.success ? parsed.data : process.env) as unknown as ServerEnv;

export function isAdminEmail(email?: string | null): boolean {
  if (!email || !env.ADMIN_EMAILS) return false;
  const list = env.ADMIN_EMAILS.split(',').map((e) => e.trim().toLowerCase());
  return list.includes(email.trim().toLowerCase());
}
