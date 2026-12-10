'use client';

import { useEffect } from 'react';
import { useLocalizePath } from '@/components/i18n/LocalizedLink';
import type { PlatformMode } from '@/lib/simulate/zalo-types';
import { ZaloApp } from './ZaloApp';

/**
 * Tab Mô phỏng: khung chat mô phỏng với 4 chế độ nền tảng (Zalo, Messenger, Discord, Threads).
 * Chế độ hiện tại nằm trên URL (/simulate/<nền tảng>) để mục con trong menu luôn khớp với màn hình.
 * Chiều cao bằng phần còn lại của khung ứng dụng (trừ thanh trên 56px).
 */
export default function SimulateStudio({ platform }: { platform: PlatformMode }) {
  const localize = useLocalizePath();

  // ZaloApp bật/tắt class `dark` trên <html> theo cài đặt của nó. Khi rời tab, trả lại trạng thái cũ
  // để không ảnh hưởng các trang khác của Sonnestra.
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, []);

  const handlePlatformChange = (mode: PlatformMode) => {
    if (mode === platform) return;
    window.history.replaceState(null, '', localize(`/simulate/${mode}`));
  };

  return (
    <div className="mo-phong-root h-[calc(100dvh-3.5rem)] min-h-[560px] w-full overflow-hidden">
      <ZaloApp platform={platform} onPlatformChange={handlePlatformChange} />
    </div>
  );
}
