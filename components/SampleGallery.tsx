'use client';

import React, { useState, useRef } from 'react';
import { Play, Sparkles, Film, Copy, Check } from 'lucide-react';
import { GALLERY_SAMPLES, GallerySample } from '@/config/gallery';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

/** Khóa nội bộ cho nút "Tất cả", tách khỏi nhãn hiển thị theo ngôn ngữ. */
const ALL = '__all__';

export default function SampleGallery() {
  const locale = useLocale();
  const [activeCategory, setActiveCategory] = useState<string>(ALL);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = [ALL, ...Array.from(new Set(GALLERY_SAMPLES.map((s) => s.category)))];

  const filteredSamples = activeCategory === ALL
    ? GALLERY_SAMPLES
    : GALLERY_SAMPLES.filter((s) => s.category === activeCategory);

  const handleCopyPrompt = (sample: GallerySample) => {
    navigator.clipboard.writeText(pick(locale, { en: sample.promptEn, vi: sample.prompt }));
    setCopiedId(sample.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section id="gallery" className="py-20 bg-[#0B1220] border-t border-[#26324D] scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
              {pick(locale, { en: 'Sample works gallery', vi: 'Thư viện tác phẩm mẫu' })}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
              {pick(locale, { en: 'Realistic, cinematic-quality AI video', vi: 'Chất lượng video AI chân thực & chuẩn điện ảnh' })}
            </h2>
            <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
              {pick(locale, { en: 'Explore works created directly from text prompts. Click "Copy prompt" to reuse the idea.', vi: 'Khám phá các tác phẩm được tạo trực tiếp từ câu lệnh mô tả. Bấm "Sao chép Prompt" để dùng lại ý tưởng của bạn.' })}
            </p>
          </div>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#F8FAFC] px-4 py-2 rounded-full text-sm font-semibold transition-colors shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#FF9F1C]" />
            <span>{pick(locale, { en: 'Try creating with your own idea', vi: 'Thử tạo với ý tưởng của bạn' })}</span>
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
              {cat === ALL ? (pick(locale, { en: 'All', vi: 'Tất cả' })) : pick(locale, { en: (GALLERY_SAMPLES.find((s) => s.category === cat)?.categoryEn ?? cat), vi: cat })}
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
  const locale = useLocale();
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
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
      className="surface card-interactive overflow-hidden group flex flex-col"
    >
      {/* Video Container */}
      <div className={`relative bg-black w-full overflow-hidden ${aspectClass}`}>
        {sample.videoPreviewUrl ? (
          <video
            ref={videoRef}
            src={sample.videoPreviewUrl}
            poster={sample.thumbnailUrl}
            muted
            loop
            playsInline
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <img
            src={sample.thumbnailUrl}
            alt={pick(locale, { en: sample.titleEn, vi: sample.title })}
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
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-medium">
            {pick(locale, { en: sample.categoryEn, vi: sample.category })}
          </span>
          <h3 className="text-base font-semibold text-[#F8FAFC] line-clamp-1 mt-0.5">
            {pick(locale, { en: sample.titleEn, vi: sample.title })}
          </h3>
          <p className="text-xs text-[#94A3B8] line-clamp-2 mt-1.5 leading-relaxed bg-[#1A2540] p-2 rounded-lg border border-[#26324D]/60 font-mono">
            &ldquo;{pick(locale, { en: sample.promptEn, vi: sample.prompt })}&rdquo;
          </p>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-[#1A2540] text-xs">
          <button
            onClick={onCopyPrompt}
            className="flex items-center gap-1.5 text-[#94A3B8] hover:text-[#FF9F1C] transition-colors py-1 px-2 rounded-md hover:bg-[#1A2540]"
            title={pick(locale, { en: 'Copy this prompt to try it', vi: 'Sao chép câu lệnh này để dùng thử' })}
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                <span className="text-[#34D399] font-medium">{pick(locale, { en: 'Copied', vi: 'Đã chép' })}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{pick(locale, { en: 'Copy prompt', vi: 'Sao chép Prompt' })}</span>
              </>
            )}
          </button>

          <Link
            href={`/create?prompt=${encodeURIComponent(pick(locale, { en: sample.promptEn, vi: sample.prompt }))}&ratio=${sample.aspectRatio}`}
            className="flex items-center gap-1 text-[#FF9F1C] hover:text-[#FFB347] font-medium"
          >
            <span>{pick(locale, { en: 'Create similar', vi: 'Tạo tương tự' })}</span>
            <Film className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
