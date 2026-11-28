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
  /**
   * Nonce riêng cho từng yêu cầu (middleware sinh ra). Có nonce thì script-src KHÔNG còn 'unsafe-inline':
   * chỉ script mang đúng nonce (và script do chúng nạp, nhờ 'strict-dynamic') mới chạy được.
   * Không truyền nonce (ví dụ `next dev`) thì giữ 'unsafe-inline' để HMR hoạt động.
   */
  nonce?: string;
}

/** Sinh nonce ngẫu nhiên 128 bit, mã hoá base64. Dùng Web Crypto nên chạy được ở Edge middleware. */
export function generateNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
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

export function buildCsp({ isDev = false, extraUrls = [], nonce }: CspOptions = {}): string {
  // Origin động: Supabase tự đặt domain riêng, hoặc bucket riêng chứa model/g2p.
  const extraOrigins = new Set<string>();
  const extraSockets = new Set<string>();
  for (const raw of extraUrls) {
    const origin = originOf(raw);
    if (!origin) continue;
    extraOrigins.add(origin);
    if (origin.startsWith('https://')) extraSockets.add(origin.replace('https://', 'wss://'));
  }

  const scriptSrc = nonce
    ? [
        "'self'",
        `'nonce-${nonce}'`,
        // Script đã được tin cậy (có nonce) nạp thêm script khác (GTM, loader onnxruntime) thì được phép.
        // Trình duyệt hỗ trợ strict-dynamic sẽ bỏ qua danh sách host bên dưới, nên chúng chỉ là phương án dự phòng.
        "'strict-dynamic'",
        "'wasm-unsafe-eval'", // onnxruntime-web và sea_g2p.wasm
        'https://www.googletagmanager.com',
        'https://cdn.jsdelivr.net',
        ...(isDev ? ["'unsafe-eval'"] : []),
      ]
    : [
        "'self'",
        "'unsafe-inline'", // chỉ còn dùng khi không có nonce (dev); production luôn có nonce từ middleware
        "'wasm-unsafe-eval'",
        'https://www.googletagmanager.com',
        'https://cdn.jsdelivr.net',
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

/**
 * CSP của site, kèm các origin động lấy từ biến môi trường.
 * Dùng chung cho middleware (production, có nonce) và test. `nonce` bỏ trống thì giữ 'unsafe-inline' (dev).
 */
export function buildSiteCsp(nonce?: string): string {
  return buildCsp({
    isDev: process.env.NODE_ENV !== 'production',
    nonce,
    extraUrls: [
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_VIENEU_MODEL_BASE,
      process.env.NEXT_PUBLIC_VIENEU_CODEC_BASE,
      process.env.NEXT_PUBLIC_VIENEU_G2P_BASE,
    ],
  });
}
