'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { compositeFrame, getCel } from '@/lib/pixel/document';
import {
  bufferChanged, compositeLayers, createBuffer, drawLine, drawRect, floodFill, flattenOverChecker, getPixel,
  hexToRgba, putPixel, rgbaToHex, TRANSPARENT,
} from '@/lib/pixel/raster';
import type { PixelBuffer, PixelDocument, PixelTool, Rgba } from '@/lib/pixel/types';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export interface PixelCanvasProps {
  doc: PixelDocument;
  frameId: string;
  layerId: string;
  tool: PixelTool;
  color: string;
  zoom: number;
  showGrid: boolean;
  /** Khung hiển thị mờ bên dưới để căn chuyển động (onion skin). null thì tắt. */
  onionFrameId: string | null;
  readOnly: boolean;
  onCommit: (frameId: string, layerId: string, buf: PixelBuffer) => void;
  onPickColor: (hex: string) => void;
  onNotice: (message: string) => void;
  locale: Locale;
}

interface Stroke {
  frameId: string;
  layerId: string;
  tool: PixelTool;
  color: Rgba;
  /** Ô gốc, không bao giờ bị sửa trong lúc kéo. */
  original: PixelBuffer;
  /** Ô đang vẽ. Với bút chì và tẩy được sửa tại chỗ, với đường thẳng và hình chữ nhật được dựng lại mỗi lần di chuyển. */
  work: PixelBuffer;
  start: [number, number];
  last: [number, number];
}

const ONION_OPACITY = 0.3;

/**
 * Vùng vẽ. Mỗi nét dùng bộ đệm tạm (`stroke.work`) và chỉ gọi onCommit khi thả chuột,
 * nên một nét là một bước undo. Canvas thật có kích thước bằng số pixel, còn độ phóng to
 * được làm bằng CSS với image-rendering: pixelated, nên không mất pixel khi zoom.
 */
export default function PixelCanvas(props: PixelCanvasProps) {
  const locale = useLocale();
  const { doc, frameId, layerId, tool, color, zoom, showGrid, onionFrameId, readOnly, onCommit, onPickColor, onNotice } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokeRef = useRef<Stroke | null>(null);
  const [preview, setPreview] = useState<{ layerId: string; buf: PixelBuffer } | null>(null);

  const display = useMemo<PixelBuffer>(() => {
    const current = compositeFrame(doc, frameId, preview ? { layerId: preview.layerId, buf: preview.buf } : undefined);
    if (!onionFrameId || onionFrameId === frameId) return current;
    const onion = compositeFrame(doc, onionFrameId);
    return compositeLayers(doc.width, doc.height, [
      { buf: onion, opacity: ONION_OPACITY },
      { buf: current, opacity: 1 },
    ]);
  }, [doc, frameId, preview, onionFrameId]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    if (c.width !== doc.width) c.width = doc.width;
    if (c.height !== doc.height) c.height = doc.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(flattenOverChecker(display, doc.width, doc.height), doc.width, doc.height), 0, 0);
  }, [display, doc.width, doc.height]);

  const pixelAt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * doc.width);
    const y = Math.floor(((e.clientY - r.top) / r.height) * doc.height);
    return [Math.min(doc.width - 1, Math.max(0, x)), Math.min(doc.height - 1, Math.max(0, y))];
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const [x, y] = pixelAt(e);

    if (tool === 'picker') {
      const c = getPixel(compositeFrame(doc, frameId), doc.width, x, y);
      if (c[3] === 0) {
        onNotice(pick(locale, { en: 'This pixel is transparent, no colour to pick', vi: 'Pixel này trong suốt, không lấy được màu' }));
        return;
      }
      onPickColor(rgbaToHex(c));
      return;
    }

    const layer = doc.layers.find((l) => l.id === layerId);
    if (!layer) return;
    if (!layer.visible || layer.locked) {
      onNotice(pick(locale, { en: 'This layer is hidden or locked. Unhide or unlock it to draw.', vi: 'Lớp đang ẩn hoặc khóa. Mở lại lớp để vẽ.' }));
      return;
    }

    const original = getCel(doc, frameId, layerId) ?? createBuffer(doc.width, doc.height);
    const c: Rgba = tool === 'eraser' ? TRANSPARENT : hexToRgba(color);

    if (tool === 'fill') {
      const work = original.slice() as PixelBuffer;
      if (floodFill(work, doc.width, doc.height, x, y, c) > 0) onCommit(frameId, layerId, work);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const freehand = tool === 'pencil' || tool === 'eraser';
    const work = freehand ? (original.slice() as PixelBuffer) : original;
    if (freehand) putPixel(work, doc.width, doc.height, x, y, c);
    strokeRef.current = { frameId, layerId, tool, color: c, original, work, start: [x, y], last: [x, y] };
    if (freehand) setPreview({ layerId, buf: work.slice() as PixelBuffer });
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = strokeRef.current;
    if (!s) return;
    const [x, y] = pixelAt(e);
    if (x === s.last[0] && y === s.last[1]) return;
    const { width: w, height: h } = doc;

    if (s.tool === 'pencil' || s.tool === 'eraser') {
      drawLine(s.work, w, h, s.last[0], s.last[1], x, y, s.color);
      s.last = [x, y];
      setPreview({ layerId: s.layerId, buf: s.work.slice() as PixelBuffer });
      return;
    }

    // Đường thẳng và hình chữ nhật: dựng lại từ ô gốc để kéo qua lại không để lại vết.
    s.last = [x, y];
    const next = s.original.slice() as PixelBuffer;
    if (s.tool === 'line') {
      drawLine(next, w, h, s.start[0], s.start[1], x, y, s.color);
    } else if (s.tool === 'rect') {
      drawRect(next, w, h, s.start[0], s.start[1], x, y, s.color, false);
    }
    s.work = next;
    setPreview({ layerId: s.layerId, buf: next });
  };

  const onUp = () => {
    const s = strokeRef.current;
    if (!s) return;
    strokeRef.current = null;
    setPreview(null);
    if (bufferChanged(s.original, s.work)) onCommit(s.frameId, s.layerId, s.work);
  };

  const w = doc.width;
  const h = doc.height;
  const showGridOverlay = showGrid && zoom >= 4;

  return (
    <div
      className="relative shrink-0 select-none"
      style={{
        width: w * zoom,
        height: h * zoom,
        backgroundColor: '#0F172A',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.1)',
      }}
    >
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          width: w * zoom,
          height: h * zoom,
          imageRendering: 'pixelated',
          display: 'block',
          touchAction: 'none',
          cursor: readOnly ? 'default' : tool === 'picker' ? 'copy' : 'crosshair',
        }}
      />
      {showGridOverlay && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: `${zoom}px ${zoom}px`,
          }}
        />
      )}
    </div>
  );
}
