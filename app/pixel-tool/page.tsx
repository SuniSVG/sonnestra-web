import type { Metadata } from 'next';
import PixelTool from '@/components/pixel/PixelTool';

export const metadata: Metadata = {
  title: 'Công cụ pixel hóa ảnh - SONNESTRA',
  description: 'Pixel hóa ảnh ngay trên trình duyệt: chỉnh kích thước pixel, độ sáng, tương phản, bão hòa và số màu. Không tốn credit.',
};

export default function PixelToolPage() {
  return <PixelTool />;
}
