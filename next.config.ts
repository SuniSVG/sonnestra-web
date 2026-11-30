import type {NextConfig} from 'next';

/** Đường dẫn không bao giờ được lập chỉ mục (bản /en là rewrite của middleware nên khớp theo URL gốc). */
const NOINDEX_PATHS = [
  '/api/:path*',
  '/en/api/:path*',
  '/admin/:path*',
  '/en/admin/:path*',
  '/_sb/:path*',
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
  async headers() {
    return [
      {
        // Video và ảnh tĩnh: trình duyệt giữ 1 ngày, không tải lại mỗi lần mở trang
        source: '/:path(videos|images|brand)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/(.*)',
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
          // Content-Security-Policy KHÔNG đặt ở đây: nó cần nonce riêng cho từng yêu cầu nên do middleware.ts gắn
          // (xem lib/security/csp.ts). Nếu thêm lại một CSP tĩnh ở đây, hai chính sách sẽ cùng áp dụng và chặn nhau.
          {
            // Tách cửa sổ khỏi trang khác origin đã mở nó (chống rò rỉ qua window.opener).
            // allow-popups vẫn cho popup do trang này mở (đăng nhập, GTM preview) hoạt động.
            // Không kèm COEP nên không bật cross-origin isolation, onnxruntime vẫn chạy như cũ.
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
          },
          {
            // Một header HSTS duy nhất, bật preload (2 năm)
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            // Chặn Flash/PDF đọc chéo domain
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none',
          },
        ],
      },
      // Thay cho việc liệt kê đường dẫn nhạy cảm trong robots.txt (file đó ai cũng đọc được).
      // Header này không lộ gì thêm và vẫn ngăn công cụ tìm kiếm lập chỉ mục.
      ...NOINDEX_PATHS.map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      })),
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
