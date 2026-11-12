'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { calculateVideoCreditCost } from '@/config/pricing';
import { SONNESTRA_PRESETS, SonnestraPreset, PipelineMode } from '@/config/presets';
import type { VideoJob } from '@/lib/types';
import {
  Sparkles,
  Upload,
  X,
  Clock,
  CheckCircle2,
  AlertCircle,
  Film,
  Download,
  RotateCcw,
  Ban,
  Coins,
  ChevronRight,
  Layers,
  Wand2,
  Image as ImageIcon,
  Cpu,
} from 'lucide-react';

function CreateVideoContent() {
  const searchParams = useSearchParams();

  // Pipeline Mode
  const [pipeline, setPipeline] = useState<PipelineMode>('text_to_video');

  // Form State
  const [prompt, setPrompt] = useState(searchParams.get('prompt') || '');
  const [duration, setDuration] = useState<'5s' | '10s' | '15s'>('5s');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>(
    (searchParams.get('ratio') as '16:9' | '9:16' | '1:1') || '9:16'
  );
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [referenceImages, setReferenceImages] = useState<string[]>([]);

  // System & Balance State
  const [balance, setBalance] = useState<number>(100);
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Calculate live credit cost based on Wan 2.2 chunks
  const creditCost = calculateVideoCreditCost(duration, resolution);
  const hasEnoughCredits = balance >= creditCost;

  const fetchJobsAndBalance = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.balance === 'number') setBalance(data.balance);
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
      }
    } catch (err) {
      console.warn('Jobs fetch error:', err);
    }
  };

  useEffect(() => {
    void fetchJobsAndBalance();
    const interval = setInterval(fetchJobsAndBalance, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApplyPreset = (preset: SonnestraPreset) => {
    setPipeline(preset.pipeline);
    setDuration(preset.defaultDuration);
    setAspectRatio(preset.defaultRatio);
    if (!prompt.trim()) {
      setPrompt(preset.promptHelper);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (referenceImages.length + files.length > 3) {
      setErrorMsg('Bạn chỉ có thể tải lên tối đa 3 ảnh tham chiếu.');
      return;
    }

    const newImgs: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg(`Tệp "${file.name}" vượt quá kích thước 5MB.`);
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg(`Tệp "${file.name}" không đúng định dạng JPG/PNG/WebP.`);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      newImgs.push(previewUrl);
    }

    setErrorMsg(null);
    setReferenceImages((prev) => [...prev, ...newImgs]);
  };

  const removeImage = (index: number) => {
    setReferenceImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessToast(null);

    if (prompt.trim().length < 10) {
      setErrorMsg('Mô tả ý tưởng video phải có ít nhất 10 ký tự.');
      return;
    }

    if (pipeline === 'image_to_video' && referenceImages.length === 0) {
      setErrorMsg('Chế độ Image-to-Video yêu cầu tải lên ít nhất 1 ảnh sản phẩm tham chiếu.');
      return;
    }

    if (!hasEnoughCredits) {
      setErrorMsg(`Số dư credit không đủ (${balance} / ${creditCost} credit cần). Vui lòng nạp thêm.`);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          duration,
          aspectRatio,
          resolution,
          style: pipeline,
          pipeline,
          referenceImages: referenceImages.map((_, i) => `https://picsum.photos/seed/ref_${i}/512/512`),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error?.message || 'Không thể tạo tác vụ video.');
      } else {
        setSuccessToast('Đã ghi nhận tác vụ vào hàng đợi GPU Wan 2.2! Worker sẽ xử lý tự động.');
        if (typeof data.newBalance === 'number') {
          setBalance(data.newBalance);
        }
        if (data.job) {
          setJobs((prev) => [data.job, ...prev]);
        }
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ khi gửi tác vụ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/cancel`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessToast('Đã hủy tác vụ và hoàn credit thành công!');
        if (typeof data.newBalance === 'number') {
          setBalance(data.newBalance);
        }
        fetchJobsAndBalance();
      } else {
        setErrorMsg(data.error?.message || 'Không thể hủy tác vụ này.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối khi hủy tác vụ.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-widest font-bold bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full border border-[#FF9F1C]/30 flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              <span>Pipeline Wan 2.2 & FLUX</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
            Khởi tạo Video AI
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Chọn mô hình, nhập kịch bản mô tả và đưa tác vụ vào hàng đợi kết xuất GPU.
          </p>
        </div>

        {/* Live Credit Badge */}
        <div className="flex items-center gap-3">
          <div className="bg-[#121B2E] border border-[#26324D] px-4 py-2 rounded-xl flex items-center gap-2 text-sm">
            <Coins className="w-4 h-4 text-[#FF9F1C]" />
            <span className="text-xs text-[#94A3B8]">Số dư:</span>
            <span className="font-bold text-[#FF9F1C]">{balance}</span>
            <span className="text-xs text-[#94A3B8]">credits</span>
          </div>
          <Link
            href="/pricing"
            className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
          >
            + Nạp thêm
          </Link>
        </div>
      </div>

      {/* Main Grid: Left = Generator Form, Right = Active Jobs Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form */}
        <div className="lg:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          {/* Preset Selector */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] block">
              Mẫu Preset Thiết lập Nhanh:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SONNESTRA_PRESETS.map((p) => {
                const isActive = pipeline === p.pipeline;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isActive
                        ? 'bg-[#1A2540] border-[#FF9F1C] shadow-md shadow-[#FF9F1C]/10'
                        : 'bg-[#0B1220] border-[#26324D] hover:border-[#3a4b73]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#F8FAFC] flex items-center justify-between">
                      <span>{p.label.split('(')[0]}</span>
                    </div>
                    <p className="text-[10px] text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmitJob} className="space-y-6">
            {errorMsg && (
              <div className="bg-[#F87171]/10 border border-[#F87171]/30 rounded-xl p-3.5 text-xs text-[#F87171] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span>{errorMsg}</span>
                  {!hasEnoughCredits && (
                    <Link
                      href="/pricing"
                      className="block font-bold text-[#FF9F1C] underline mt-1"
                    >
                      Bấm vào đây để nạp thêm credit ngay →
                    </Link>
                  )}
                </div>
              </div>
            )}

            {successToast && (
              <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-xl p-3.5 text-xs text-[#34D399] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successToast}</span>
              </div>
            )}

            {/* Pipeline Mode Switcher */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                Chế độ tạo video (Pipeline Mode)
              </label>
              <div className="grid grid-cols-3 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
                <button
                  type="button"
                  onClick={() => setPipeline('text_to_video')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    pipeline === 'text_to_video'
                      ? 'bg-[#FF9F1C] text-[#0B1220] shadow-sm'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Text to Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPipeline('image_to_video')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    pipeline === 'image_to_video'
                      ? 'bg-[#FF9F1C] text-[#0B1220] shadow-sm'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Image to Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPipeline('long_video');
                    if (duration === '5s') setDuration('10s');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    pipeline === 'long_video'
                      ? 'bg-[#FF9F1C] text-[#0B1220] shadow-sm'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Chain Nối Dài</span>
                </button>
              </div>
            </div>

            {/* Prompt Textarea */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="prompt"
                  className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  <span>Kịch bản câu lệnh (Prompt)</span>
                </label>
                <span
                  className={`text-[11px] font-mono ${
                    prompt.length > 900 ? 'text-[#F87171]' : 'text-[#94A3B8]'
                  }`}
                >
                  {prompt.length} / 1000 ký tự
                </span>
              </div>

              <textarea
                id="prompt"
                rows={4}
                maxLength={1000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Mô tả bối cảnh, ánh sáng, chuyển động máy quay và chủ thể bằng tiếng Việt tự nhiên..."
                required
                className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors leading-relaxed"
              />
            </div>

            {/* Reference Images Upload (Required if Image-to-Video) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  <span>
                    Ảnh tham chiếu {pipeline === 'image_to_video' ? '(Bắt buộc)' : '(Tùy chọn)'}
                  </span>
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  {referenceImages.length} / 3 ảnh
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {referenceImages.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-xl overflow-hidden border border-[#26324D] group bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`Ảnh tham chiếu ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-[#F87171] text-white p-1 rounded-full transition-colors"
                      title="Xóa ảnh này"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {referenceImages.length < 3 && (
                  <label className="aspect-square border-2 border-dashed border-[#26324D] hover:border-[#FF9F1C] rounded-xl flex flex-col items-center justify-center p-3 cursor-pointer transition-colors bg-[#0B1220]/50 hover:bg-[#1A2540]/30 text-center">
                    <Upload className="w-5 h-5 text-[#94A3B8] mb-1" />
                    <span className="text-[11px] text-[#94A3B8]">Tải ảnh sản phẩm (Max 5MB)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      multiple
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Options Row: Aspect Ratio, Duration, Resolution */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {/* Aspect Ratio */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#94A3B8] block">
                  Tỉ lệ khung hình
                </label>
                <div className="grid grid-cols-3 gap-1 bg-[#0B1220] p-1 rounded-xl border border-[#26324D]">
                  {(['9:16', '16:9', '1:1'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                        aspectRatio === ratio
                          ? 'bg-[#FF9F1C] text-[#0B1220]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration (5s = 1 đoạn Wan, 10s = 2 đoạn chain, 15s = 3 đoạn chain) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#94A3B8] block">
                  Thời lượng (Số đoạn Wan)
                </label>
                <div className="grid grid-cols-3 gap-1 bg-[#0B1220] p-1 rounded-xl border border-[#26324D]">
                  {(['5s', '10s', '15s'] as const).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDuration(dur)}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                        duration === dur
                          ? 'bg-[#FF9F1C] text-[#0B1220]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resolution Tier */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#94A3B8] block">
                  Độ phân giải
                </label>
                <div className="grid grid-cols-2 gap-1 bg-[#0B1220] p-1 rounded-xl border border-[#26324D]">
                  {(['720p', '1080p'] as const).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setResolution(res)}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                        resolution === res
                          ? 'bg-[#FF9F1C] text-[#0B1220]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Submit Action Bar */}
            <div className="pt-4 border-t border-[#1A2540] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#94A3B8]">
                <span>Chi phí: </span>
                <span className="font-extrabold text-[#FF9F1C] text-sm font-mono">
                  {creditCost} credits
                </span>
                <span className="ml-1 text-[11px]">
                  ({duration === '5s' ? '1 đoạn Wan' : duration === '10s' ? '2 đoạn Chain' : '3 đoạn Chain'}, {resolution})
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || !hasEnoughCredits}
                className="w-full sm:w-auto bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B1220] px-8 py-3 rounded-full font-bold text-sm transition-all shadow-lg shadow-[#FF9F1C]/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
              >
                {submitting ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Đang đưa vào hàng đợi...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tạo video ({creditCost} credit)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Jobs Queue & Status */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
              <Film className="w-4 h-4 text-[#FF9F1C]" />
              <span>Hàng đợi Video GPU</span>
            </h2>
            <span className="text-[11px] text-[#94A3B8]">
              Cập nhật mỗi 5 giây
            </span>
          </div>

          <div className="space-y-3">
            {jobs.length === 0 ? (
              <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-8 text-center text-xs text-[#94A3B8]">
                Chưa có tác vụ nào trong hàng đợi.
              </div>
            ) : (
              jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="bg-[#121B2E] border border-[#26324D] rounded-xl p-4 space-y-2.5 transition-colors hover:border-[#3a4b73]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[#94A3B8]">
                      {new Date(job.created_at).toLocaleTimeString('vi-VN')}
                    </span>
                    {job.status === 'done' && (
                      <span className="inline-flex items-center gap-1 bg-[#34D399]/15 text-[#34D399] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Hoàn tất</span>
                      </span>
                    )}
                    {job.status === 'running' && (
                      <span className="inline-flex items-center gap-1 bg-[#FF9F1C]/15 text-[#FF9F1C] px-2 py-0.5 rounded-full text-[11px] font-bold animate-pulse">
                        <Clock className="w-3 h-3" />
                        <span>Worker đang tạo...</span>
                      </span>
                    )}
                    {job.status === 'queued' && (
                      <span className="inline-flex items-center gap-1 bg-[#94A3B8]/15 text-[#94A3B8] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <Clock className="w-3 h-3" />
                        <span>Đang chờ Worker GPU</span>
                      </span>
                    )}
                    {job.status === 'refunded' && (
                      <span className="inline-flex items-center gap-1 bg-[#FBBF24]/15 text-[#FBBF24] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <RotateCcw className="w-3 h-3" />
                        <span>Đã hoàn credit</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#F8FAFC] line-clamp-2 leading-relaxed font-mono">
                    &ldquo;{job.prompt}&rdquo;
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-[#94A3B8] pt-1 border-t border-[#1A2540]">
                    <span>
                      {job.options.aspectRatio} • {job.options.duration} • {job.credit_cost} cr
                    </span>

                    <div className="flex items-center gap-3">
                      {job.status === 'queued' && (
                        <button
                          onClick={() => handleCancelJob(job.id)}
                          className="text-[#F87171] hover:underline flex items-center gap-1 font-semibold"
                        >
                          <Ban className="w-3 h-3" />
                          <span>Hủy</span>
                        </button>
                      )}

                      <Link
                        href={`/jobs/${job.id}`}
                        className="text-[#FF9F1C] hover:underline font-semibold flex items-center gap-1"
                      >
                        <span>Chi tiết</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CreateVideoPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">Đang chuẩn bị trình tạo video...</div>}>
          <CreateVideoContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
