import React from 'react';

/**
 * Huy hiệu "Featured on Chợ Dev" (Widget 2.0 Live Upvote).
 * Khung kích thước cố định 250×54 để thanh điều hướng không bị nhảy khi widget tải xong.
 */
export default function ChodevBadge() {
  return (
    <div className="h-[54px] w-[250px] shrink-0 overflow-hidden rounded-[14px]">
      <iframe
        src="https://chodev.pro/embed/badge/sonnestra?theme=dark"
        width={250}
        height={54}
        frameBorder={0}
        scrolling="no"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ border: 'none', overflow: 'hidden', borderRadius: 14, display: 'block' }}
        title="Featured on Chợ Dev"
      />
    </div>
  );
}
