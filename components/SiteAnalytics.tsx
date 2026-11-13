'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { init, pageview } from '@chodev/analytics/web';

/**
 * Chợ Dev Analytics: khởi tạo 1 lần và gửi pageview theo pathname.
 * Không dùng cookie nên không cần banner cookie cho phần này.
 */
export function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    init({
      siteId: 'cda_prod_130d6ba84f65',
      endpoint: 'https://chodev.pro/api/analytics/collect',
      autoPageview: false, // pageview được điều khiển theo pathname bên dưới
    });
  }, []);

  // Gửi pageview cho trang đầu tiên và mỗi lần chuyển trang SPA
  useEffect(() => {
    pageview(pathname);
  }, [pathname]);

  return null;
}
