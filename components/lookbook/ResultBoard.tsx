import React from 'react';
import { BOARD_COLS, BOARD_W } from '@/lib/lookbook-progress';

/**
 * Bảng kết quả đặt ngay trên canvas lookbook (như một node đầu ra): lưới ảnh nhỏ nối từ node Lookbook.
 * Vị trí và chiều cao do lib/lookbook-progress.ts (layoutBoards) tính, nên không tự đo ở đây.
 */
export default function ResultBoard({
  title, count, color, left, top, height, children,
}: {
  title: string;
  count: number;
  color: string;
  left: number;
  top: number;
  height: number;
  children: React.ReactNode;
}) {
  return (
    <div
      data-ui
      data-scroll
      className="absolute rounded-2xl bg-[#111A2D] border shadow-2xl shadow-black/60 overflow-hidden"
      style={{ left, top, width: BOARD_W, height, borderColor: `${color}66` }}
    >
      <div className="h-[34px] flex items-center justify-between px-3 border-b border-[#26324D] bg-gradient-to-r from-[#0F2A24] to-[#111A2D]">
        <span className="text-xs font-semibold" style={{ color }}>{title}</span>
        <span className="text-[10px] text-[#94A3B8]">{count} mục</span>
      </div>
      <div className="p-[10px] grid gap-[6px]" style={{ gridTemplateColumns: `repeat(${BOARD_COLS}, minmax(0, 1fr))` }}>
        {children}
      </div>
    </div>
  );
}
