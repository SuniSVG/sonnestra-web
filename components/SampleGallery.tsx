'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Sparkles, Film, Copy, Check } from 'lucide-react';
import { GALLERY_SAMPLES, GallerySample } from '@/config/gallery';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';

/** Khóa nội bộ cho nút "Tất cả", tách khỏi nhãn hiển thị theo ngôn ngữ. */
const ALL = '__all__';

export default function SampleGallery() {
  const en = useLocale() === 'en';
  const [activeCategory, setActiveCategory] = useState<string>(ALL);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = [ALL, ...Array.from(new Set(GALLERY_SAMPLES.map((s) => s.category)))];

  const filteredSamples = activeCategory === ALL
    ? GALLERY_SAMPLES
    : GALLERY_SAMPLES.filter((s) => s.category === activeCategory);

  const handleCopyPrompt = (sample: GallerySample) => {
    navigator.clipboard.writeText(en ? sample.promptEn : sample.prompt);
    setCopiedId(sample.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section id="gallery" className="py-20 bg-[#0B1220] border-t border-[#26324D] scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
              {en ? 'Sample works gallery' : 'Thư viện tác phẩm mẫu'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
              {en ? 'Realistic, cinematic-quality AI video' : 'Chất lượng video AI chân thực & chuẩn điện ảnh'}
            </h2>
            <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
              {en
                ? 'Explore works created directly from text prompts. Click "Copy prompt" to reuse the idea.'
                : 'Khám phá các tác phẩm được tạo trực tiếp từ câu lệnh mô tả. Bấm "Sao chép Prompt" để dùng lại ý tưởng của bạn.'}
            </p>
          </div>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#F8FAFC] px-4 py-2 rounded-full text-sm font-semibold transition-colors shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#FF9F1C]" />
            <span>{en ? 'Try creating with your own idea' : 'Thử tạo với ý tưởng của bạn'}</span>
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-[#FF9F1C] text-[#0B1220] font-semibold'
                  : 'bg-[#121B2E] text-[#94A3B8] hover:text-[#F8FAFC] border border-[#26324D]'
              }`}
            >
              {cat === ALL ? (en ? 'All' : 'Tất cả') : en ? (GALLERY_SAMPLES.find((s) => s.category === cat)?.categoryEn ?? cat) : cat}
            </button>
          ))}
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSamples.map((sample) => (
            <SampleVideoCard
              key={sample.id}
              sample={sample}
              onCopyPrompt={() => handleCopyPrompt(sample)}
              isCopied={copiedId === sample.id}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function SampleVideoCard({
  sample,
  onCopyPrompt,
  isCopied,
}: {
  sample: GallerySample;
  onCopyPrompt: () => void;
  isCopied: boolean;
}) {
  const en = useLocale() === 'en';
  const [isHovered, setIsHovered] = useState(false);
  // Video chỉ được tải khi người dùng hover lần đầu; trước đó chỉ hiện poster ảnh (tránh tải hết mọi mẫu khi mở trang)
  const [videoRequested, setVideoRequested] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isHovered) {
      void el.play().catch(() => {});
    } else {
      el.pause();
      el.currentTime = 0;
    }
  }, [isHovered, videoRequested]);

  const handleMouseEnter = () => {
    setVideoRequested(true);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const aspectClass =
    sample.aspectRatio === '9:16'
      ? 'aspect-[9/16] max-h-[460px]'
      : sample.aspectRatio === '1:1'
      ? 'aspect-square'
      : 'aspect-[16/9]';

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="bg-[#121B2E] border border-[#26324D] rounded-xl overflow-hidden group hover:border-[#FF9F1C]/50 transition-all flex flex-col hover:-translate-y-1 shadow-lg shadow-black/30"
    >
      {/* Video Container */}
      <div className={`relative bg-black w-full overflow-hidden ${aspectClass}`}>
        {sample.videoPreviewUrl ? (
          <video
            ref={videoRef}
            src={videoRequested ? sample.videoPreviewUrl : undefined}
            preload="none"
            poster={sample.thumbnailUrl}
            muted
            loop
            playsInline
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <img
            src={sample.thumbnailUrl}
            alt={en ? sample.titleEn : sample.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}

        {/* Hover overlay hint: chỉ hiện với mẫu có video */}
        {sample.videoPreviewUrl && !isHovered && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white backdrop-blur-sm shadow-md">
              <Play className="w-5 h-5 ml-1 fill-current" />
            </div>
          </div>
        )}

        {/* Tags */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="bg-black/70 backdrop-blur-md text-[11px] font-semibold text-[#FF9F1C] px-2.5 py-0.5 rounded-full border border-white/10">
            {sample.aspectRatio}
          </span>
          {sample.duration && (
            <span className="bg-black/70 backdrop-blur-md text-[11px] font-medium text-[#F8FAFC] px-2.5 py-0.5 rounded-full border border-white/10">
              {sample.duration}
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3">
          <span className="bg-[#FF9F1C]/90 text-[#0B1220] text-[10px] font-bold px-2 py-0.5 rounded-full">
            {sample.resolution}
          </span>
        </div>
      </div>

      {/* Card Info */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3 bg-[#121B2E]">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-medium">
            {en ? sample.categoryEn : sample.category}
          </span>
          <h3 className="text-base font-semibold text-[#F8FAFC] line-clamp-1 mt-0.5">
            {en ? sample.titleEn : sample.title}
          </h3>
          <p className="text-xs text-[#94A3B8] line-clamp-2 mt-1.5 leading-relaxed bg-[#1A2540] p-2 rounded-lg border border-[#26324D]/60 font-mono">
            &ldquo;{en ? sample.promptEn : sample.prompt}&rdquo;
          </p>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-[#1A2540] text-xs">
          <button
            onClick={onCopyPrompt}
            className="flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FF9F1C] transition-colors py-1 px-2 rounded-md hover:bg-[#1A2540]"
            title={en ? 'Copy this prompt to try it' : 'Sao chép câu lệnh này để dùng thử'}
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                <span className="text-[#34D399] font-medium">{en ? 'Copied' : 'Đã chép'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{en ? 'Copy prompt' : 'Sao chép Prompt'}</span>
              </>
            )}
          </button>

          <Link
            href={`/create?prompt=${encodeURIComponent(en ? sample.promptEn : sample.prompt)}&ratio=${sample.aspectRatio}`}
            className="flex items-center gap-1 text-[#FF9F1C] hover:text-[#FFB347] font-medium"
          >
            <span>{en ? 'Create similar' : 'Tạo tương tự'}</span>
            <Film className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
