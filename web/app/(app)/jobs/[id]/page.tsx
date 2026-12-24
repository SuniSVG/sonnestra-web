'use client';

import React, { useState, useEffect, use } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import { jobStatusView } from '@/lib/jobs/status-view';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { VideoJob } from '@/lib/types';
import PixelJobPanel from '@/components/pixel/PixelJobPanel';
import {
  Music,
  Download,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertCircle,
  Film,
  Calendar,
  Layers,
  Ratio,
  ArrowLeft,
  Check,
  Copy,
  X,
} from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });
  const [job, setJob] = useState<VideoJob | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fastDownloadUrl, setFastDownloadUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Error Report Dialog State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const view = job ? jobStatusView(job, locale) : null;

  useEffect(() => {
    async function fetchJob() {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error?.message || v('Không tìm thấy tác vụ video này', 'This video job could not be found'));
        } else {
          setJob(data.job);
          if (data.downloadUrl) {
            setDownloadUrl(data.downloadUrl);
          }
          if (data.fastDownloadUrl) {
            setFastDownloadUrl(data.fastDownloadUrl);
          }
        }
      } catch {
        setErrorMsg(v('Lỗi kết nối khi tải dữ liệu tác vụ', 'Connection error while loading job data'));
      } finally {
        setLoading(false);
      }
    }

    fetchJob();
    const interval = setInterval(fetchJob, 15000);
    return () => clearInterval(interval);
  }, [id]);

  const handleCopyPrompt = () => {
    if (!job) return;
    navigator.clipboard.writeText(job.prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitted(true);
    setTimeout(() => {
      setReportModalOpen(false);
    }, 2000);
  };

  // Chế độ hành động đã xong: hiện hai video cạnh nhau (bản thường và bản x1.25)
  const dual = !!job && job.status === 'done' && job.kind !== 'image' && !!downloadUrl && !!fastDownloadUrl;
  const aspectClass = job?.options.aspectRatio === '9:16'
    ? 'aspect-[9/16]'
    : job?.options.aspectRatio === '1:1'
    ? 'aspect-square'
    : 'aspect-[16/9]';

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 w-full">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#FF9F1C] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{v('Quay lại trang Tạo video', 'Back to Create video')}</span>
          </Link>
        </div>

        {loading ? (
          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-12 text-center text-xs text-[#94A3B8]">
            <Clock className="w-6 h-6 text-[#FF9F1C] animate-spin mx-auto mb-2" />
            <span>{v('Đang tải thông tin tác vụ video...', 'Loading video job details...')}</span>
          </div>
        ) : errorMsg || !job ? (
          <div className="bg-[#121B2E] border border-[#F87171] rounded-2xl p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-[#F87171] mx-auto" />
            <h1 className="text-lg font-bold text-[#F87171]">{v('Không tìm thấy tác vụ', 'Job not found')}</h1>
            <p className="text-xs text-[#94A3B8]">{errorMsg}</p>
            <Link
              href="/create"
              className="inline-block bg-[#1A2540] text-[#F8FAFC] px-4 py-2 rounded-full text-xs font-semibold mt-2"
            >
              {v('Tạo video mới', 'Create new video')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Video Player or Progress State */}
            <div className="lg:col-span-7 space-y-4">
              {dual && job && (
                <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-3 sm:p-4 shadow-xl">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {[
                      { key: 'normal', label: v('Bản thường (1x)', 'Normal (1x)'), src: downloadUrl as string, file: `sonnestra_video_${job.id}.mp4` },
                      { key: 'fast', label: v('Bản hành động (x1.25)', 'Action version (x1.25)'), src: fastDownloadUrl as string, file: `sonnestra_video_${job.id}_x1.25.mp4` },
                    ].map((item) => (
                      <div key={item.key} className="space-y-2.5 min-w-0">
                        <div className={`relative bg-black rounded-xl overflow-hidden w-full ${aspectClass}`}>
                          <video
                            src={item.src}
                            controls
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#F8FAFC] truncate">{item.label}</span>
                          <a
                            href={item.src}
                            download={item.file}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-1.5 px-3 rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{v('Tải về', 'Download')}</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {view && (job.status === 'failed' || job.status === 'refunded' || job.status === 'cancelled') && (
                <div className={`rounded-2xl border p-4 space-y-2 ${job.status === 'cancelled' ? 'border-[#26324D] bg-[#121B2E]' : 'border-[#7F1D1D] bg-[#1A0F12]'}`}>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className={`text-sm font-bold ${job.status === 'refunded' ? 'text-[#FBBF24]' : job.status === 'cancelled' ? 'text-[#94A3B8]' : 'text-[#FCA5A5]'}`}>
                      {view.label}
                    </p>
                    {view.refunded !== null && (
                      <span className="text-xs font-bold bg-[#34D399]/15 text-[#34D399] px-2.5 py-0.5 rounded-full">
                        {v(`+${view.refunded} credit đã hoàn`, `+${view.refunded} credits refunded`)}
                      </span>
                    )}
                    {view.refundPending && (
                      <span className="text-xs font-bold bg-[#FBBF24]/15 text-[#FBBF24] px-2.5 py-0.5 rounded-full">
                        {v('Đang hoàn credit', 'Refund pending')}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">{view.detail}</p>
                  {job.error && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] block">{v('Nguyên nhân ghi nhận', 'Recorded reason')}</span>
                      <pre className="bg-[#0B1220] p-3 rounded-lg border border-[#26324D] text-[11px] text-[#FECACA] whitespace-pre-wrap break-words font-mono">{job.error}</pre>
                    </div>
                  )}
                </div>
              )}

              {job.kind === 'pixel' && job.status === 'done' && downloadUrl && (
                <PixelJobPanel job={job} downloadUrl={downloadUrl} locale={locale} />
              )}

              {(job.kind === 'music' || job.kind === 'voice') && (
                <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
                  <div className="flex items-center gap-3">
                    <Music className="w-6 h-6 text-[#FF9F1C] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#F8FAFC] truncate">{job.options.music?.title || job.prompt}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {job.kind === 'voice'
                          ? `${v('Giọng đọc VieNeu', 'VieNeu voice')}${job.options.voice?.voice ? ` · ${job.options.voice.voice}` : ''} · ${audioFormatLabel(job.output_key)}`
                          : `${job.options.music?.mode === 'studio' ? 'Studio' : 'Simple'} · ${job.options.music?.duration ?? '—'}s · ${audioFormatLabel(job.output_key)}`}
                      </p>
                    </div>
                  </div>
                  {job.status === 'done' && downloadUrl ? (
                    <audio controls src={downloadUrl} className="w-full" />
                  ) : view && view.terminal ? (
                    <div className="text-sm text-[#94A3B8] space-y-1">
                      <p className="font-bold text-[#FCA5A5]">{view.label}</p>
                      <p className="text-xs">{view.detail}</p>
                    </div>
                  ) : (
                    <div className="text-sm text-[#94A3B8] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#FF9F1C] animate-spin" />
                      {job.status === 'running'
                        ? v('Đang sáng tác nhạc, thường mất vài phút...', 'Composing the song, usually a few minutes...')
                        : v('Đang chờ trong hàng đợi...', 'Waiting in the queue...')}
                    </div>
                  )}
                </div>
              )}

              {!dual && job.kind !== 'music' && job.kind !== 'voice' && job.kind !== 'pixel' && (
              <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-3 sm:p-4 shadow-xl">
                <div
                  className={`relative bg-black rounded-xl overflow-hidden mx-auto flex items-center justify-center ${
                    job.options.aspectRatio === '9:16'
                      ? 'aspect-[9/16] max-w-[340px]'
                      : job.options.aspectRatio === '1:1'
                      ? 'aspect-square max-w-[440px]'
                      : 'aspect-[16/9] w-full'
                  }`}
                >
                  {job.status === 'done' && downloadUrl && job.kind === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={downloadUrl}
                      alt={job.prompt}
                      className="w-full h-full object-contain"
                    />
                  ) : job.status === 'done' && downloadUrl ? (
                    <video
                      src={downloadUrl}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-8 text-center space-y-3">
                      {view?.spinning ? (
                        <Clock className="w-10 h-10 text-[#FF9F1C] animate-spin mx-auto" />
                      ) : (
                        <AlertCircle className={`w-10 h-10 mx-auto ${view?.refunded !== null ? 'text-[#FBBF24]' : 'text-[#F87171]'}`} />
                      )}
                      <div className="text-sm font-bold text-[#F8FAFC]">{view?.label ?? ''}</div>
                      <p className="text-xs text-[#94A3B8] max-w-xs mx-auto">
                        {view?.spinning
                          ? v('Thời gian trung bình từ 60 đến 90 giây. Trang này sẽ tự động làm mới khi video hoàn tất.', 'Average time is 60 to 90 seconds. This page refreshes automatically when the video is ready.')
                          : view?.detail}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              )}

              {job && job.status === 'done' && job.options.actionMode && !fastDownloadUrl && job.kind !== 'image' && (
                <p className="text-[11px] text-[#FBBF24] leading-relaxed">
                  {v('Bản tăng tốc x1.25 không được tạo cho tác vụ này. Bạn vẫn có bản thường bên dưới.', 'The x1.25 version could not be made for this job. The normal version is still available below.')}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                {job.status === 'done' && downloadUrl && !dual && (
                  <a
                    href={downloadUrl}
                    download={job.kind === 'source' ? `sonnestra_nguon_${job.id}.${(downloadUrl ?? '').split('?')[0].endsWith('.mp3') ? 'mp3' : 'mp4'}` : job.kind === 'image' ? `sonnestra_anh_${job.id}.png` : job.kind === 'music' ? `sonnestra_nhac_${job.id}.${(downloadUrl ?? '').split('?')[0].endsWith('.wav') ? 'wav' : 'mp3'}` : job.kind === 'pixel' ? `sonnestra_pixel_${job.id}.png` : job.kind === 'voice' ? `sonnestra_giong_${job.id}.wav` : `sonnestra_video_${job.id}.mp4`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-3 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{job.kind === 'image' ? v('Tải ảnh về máy (PNG)', 'Download image (PNG)') : job.kind === 'music' ? v('Tải nhạc về máy', 'Download music') : job.kind === 'pixel' ? v('Tải ảnh pixel (PNG)', 'Download pixel art (PNG)') : job.kind === 'voice' ? v('Tải giọng đọc về máy (WAV)', 'Download voice (WAV)') : v('Tải video về máy (MP4)', 'Download video (MP4)')}</span>
                  </a>
                )}

                <Link
                  href={job.kind === 'music' ? `/music?prompt=${encodeURIComponent(job.prompt)}` : job.kind === 'pixel' ? '/pixel-ai' : job.kind === 'voice' ? '/voice' : `/create?prompt=${encodeURIComponent(job.prompt)}&ratio=${job.options.aspectRatio}`}
                  className="bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#F8FAFC] py-3 px-4 rounded-xl font-semibold text-xs transition-colors flex items-center gap-2"
                  title={v('Tạo phiên bản mới từ câu lệnh này', 'Create a new version from this prompt')}
                >
                  <RotateCcw className="w-4 h-4 text-[#FF9F1C]" />
                  <span>{v('Tái tạo', 'Regenerate')} ({v('Tốn', 'costs')} {job.credit_cost} cr)</span>
                </Link>

                <button
                  onClick={() => setReportModalOpen(true)}
                  className="bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#94A3B8] hover:text-[#F87171] py-3 px-3 rounded-xl text-xs transition-colors flex items-center gap-1.5"
                  title={v('Báo cáo lỗi tác vụ để được kiểm tra và hoàn credit', 'Report a job problem to be reviewed and refunded')}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{v('Báo lỗi', 'Report issue')}</span>
                </button>
              </div>
            </div>

            {/* Right: Technical Metadata & Prompt Details */}
            <div className="lg:col-span-5 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 space-y-6 shadow-xl">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-bold block mb-1">
                  {v('Mã tác vụ:', 'Job ID:')} <span className="font-mono text-[#F8FAFC]">{job.id}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${job.status === 'refunded' || job.status === 'cancelled' ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-[#FF9F1C]/15 text-[#FF9F1C]'}`}>
                    {job.status === 'refunded' || job.status === 'cancelled' ? v('Đã hoàn', 'Refunded') : v('Trừ', 'Charged')} {job.credit_cost} Credits
                  </span>
                  <span className="text-xs bg-[#1A2540] text-[#34D399] px-2.5 py-0.5 rounded-full font-semibold">
                    {v('Cụm', 'Provider:')} {job.provider}
                  </span>
                </div>
              </div>

              {/* Prompt Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider">
                    {v('Prompt đã sử dụng', 'Prompt used')}
                  </span>
                  <button
                    onClick={handleCopyPrompt}
                    className="text-[11px] text-[#94A3B8] hover:text-[#FF9F1C] flex items-center gap-1"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-3 h-3 text-[#34D399]" />
                        <span className="text-[#34D399]">{v('Đã chép', 'Copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{v('Sao chép', 'Copy')}</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-[#0B1220] p-3.5 rounded-xl border border-[#26324D] text-xs text-[#F8FAFC] leading-relaxed font-mono">
                  {job.prompt}
                </div>
              </div>

              {job.kind === 'music' && (
                <MusicSpecs job={job} v={v} />
              )}

              {job.kind !== 'music' && job.kind !== 'voice' && job.kind !== 'pixel' && (
              <div className="space-y-3 border-t border-[#1A2540] pt-4 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] block">
                  {v('Thông số kết xuất', 'Render settings')}
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]/60">
                    <span className="text-[#94A3B8] block text-[10px]">{v('Tỉ lệ khung hình', 'Aspect ratio')}</span>
                    <span className="font-bold text-[#F8FAFC]">{job.options.aspectRatio}</span>
                  </div>
                  <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]/60">
                    <span className="text-[#94A3B8] block text-[10px]">{v('Thời lượng', 'Duration')}</span>
                    <span className="font-bold text-[#F8FAFC]">{job.options.duration}</span>
                  </div>
                  <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]/60">
                    <span className="text-[#94A3B8] block text-[10px]">{v('Độ phân giải', 'Resolution')}</span>
                    <span className="font-bold text-[#F8FAFC]">{job.options.resolution}</span>
                  </div>
                  <div className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]/60">
                    <span className="text-[#94A3B8] block text-[10px]">{v('Phong cách', 'Style')}</span>
                    <span className="font-bold text-[#F8FAFC]">{job.options.style}</span>
                  </div>
                </div>
              </div>
)}

              {/* Timestamps */}
              <div className="space-y-1.5 border-t border-[#1A2540] pt-4 text-[11px] text-[#94A3B8]">
                <div className="flex justify-between">
                  <span>{v('Thời điểm khởi tạo:', 'Created:')}</span>
                  <span className="font-mono text-[#F8FAFC]">
                    {new Date(job.created_at).toLocaleString(loc)}
                  </span>
                </div>
                {job.finished_at && (
                  <div className="flex justify-between">
                    <span>{v('Thời điểm hoàn thành:', 'Completed:')}</span>
                    <span className="font-mono text-[#34D399]">
                      {new Date(job.finished_at).toLocaleString(loc)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal Báo Lỗi */}
        {reportModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-[#FF9F1C]" />
                  <span>{v('Báo lỗi tác vụ', 'Report job')} #{job?.id}</span>
                </h3>
                <button
                  onClick={() => setReportModalOpen(false)}
                  className="text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {reportSubmitted ? (
                <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-xl p-4 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-[#34D399] mx-auto" />
                  <p className="text-xs text-[#34D399] font-bold">
                    {v('Đã gửi báo cáo lỗi thành công! Đội ngũ kỹ thuật sẽ rà soát và tự động hoàn credit nếu xác nhận sự cố GPU.', 'Your problem report was sent. Our team will review it and automatically refund credits if a GPU issue is confirmed.')}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleReportSubmit} className="space-y-3">
                  <p className="text-xs text-[#94A3B8]">
                    {v('Vui lòng mô tả chi tiết lỗi bạn gặp phải (ví dụ: video bị biến dạng, không hiển thị hình ảnh, tải về không thành công...):', 'Please describe the problem in detail (for example: distorted video, no image shown, download failed...):')}
                  </p>
                  <textarea
                    rows={3}
                    required
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder={v('Mô tả cụ thể sự cố để được xử lý nhanh nhất...', 'Describe the issue specifically so it can be handled quickly...')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] outline-none"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setReportModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs text-[#94A3B8] hover:bg-[#1A2540]"
                    >
                      {v('Hủy bỏ', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-2 rounded-xl font-bold text-xs"
                    >
                      {v('Gửi báo lỗi', 'Send report')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}


/** Nhãn định dạng file âm thanh từ đường dẫn đầu ra. */
function audioFormatLabel(outputKey?: string | null): string {
  if (!outputKey) return '—';
  if (outputKey.endsWith('.wav')) return 'WAV';
  if (outputKey.endsWith('.mp3')) return 'MP3';
  return '—';
}

type MusicOptions = NonNullable<VideoJob['options']['music']>;

/** Toàn bộ thông số của bài nhạc: cấu hình đã gửi và kết quả thực tế từ Space. */
function MusicSpecs({ job, v }: { job: VideoJob; v: (vi: string, e: string) => string }) {
  const mu = job.options.music as MusicOptions | undefined;
  let result: { seed?: number | null; info?: string | null } = {};
  try { result = job.result_text ? JSON.parse(job.result_text) : {}; } catch { result = {}; }
  if (!mu) return null;

  const rows: Array<[string, string | number | null | undefined]> = [
    [v('Chế độ', 'Mode'), mu.mode === 'studio' ? 'Studio' : 'Simple'],
    [v('Thời lượng yêu cầu', 'Requested duration'), `${mu.duration}s`],
    [v('Định dạng file', 'File format'), audioFormatLabel(job.output_key)],
    [v('Nhạc không lời', 'Instrumental'), mu.instrumental ? v('Có', 'Yes') : v('Không', 'No')],
    [v('Seed', 'Seed'), result.seed != null ? String(result.seed) : mu.randomizeSeed ? v('Ngẫu nhiên', 'Random') : String(mu.seed ?? 0)],
    [v('Headroom (s)', 'Headroom (s)'), mu.headroom],
    [v('Số bước flow-matching', 'Flow-matching steps'), mu.steps],
    [v('Guidance', 'Guidance'), mu.guidance],
    [v('Kết quả Space', 'Space result'), result.info ?? null],
  ];

  const blocks: Array<[string, string | undefined]> = [
    [v('Tiêu đề', 'Title'), mu.title],
    [v('Mô tả', 'Description'), mu.description],
    [v('Lời', 'Lyrics'), mu.lyrics],
    [v('Thông số chung (global metadata)', 'Global metadata'), mu.globalMeta],
    [v('Chi tiết giọng hát', 'Vocal details'), mu.vocals],
    [v('Phối khí', 'Arrangement'), mu.arrangement],
  ];

  return (
    <div className="space-y-4 border-t border-[#1A2540] pt-4 text-xs">
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] block">
        {v('Thông số bài nhạc', 'Song settings')}
      </span>
      <div className="grid grid-cols-2 gap-2">
        {rows.map(([label, value]) => (
          <div key={label} className="bg-[#0B1220] p-2.5 rounded-lg border border-[#26324D]/60">
            <span className="text-[#94A3B8] block text-[10px]">{label}</span>
            <span className="font-bold text-[#F8FAFC] break-words">{value === null || value === undefined || value === '' ? '—' : value}</span>
          </div>
        ))}
      </div>
      {blocks.filter(([, text]) => text && text.trim()).map(([label, text]) => (
        <div key={label} className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] block">{label}</span>
          <pre className="bg-[#0B1220] p-3 rounded-lg border border-[#26324D] text-[11px] text-[#F8FAFC] whitespace-pre-wrap break-words font-mono">{text}</pre>
        </div>
      ))}
    </div>
  );
}
