'use client';

import React, { useEffect, useRef, useState } from 'react';

/** Kích thước gốc của widget do Chợ Dev cung cấp. */
const BASE_W = 250;
const BASE_H = 54;

/**
 * Tỷ lệ hiển thị tối đa của huy hiệu. Chỉnh tại đây:
 * 0.8 nhỏ hơn, 1 đúng kích thước gốc, 1.2 to hơn.
 * Mặc định 0.85 để vừa với chiều cao thanh trên (56–64px).
 */
export const CHODEV_BADGE_SCALE = 0.85;

/** Dưới mức này chữ trong huy hiệu không đọc được, nên ẩn thay vì thu nhỏ thêm. */
const MIN_SCALE = 0.6;

/**
 * Huy hiệu "Featured on Chợ Dev" (Widget 2.0 Live Upvote).
 * Iframe giữ kích thước gốc rồi thu/phóng bằng transform, nên nội dung không bị méo.
 * Huy hiệu tự co theo chiều rộng của khung chứa, nên không bao giờ đè lên menu hoặc nút bên cạnh.
 * Nếu khung chứa quá hẹp thì ẩn huy hiệu.
 */
export default function ChodevBadge({
  scale = CHODEV_BADGE_SCALE,
  fitToParent = true,
}: {
  scale?: number;
  /** Tắt khi khung chứa tự co theo chính huy hiệu (ví dụ thanh bên), tránh vòng lặp đo kích thước. */
  fitToParent?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(scale);

  useEffect(() => {
    if (!fitToParent) {
      setFit(scale);
      return;
    }
    const host = hostRef.current?.parentElement;
    if (!host) return;
    const update = () => {
      const available = host.clientWidth;
      setFit(Math.min(scale, available / BASE_W));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(host);
    return () => ro.disconnect();
  }, [scale, fitToParent]);

  const hidden = fit < MIN_SCALE;
  const w = Math.round(BASE_W * fit);
  const h = Math.round(BASE_H * fit);

  return (
    <div ref={hostRef} className="min-w-0 max-w-full flex justify-center">
      {!hidden && (
        <div style={{ width: w, height: h }} className="shrink-0 overflow-hidden rounded-[14px]">
          <iframe
            src="https://chodev.pro/embed/badge/sonnestra?theme=dark"
            width={BASE_W}
            height={BASE_H}
            frameBorder={0}
            scrolling="no"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            style={{
              border: 'none',
              overflow: 'hidden',
              borderRadius: 14,
              display: 'block',
              transform: `scale(${fit})`,
              transformOrigin: 'top left',
            }}
            title="Featured on Chợ Dev"
          />
        </div>
      )}
    </div>
  );
}
