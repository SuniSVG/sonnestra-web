import type {NextConfig} from 'next';

const INGEST_CONNECT = (() => {
  try {
    return process.env.INGEST_PUBLIC_URL ? new URL(process.env.INGEST_PUBLIC_URL).origin : '';
  } catch {
    return '';
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Không phát hành source map, để trình duyệt không dựng lại được mã TypeScript gốc.
  productionBrowserSourceMaps: false,
  // Bản production bỏ console.log/debug/info (giữ error, warn để còn dò lỗi).
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'vietqr.app',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.vietqr.io',
        port: '',
        pathname: '/**',
      },
    ],
  },
  transpilePackages: ['motion'],
  // Chuyển tiếp yêu cầu xác thực từ /_sb sang Supabase, để trình duyệt chỉ thấy domain của site.
  async rewrites() {
    const upstream = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!upstream) return [];
    return [{ source: '/_sb/:path*', destination: `${upstream.replace(/\/$/, '')}/:path*` }];
  },
  // Đường dẫn cũ của chat Artes chuyển sang địa chỉ mới.
  async redirects() {
    return [
      { source: '/artes-chat', destination: '/chat/app', permanent: true },
      { source: '/artes-chat/:path*', destination: '/chat/app/:path*', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // HTML trang Hồng Quả (kể cả bản en/zh): CDN giữ 15 phút, cho phép dùng bản cũ thêm 1 ngày
        // trong lúc render lại. Dữ liệu Supabase được đồng bộ mỗi 6 giờ nên độ trễ này chấp nhận được.
        source: '/hongguo',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/hongguo/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/api/hongguo',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/en/hongguo',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/en/hongguo/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/zh/hongguo',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        source: '/zh/hongguo/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=60' }],
      },
      {
        // Mọi trang trừ trang nhúng video (/embed/...), vì trang nhúng phải cho site khác đặt trong iframe
        source: '/((?!embed/|en/embed/).*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            // Chặn trang bị nhúng vào iframe của site khác (clickjacking)
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            // Phần an toàn của CSP được áp dụng thật; chính sách đầy đủ bên dưới vẫn ở chế độ báo cáo
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests",
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            // Chạy ở chế độ báo cáo trước. Khi không còn cảnh báo trong console, đổi key thành Content-Security-Policy
            key: 'Content-Security-Policy-Report-Only',
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://www.googletagmanager.com https://cdn.jsdelivr.net; worker-src 'self' blob:; connect-src 'self' ${INGEST_CONNECT} https://chodev.pro https://*.hf.space https://huggingface.co https://*.hf.co https://cdn.jsdelivr.net wss://*.hf.space https://*.supabase.co wss://*.supabase.co https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; img-src 'self' data: blob: https:; media-src 'self' blob: https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src https://chodev.pro; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`,
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            // Cho phép micro trên chính site (ghi âm giọng nói trong Artes chat); vẫn chặn camera và vị trí
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        // Trang nhúng video: cho phép mọi site đặt trong iframe (không có X-Frame-Options, frame-ancestors *)
        source: '/embed/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: "frame-ancestors *; object-src 'none'; base-uri 'self'" },
        ],
      },
      {
        source: '/en/embed/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: "frame-ancestors *; object-src 'none'; base-uri 'self'" },
        ],
      },
    ];
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
