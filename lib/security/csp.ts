/**
 * Dựng Content-Security-Policy cho toàn site.
 * Tách riêng khỏi next.config.ts để test được mà không cần khởi động Next.
 */

export interface CspOptions {
  /** true khi chạy `next dev`: cần thêm unsafe-eval (React refresh) và ws:// (HMR). */
  isDev?: boolean;
  /**
   * Các URL tuỳ chọn lấy từ biến môi trường (NEXT_PUBLIC_SUPABASE_URL, VIENEU_*_BASE...).
   * Chỉ origin của chúng được đưa vào connect-src. URL tương đối (ví dụ "/vieneu") bị bỏ qua.
   */
  extraUrls?: ReadonlyArray<string | undefined>;
}

/** Trả về origin (scheme + host + port) của URL tuyệt đối http(s), hoặc null nếu không hợp lệ. */
export function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.origin : null;
  } catch {
    return null;
  }
}

export function buildCsp({ isDev = false, extraUrls = [] }: CspOptions = {}): string {
  // Origin động: Supabase tự đặt domain riêng, hoặc bucket riêng chứa model/g2p.
  const extraOrigins = new Set<string>();
  const extraSockets = new Set<string>();
  for (const raw of extraUrls) {
    const origin = originOf(raw);
    if (!origin) continue;
    extraOrigins.add(origin);
    if (origin.startsWith('https://')) extraSockets.add(origin.replace('https://', 'wss://'));
  }

  const scriptSrc = [
    "'self'",
    "'unsafe-inline'", // Next.js (payload RSC) và mã khởi tạo GTM cần; siết bằng nonce là việc riêng
    "'wasm-unsafe-eval'", // onnxruntime-web và sea_g2p.wasm
    'https://www.googletagmanager.com',
    'https://cdn.jsdelivr.net', // onnxruntime-web nạp loader .mjs từ đây
    ...(isDev ? ["'unsafe-eval'"] : []),
  ];

  const connectSrc = [
    "'self'",
    'https://chodev.pro',
    'https://*.hf.space',
    'wss://*.hf.space',
    'https://huggingface.co',
    'https://*.huggingface.co',
    'https://*.hf.co', // HF chuyển hướng file LFS sang cas-bridge.xethub.hf.co
    'https://cdn.jsdelivr.net',
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://www.googletagmanager.com',
    'https://*.googletagmanager.com',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    ...extraOrigins,
    ...extraSockets,
    ...(isDev ? ['ws://localhost:*', 'ws://127.0.0.1:*'] : []),
  ];

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': scriptSrc,
    'connect-src': connectSrc,
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'media-src': ["'self'", 'blob:', 'https:'],
    'style-src': ["'self'", "'unsafe-inline'"],
    'font-src': ["'self'", 'data:'],
    'frame-src': ['https://chodev.pro'],
    // Web Worker của VieNeu (bundle cùng origin) và các worker blob do thư viện tự tạo.
    // Nếu thiếu, worker-src rơi về script-src (không có blob:) và có thể bị chặn.
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'frame-ancestors': ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  };

  const parts = Object.entries(directives).map(([name, values]) => `${name} ${values.join(' ')}`);
  // Trang HTTPS không được nạp tài nguyên HTTP. Bỏ ở dev vì localhost chạy HTTP.
  if (!isDev) parts.push('upgrade-insecure-requests');
  return parts.join('; ');
}
