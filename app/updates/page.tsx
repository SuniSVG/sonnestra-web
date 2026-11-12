import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { RELEASE_NOTES, TAG_LABEL, type UpdateTag } from '@/config/updates';

export const metadata = {
  title: 'Cập nhật - SONNESTRA',
  description: 'Lịch sử thay đổi và tính năng mới của SONNESTRA.',
};

const TAG_STYLE: Record<UpdateTag, string> = {
  new: 'bg-[#34D399]/15 text-[#34D399]',
  improved: 'bg-[#60A5FA]/15 text-[#60A5FA]',
  fix: 'bg-[#FBBF24]/15 text-[#FBBF24]',
};

// Định dạng cố định (không dùng toLocaleDateString) để server và trình duyệt cho cùng một kết quả
function formatDate(date?: string) {
  if (!date) return 'Bản trước';
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export default function UpdatesPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 bg-dots">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-fade-up">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight">Cập nhật</h1>
            <p className="mt-3 text-[#94A3B8]">Những gì đã thay đổi trong SONNESTRA, từ mới nhất đến cũ nhất.</p>
          </div>

          <ol className="mt-14 relative border-l border-[#26324D] ml-3 sm:ml-4 space-y-12">
            {RELEASE_NOTES.map((release, index) => (
              <li key={release.version} className="pl-8 sm:pl-10 relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[7px] top-2 w-3.5 h-3.5 rounded-full border-2 border-[#0B1220] ${
                    index === 0 ? 'bg-[#FF9F1C] shadow-[0_0_0_4px_rgba(255,159,28,0.2)]' : 'bg-[#475569]'
                  }`}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold tracking-wider text-[#0B1220] bg-[#FF9F1C] px-2.5 py-1 rounded-full">
                    {release.version}
                  </span>
                  <span className="text-xs text-[#94A3B8]">{formatDate(release.date)}</span>
                  {index === 0 && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[#34D399]">Mới nhất</span>
                  )}
                </div>
                <h2 className="mt-3 text-xl font-bold">{release.title}</h2>

                <ul className="mt-5 space-y-3">
                  {release.items.map((item, i) => (
                    <li key={i} className="glass rounded-2xl p-4 flex items-start gap-3">
                      <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full mt-0.5 ${TAG_STYLE[item.tag]}`}>
                        {TAG_LABEL[item.tag]}
                      </span>
                      <span className="text-sm text-[#CBD5E1] leading-relaxed">{item.text}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </main>

      <Footer />
    </div>
  );
}
