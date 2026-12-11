'use client';

import React, { useEffect, useRef } from 'react';
import type { PixelBuffer } from '@/lib/pixel/types';

/** Xem trước một bộ đệm pixel, phóng nearest-neighbor để vừa ô `size` px. Chỉ vẽ trong effect, an toàn khi SSR. */
export default function PixelPreview({ buf, width, height, size }: { buf: PixelBuffer; width: number; height: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    if (c.width !== width) c.width = width;
    if (c.height !== height) c.height = height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(buf, width, height), 0, 0);
  }, [buf, width, height]);

  const scale = Math.max(1, Math.floor(size / Math.max(width, height)));
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      style={{ width: width * scale, height: height * scale, imageRendering: 'pixelated', display: 'block' }}
    />
  );
}
