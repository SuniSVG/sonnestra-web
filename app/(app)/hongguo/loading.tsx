import React from 'react';
import { PosterSkeleton } from '@/components/hongguo/HongguoCards';

/** Khung giữ chỗ hiển thị ngay khi trang đang tải dữ liệu, trước khi danh sách phim xuất hiện. */
export default function Loading() {
  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]" aria-busy="true" aria-label="Loading">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <header className="max-w-3xl space-y-3 animate-pulse">
          <div className="h-6 w-28 rounded-full bg-[#1E293B]" />
          <div className="h-8 w-64 rounded bg-[#1E293B]" />
          <div className="h-4 w-full rounded bg-[#1E293B]" />
          <div className="h-4 w-3/4 rounded bg-[#1E293B]" />
        </header>
        {[0, 1, 2].map((s) => (
          <section key={s} className="space-y-5">
            <div className="h-7 w-48 rounded bg-[#1E293B] animate-pulse" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
              {Array.from({ length: 6 }, (_, i) => (
                <PosterSkeleton key={i} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
