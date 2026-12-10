'use client';

import { useEffect } from 'react';
import { ZaloApp } from './ZaloApp';

/**
 * Tab "Mô phỏng": khung chat mô phỏng với 4 chế độ nền tảng
 * (Zalo, Messenger, Discord, Threads) lấy từ bản Zalo Web.
 * Chiều cao bằng phần còn lại của khung ứng dụng (trừ thanh trên 56px).
 */
export default function SimulateStudio() {
  // ZaloApp bật/tắt class `dark` trên <html> theo cài đặt của nó. Khi rời tab, trả lại trạng thái cũ
  // để không ảnh hưởng các trang khác của Sonnestra.
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, []);

  return (
    <div className="mo-phong-root h-[calc(100dvh-3.5rem)] min-h-[560px] w-full overflow-hidden">
      <ZaloApp />
    </div>
  );
}
