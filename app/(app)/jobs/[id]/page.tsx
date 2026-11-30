'use client';

import React, { useState, useEffect, use } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { VideoJob } from '@/lib/types';
import {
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

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const loc = en ? 'en-US' : 'vi-VN';
  const [job, setJob] = useState<VideoJob | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Error Report Dialog State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;
    // Dừng hẳn khi job đã kết thúc (không còn thay đổi), tránh gọi API mãi
    const stop = () => {
      stopped = true;
      if (timer) clearInterval(timer);
      timer = null;
    };

    async function fetchJob() {
      if (stopped || document.hidden) return;
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error?.message || v('Không tìm thấy tác vụ video này', 'This video job could not be found'));
          stop();
        } else {
          setJob(data.job);
          if (data.downloadUrl) {
            setDownloadUrl(data.downloadUrl);
          }
          if (data.job && ['done', 'failed', 'cancelled', 'refunded'].includes(data.job.status)) stop();
        }
      } catch {
        setErrorMsg(v('Lỗi kết nối khi tải dữ liệu tác vụ', 'Connection error while loading job data'));
      } finally {
        setLoading(false);
      }
    }

    void fetchJob();
    timer = setInterval(fetchJob, 6000);
    return stop;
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
                      <Clock className="w-10 h-10 text-[#FF9F1C] animate-spin mx-auto" />
                      <div className="text-sm font-bold text-[#F8FAFC]">
                        {job.status === 'running'
                          ? v('Đang tiến hành kết xuất GPU...', 'Rendering on GPU...')
                          : job.status === 'queued'
                          ? v('Đang xếp hàng đợi GPU...', 'Waiting in the GPU queue...')
                          : v('Tác vụ đã hoàn tất / hoàn tiền', 'Job finished / refunded')}
                      </div>
                      <p className="text-xs text-[#94A3B8] max-w-xs mx-auto">
                        {v('Thời gian trung bình từ 60 đến 90 giây. Trang này sẽ tự động làm mới khi video hoàn tất.', 'Average time is 60 to 90 seconds. This page refreshes automatically when the video is ready.')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                {job.status === 'done' && downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={job.kind === 'image' ? `sonnestra_anh_${job.id}.png` : `sonnestra_video_${job.id}.mp4`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-3 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{job.kind === 'image' ? v('Tải ảnh về máy (PNG)', 'Download image (PNG)') : v('Tải video về máy (MP4)', 'Download video (MP4)')}</span>
                  </a>
                )}

                <Link
                  href={`/create?prompt=${encodeURIComponent(job.prompt)}&ratio=${job.options.aspectRatio}`}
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
                  <span className="text-xs bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full font-bold">
                    {v('Trừ', 'Charged')} {job.credit_cost} Credits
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

              {/* Technical Specifications */}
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
