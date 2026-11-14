import React from 'react';

/** Kích thước gốc của widget do Chợ Dev cung cấp. */
const BASE_W = 250;
const BASE_H = 54;

/**
 * Tỷ lệ hiển thị của huy hiệu. Chỉnh tại đây:
 * 0.8 nhỏ hơn, 1 đúng kích thước gốc, 1.2 to hơn.
 * Mặc định 0.85 để vừa với chiều cao thanh trên (56–64px).
 */
export const CHODEV_BADGE_SCALE = 0.85;

/**
 * Huy hiệu "Featured on Chợ Dev" (Widget 2.0 Live Upvote).
 * Iframe giữ kích thước gốc rồi thu/phóng bằng transform, nên nội dung không bị méo.
 * Khung bên ngoài có đúng kích thước đã scale để bố cục thanh trên không bị nhảy.
 */
export default function ChodevBadge({ scale = CHODEV_BADGE_SCALE }: { scale?: number }) {
  const w = Math.round(BASE_W * scale);
  const h = Math.round(BASE_H * scale);

  return (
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
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        title="Featured on Chợ Dev"
      />
    </div>
  );
}
