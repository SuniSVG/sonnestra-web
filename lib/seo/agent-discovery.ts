import { BRAND } from '../../config/brand';

/**
 * Nguồn duy nhất cho các tệp khám phá dành cho tác nhân AI: llms.txt và ai-catalog.json.
 * Chỉ liệt kê trang thật đang mở. Không thêm mục nào trỏ tới trang chưa có.
 */

export interface AgentPage {
  path: string;
  title: string;
  note: string;
}

export const AGENT_PAGES: AgentPage[] = [
  { path: '/pricing', title: 'Bảng giá', note: 'Các gói dịch vụ và mức token' },
  { path: '/products', title: 'Sản phẩm', note: 'Các công cụ tạo video, ảnh và nhân vật' },
  { path: '/voice', title: 'Giọng đọc', note: 'Tạo giọng đọc tiếng Việt' },
  { path: '/updates', title: 'Cập nhật', note: 'Nhật ký thay đổi và tính năng mới' },
  { path: '/ai-disclosure', title: 'Công bố sử dụng AI', note: 'Cách SONNESTRA dùng AI và nội dung do AI tạo ra' },
  { path: '/content-policy', title: 'Chính sách nội dung', note: 'Nội dung được và không được tạo' },
  { path: '/contact', title: 'Liên hệ', note: 'Hỗ trợ và liên hệ kinh doanh' },
];

export function buildLlmsTxt(origin: string): string {
  const lines = [
    `# ${BRAND.name}`,
    '',
    `> ${BRAND.tagline}.`,
    '',
    `${BRAND.name} là nền tảng tạo video, ảnh và giọng đọc bằng AI, dành cho người sáng tạo nội dung tại Việt Nam. Giao diện có tiếng Việt (mặc định) và tiếng Anh (đường dẫn /en).`,
    '',
    '## Trang chính',
    '',
    ...AGENT_PAGES.map((p) => `- [${p.title}](${origin}${p.path}): ${p.note}`),
    '',
    '## Liên hệ',
    '',
    `- Email hỗ trợ: ${BRAND.supportEmail}`,
    `- Đơn vị vận hành: ${BRAND.companyName}`,
    '',
  ];
  return lines.join('\n');
}

/** Hợp đồng ai-catalog: specVersion, khối host, và entries[] (mỗi mục có identifier, displayName, mediaType và đúng một trong url hoặc data). */
export function buildAiCatalog(origin: string) {
  return {
    specVersion: '1.0',
    host: {
      displayName: BRAND.name,
      url: origin,
    },
    entries: [] as Array<{ identifier: string; displayName: string; mediaType: string; url: string }>,
  };
}
