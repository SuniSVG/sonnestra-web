import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from '@/lib/i18n/server';
import { getPublicVideo } from '@/lib/public-videos/db';
import { parseVideoSegment, videoPath, type PublicVideo } from '@/lib/public-videos/contract';
import { localizedUrls } from '@/lib/seo/meta';
import { BRAND } from '@/config/brand';

/**
 * Trình phát nhúng: chỉ có video và một dòng dẫn về trang gốc. Site khác dùng
 * <iframe src="https://<domain>/embed/video/<uuid>" allowfullscreen></iframe>.
 * Google dùng trang này làm embedUrl / player_loc. Không lập chỉ mục riêng: canonical trỏ về trang video.
 */
type Params = Promise<{ id: string }>;

async function load(segment: string): Promise<PublicVideo | null> {
  const id = parseVideoSegment(segment);
  return id ? getPublicVideo(id, null) : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const en = locale !== 'vi';
  const video = await load(id);
  if (!video) return { robots: { index: false, follow: false } };
  return {
    title: `${video.title} | ${BRAND.name}`,
    robots: { index: false, follow: true },
    alternates: { canonical: localizedUrls(videoPath(video))[locale] },
  };
}

export default async function EmbedVideoPage({ params }: { params: Params }) {
  const { id } = await params;
  const locale = await getLocale();
  const en = locale !== 'vi';
  const video = await load(id);
  if (!video || !video.url) notFound();
  const pageUrl = localizedUrls(videoPath(video))[locale];

  return (
    <div className="fixed inset-0 bg-black">
      <video
        src={video.url}
        poster={video.thumbnailUrl ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="h-full w-full object-contain"
      />
      <a
        href={pageUrl}
        target="_blank"
        rel="noopener"
        className="absolute left-3 top-3 max-w-[80%] truncate rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white hover:bg-black/80"
      >
        {video.title} · {BRAND.name}
      </a>
    </div>
  );
}
