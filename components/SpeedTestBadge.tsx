import React from 'react';

const SPEED_TEST_URL = 'https://website-speed-test.omarismailo.com/?r=b9533ba46361';
const SPEED_TEST_BADGE_SRC = 'https://website-speed-test.omarismailo.com/badge.php?r=b9533ba46361';

/**
 * Huy hiệu "Website speed test score" (điểm tốc độ website).
 * Kích thước gốc 240x36, giữ nguyên tỷ lệ như embed gốc.
 */
export default function SpeedTestBadge() {
  return (
    <a
      href={SPEED_TEST_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="shrink-0 inline-block rounded-[14px] overflow-hidden"
      title="Website speed test score"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SPEED_TEST_BADGE_SRC}
        alt="Website speed test score"
        width={240}
        height={36}
        loading="lazy"
        style={{ border: 0, display: 'block' }}
      />
    </a>
  );
}
