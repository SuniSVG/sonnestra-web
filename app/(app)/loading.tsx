import { getLocale } from '@/lib/i18n/server';

/**
 * Hiện ngay khi chuyển trang trong khu vực ứng dụng, trong lúc trang mới đang tải từ máy chủ.
 * Nhờ vậy người dùng không phải nhìn trang cũ đứng im vài giây sau khi bấm.
 * Khung thanh bên và thanh trên vẫn được giữ nguyên vì nằm trong layout.
 */
export default async function AppLoading() {
  const en = (await getLocale()) === 'en';
  return (
    <div role="status" aria-live="polite" className="min-h-[60vh] flex items-center justify-center gap-3 text-sm text-[#94A3B8]">
      <span aria-hidden="true" className="h-6 w-6 animate-spin rounded-full border-2 border-[#1E293B] border-t-[#FF9F1C]" />
      <span>{en ? 'Loading…' : 'Đang tải…'}</span>
    </div>
  );
}
