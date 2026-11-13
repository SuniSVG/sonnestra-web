import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReleaseCard from '@/components/updates/ReleaseCard';
import { RELEASE_NOTES } from '@/config/updates';

export const metadata = {
  title: 'Cập nhật - SONNESTRA',
  description: 'Lịch sử thay đổi và tính năng mới của SONNESTRA.',
};

// Định dạng cố định (không dùng toLocaleDateString) để server và trình duyệt cho cùng một kết quả
function formatDate(date?: string) {
  if (!date) return 'Bản trước';
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export default function UpdatesPage() {
  return (
    <div className="min-h-screen bg-[#0B101A] text-[#F1F5F9] flex flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <header className="text-center mb-14 animate-fade-up">
            <h1 className="text-[36px] sm:text-[40px] font-bold tracking-tight leading-tight">Cập nhật</h1>
            <p className="mt-3 text-[15px] text-[#94A3B8]">
              Những gì đã thay đổi trong SONNESTRA, từ mới nhất đến cũ nhất.
            </p>
          </header>

          <ol className="relative border-l border-[#263449] ml-3 sm:ml-4 space-y-5">
            {RELEASE_NOTES.map((release, index) => (
              <ReleaseCard
                key={release.version}
                release={release}
                index={index}
                dateLabel={formatDate(release.date)}
              />
            ))}
          </ol>
        </div>
      </main>

      <Footer />
    </div>
  );
}
