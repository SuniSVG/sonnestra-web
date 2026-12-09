/**
 * Nhận diện yêu cầu "dẫn tôi tới ...". Chỉ trả về các trang đã có sẵn trong ứng dụng,
 * không tạo trang mới. Artes không tự bấm thay người dùng: chỉ đưa ra nút để người dùng bấm.
 */

export interface NavTarget {
  path: string;
  label: string;
  /** Từ khoá đã bỏ dấu, viết thường. */
  keywords: string[];
}

export const NAV_TARGETS: NavTarget[] = [
  { path: '/pricing', label: 'Bảng giá', keywords: ['bang gia', 'gia ', 'goi credit', 'nap tien', 'nap credit', 'mua credit', 'pricing'] },
  { path: '/create', label: 'Tạo video', keywords: ['tao video', 'video ai', 'create video'] },
  { path: '/image', label: 'Tạo ảnh', keywords: ['tao anh', 'tao hinh', 'anh ai', 'hinh anh'] },
  { path: '/voice', label: 'Lồng tiếng', keywords: ['long tieng', 'giong doc', 'voice'] },
  { path: '/script', label: 'Kịch bản', keywords: ['kich ban', 'script'] },
  { path: '/minimal-ads', label: 'Quảng cáo tối giản', keywords: ['quang cao', 'minimal ads', 'minimal'] },
  { path: '/music', label: 'Tạo nhạc', keywords: ['tao nhac', 'am nhac', 'music', 'nhac nen'] },
  { path: '/translate', label: 'Dịch phụ đề', keywords: ['dich phu de', 'phu de', 'dich video', 'translate'] },
  { path: '/create/free', label: 'Dùng thử miễn phí', keywords: ['dung thu', 'mien phi', 'free trial'] },
  { path: '/dashboard', label: 'Công việc của tôi', keywords: ['cong viec', 'lich su', 'tien trinh', 'my jobs', 'job cua toi'] },
  { path: '/videos', label: 'Video công khai', keywords: ['video cong khai', 'thu vien video', 'public video'] },
  { path: '/products', label: 'Sản phẩm', keywords: ['san pham', 'products'] },
  { path: '/updates', label: 'Cập nhật', keywords: ['cap nhat', 'thong bao', 'changelog', 'update'] },
  { path: '/profile', label: 'Hồ sơ', keywords: ['ho so', 'tai khoan', 'profile'] },
  { path: '/settings', label: 'Cài đặt', keywords: ['cai dat', 'settings'] },
  { path: '/chat', label: 'Chat', keywords: ['tro chuyen', 'trang chat', 'chat voi ai'] },
];

/** Cụm từ thể hiện yêu cầu chuyển trang. */
const NAV_VERBS = ['dan toi', 'dan minh', 'dua toi', 'dua minh', 'mo trang', 'mo ', 'chuyen toi', 'chuyen sang', 'di toi', 'den trang', 'vao trang', 'go toi', 'go to', 'open ', 'take me', 'go to ', 'show me'];

export function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Trả về trang đích nếu tin nhắn vừa có động từ chuyển trang vừa có tên trang. */
export function matchNavIntent(message: string): NavTarget | null {
  const n = normalizeVi(message) + ' ';
  const hasVerb = NAV_VERBS.some((v) => n.includes(v));
  if (!hasVerb) return null;
  for (const t of NAV_TARGETS) {
    if (t.keywords.some((k) => n.includes(k))) return t;
  }
  return null;
}
