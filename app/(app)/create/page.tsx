'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { hasFixedResolution, imageCreditCost, videoCreditCost, VIDEO_DURATIONS, videoChunksOf, type VideoDuration, type VideoService } from '@/config/pricing';
import { SONNESTRA_PRESETS, SonnestraPreset, PipelineMode } from '@/config/presets';
import type { VideoJob } from '@/lib/types';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import { emitCredits } from '@/lib/credits-events';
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
  const [duration, setDuration] = useState<VideoDuration>('5s');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>(
    (searchParams.get('ratio') as '16:9' | '9:16' | '1:1') || '9:16'
  );
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [referenceImages, setReferenceImages] = useState<string[]>([]); // URL xem trước
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]); // file gốc, tải lên khi gửi
  const [service, setService] = useState<VideoService>('pika');
  const [voiceText, setVoiceText] = useState('');
  // Loại đầu ra: video (mặc định) hoặc ảnh (FLUX 3 Klein, chỉ từ chữ)
  const [kind, setKind] = useState<'video' | 'image'>('video');
  // Mô hình ảnh: FLUX là mặc định. Qwen chỉ khi người dùng chọn.
  const [imageService, setImageService] = useState<'flux' | 'qwen'>('flux');
  const isImage = kind === 'image';
  const [voiceGender, setVoiceGender] = useState<'' | 'nu' | 'nam'>('');

  // System & Balance State
  const [balance, setBalance] = useState<number>(0);
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Giá tính theo dịch vụ đang chọn (Pika được tính như 720p vì luôn xuất 768p)
  const creditCost = isImage ? imageCreditCost() : videoCreditCost(service, duration, resolution);
  const serviceName = isImage ? (imageService === 'qwen' ? 'Qwen-Image 2.1 (ảnh)' : 'FLUX 3 Klein (ảnh)') : service === 'pika' ? 'Pika H3 Flex' : service === 'ltx' ? 'LTX 2.3' : 'Wan 2.2 + FLUX';
  const fixedRes = hasFixedResolution(service);
  const hasEnoughCredits = balance >= creditCost;

  // Đếm lỗi liên tiếp của việc tải danh sách job. Sau 3 lần lỗi thì dừng polling, không spam máy chủ.
  const jobsFailures = useRef(0);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchJobsAndBalance = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        jobsFailures.current = 0;
        if (typeof data.balance === 'number') {
          setBalance(data.balance);
          emitCredits(data.balance);
        }
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
        return;
      }
      jobsFailures.current += 1;
      if (res.status === 401) {
        setErrorMsg('Bạn cần đăng nhập để xem tác vụ. Tải lại trang sau khi đăng nhập.');
      } else if (jobsFailures.current >= 3) {
        setErrorMsg(`Máy chủ không trả về danh sách tác vụ (mã ${res.status}). Đã dừng tự tải lại; hãy tải lại trang sau khi kiểm tra cấu hình máy chủ.`);
      }
      if (jobsFailures.current >= 3 && pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    } catch (err) {
      jobsFailures.current += 1;
      console.warn('Jobs fetch error:', err);
      if (jobsFailures.current >= 3 && pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    }
  };

  useEffect(() => {
    void fetchJobsAndBalance();
    pollTimer.current = setInterval(fetchJobsAndBalance, 5000);
    return () => { if (pollTimer.current) clearInterval(pollTimer.current); };
  }, []);

  // Áp dụng mặc định trong Cài đặt. Tỷ lệ trên URL (?ratio=) vẫn được ưu tiên.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (cancelled || !body?.settings) return;
        const s = body.settings as {
          defaultRatio?: '9:16' | '16:9' | '1:1';
          defaultResolution?: '720p' | '1080p';
        };
        if (!searchParams.get('ratio') && s.defaultRatio) setAspectRatio(s.defaultRatio);
        if (s.defaultResolution) setResolution(s.defaultResolution);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Chỉ chạy một lần khi mở trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleKindChange = (next: 'video' | 'image') => {
    setKind(next);
    if (next === 'image') {
      referenceImages.forEach((u) => URL.revokeObjectURL(u));
      setReferenceImages([]);
      setReferenceFiles([]);
    }
  };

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
    const newFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg(`Tệp "${file.name}" vượt quá kích thước 10MB.`);
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg(`Tệp "${file.name}" không đúng định dạng JPG/PNG/WebP.`);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      newImgs.push(previewUrl);
      newFiles.push(file);
    }

    setErrorMsg(null);
    setReferenceImages((prev) => [...prev, ...newImgs]);
    setReferenceFiles((prev) => [...prev, ...newFiles]);
  };

  const removeImage = (index: number) => {
    setReferenceImages((prev) => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, idx) => idx !== index);
    });
    setReferenceFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  /** Tải ảnh tham chiếu thẳng lên Storage bằng signed URL do server cấp. Trả về đường dẫn trong bucket. */
  const uploadReferenceImages = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return [];

    let prep: Response;
    try {
      prep = await fetch('/api/uploads/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: files.map((f) => ({ mime: f.type, size: f.size })) }),
      });
    } catch {
      throw new Error('Không kết nối được máy chủ để tải ảnh lên.');
    }
    const prepData = await prep.json().catch(() => ({}));
    if (!prep.ok) throw new Error(prepData.error?.message || 'Không chuẩn bị được việc tải ảnh lên.');

    const supabase = createSupabaseStorageClient();
    const paths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const { path, token } = prepData.uploads[i];
      const { error } = await supabase.storage
        .from('reference-images')
        .uploadToSignedUrl(path, token, files[i], { contentType: files[i].type });
      if (error) throw new Error(`Tải ảnh "${files[i].name}" thất bại: ${error.message}`);
      paths.push(path);
    }
    return paths;
  };

  const handleSubmitJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessToast(null);

    if (prompt.trim().length < 10) {
      setErrorMsg('Mô tả ý tưởng video phải có ít nhất 10 ký tự.');
      return;
    }

    if (!isImage && pipeline === 'image_to_video' && referenceImages.length === 0) {
      setErrorMsg('Chế độ Image-to-Video yêu cầu tải lên ít nhất 1 ảnh sản phẩm tham chiếu.');
      return;
    }

    if (!hasEnoughCredits) {
      setErrorMsg(`Số dư credit không đủ (${balance} / ${creditCost} credit cần). Vui lòng nạp thêm.`);
      return;
    }

    setSubmitting(true);

    let referencePaths: string[];
    try {
      referencePaths = await uploadReferenceImages(referenceFiles);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không tải được ảnh tham chiếu.');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          duration,
          aspectRatio,
          resolution,
          style: 'cinematic',
          kind,
          ...(isImage ? { imageService } : {}),
          pipeline,
          service,
          referenceImages: referencePaths,
          ...(!isImage && voiceText.trim()
            ? { voiceover: { text: voiceText.trim(), ...(voiceGender ? { gender: voiceGender } : {}) } }
            : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error?.message || 'Không thể tạo tác vụ video.');
      } else {
        setSuccessToast(`Đã ghi nhận tác vụ vào hàng đợi ${serviceName}! Worker sẽ xử lý tự động.`);
        if (typeof data.newBalance === 'number') {
          setBalance(data.newBalance);
          emitCredits(data.newBalance);
        }
        if (data.job) {
          setJobs((prev) => [data.job, ...prev]);
        }
        // Đã gửi thành công: xóa mô tả để không vô tình gửi lại cùng một tác vụ
        setPrompt('');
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
          emitCredits(data.newBalance);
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
              <span>Pipeline {serviceName}</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
            Khởi tạo Video AI
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Chọn mô hình, nhập kịch bản mô tả và đưa tác vụ vào hàng đợi kết xuất GPU.
          </p>
          <Link href="/create/free" className="inline-flex items-center gap-1.5 mt-3 text-xs sm:text-sm font-semibold text-[#FF9F1C] hover:underline">
            <span>Dùng thử miễn phí: 2 video 5 giây mỗi ngày</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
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
          {/* Chọn loại đầu ra */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">Loại đầu ra</label>
            <div className="grid grid-cols-2 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
              {(['video', 'image'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKindChange(k)}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${kind === k ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  {k === 'video' ? 'Video' : 'Ảnh'}
                </button>
              ))}
            </div>
            {isImage && (
              <div className="grid grid-cols-2 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D] mt-2">
                {(['flux', 'qwen'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setImageService(m)}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${imageService === m ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                  >
                    {m === 'flux' ? 'FLUX 3 Klein (mặc định)' : 'Qwen-Image 2.1'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preset Selector */}
          {!isImage && (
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
                        ? 'bg-[#1A2540] border-[#FF9F1C] shadow-md'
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
          )}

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

            {/* Dịch vụ tạo video (giống app: Pika H3 Flex mặc định, có âm thanh) */}
            {!isImage && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                Dịch vụ tạo video
              </label>
              <div className="grid grid-cols-3 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
                <button
                  type="button"
                  onClick={() => setService('pika')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${service === 'pika' ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  Pika H3 Flex (có âm thanh)
                </button>
                <button
                  type="button"
                  onClick={() => setService('wan')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${service === 'wan' ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  Wan 2.2 + FLUX
                </button>
                <button
                  type="button"
                  onClick={() => setService('ltx')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${service === 'ltx' ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  LTX 2.3 (ảnh → video)
                </button>
              </div>
            </div>

            )}

            {/* Pipeline Mode Switcher */}
            {!isImage && (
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

            )}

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
            {(!isImage || imageService === 'flux') && (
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

            )}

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

              {/* Thời lượng: 5 đến 30 giây, mỗi 5 giây là một đoạn. 30 giây là mức tối đa. */}
              {!isImage && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#94A3B8] block">
                  Thời lượng (tối đa 30 giây)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 bg-[#0B1220] p-1 rounded-xl border border-[#26324D]">
                  {VIDEO_DURATIONS.map((dur) => (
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

              )}

              {/* Resolution Tier: Pika luôn 768p nên khóa lựa chọn */}
              {!isImage && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#94A3B8] block">
                  Độ phân giải
                </label>
                {fixedRes ? (
                  <div className="py-1.5 px-3 text-xs font-bold rounded-xl border border-[#26324D] bg-[#0B1220] text-[#94A3B8]">
                    {service === 'pika' ? '768p (cố định với Pika H3 Flex)' : 'Khoảng 1 megapixel (cố định với LTX 2.3)'}
                  </div>
                ) : (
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
                )}
              </div>
              )}
            </div>

            {/* Giọng đọc VieNeu (tùy chọn): ghép thay âm thanh của video */}
            {!isImage && (
            <div className="space-y-1.5">
              <label htmlFor="voiceText" className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                Lời đọc VieNeu (tùy chọn)
              </label>
              <textarea
                id="voiceText"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="Để trống nếu không cần giọng đọc. Video sẽ ghép lời này thay cho âm thanh gốc."
                className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF9F1C]"
              />
              {voiceText.trim() && (
                <div className="flex gap-2 text-xs">
                  {(['', 'nu', 'nam'] as const).map((g) => (
                    <button
                      key={g || 'auto'}
                      type="button"
                      onClick={() => setVoiceGender(g)}
                      className={`px-3 py-1 rounded-lg border font-bold ${voiceGender === g ? 'bg-[#FF9F1C] text-[#0B1220] border-[#FF9F1C]' : 'border-[#26324D] text-[#94A3B8]'}`}
                    >
                      {g === '' ? 'Tự chọn giọng' : g === 'nu' ? 'Giọng nữ' : 'Giọng nam'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            )}

            {/* Submit Action Bar */}
            <div className="pt-4 border-t border-[#1A2540] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#94A3B8]">
                <span>Chi phí: </span>
                <span className="font-extrabold text-[#FF9F1C] text-sm font-mono">
                  {creditCost} credits
                </span>
                <span className="ml-1 text-[11px]">
                  ({videoChunksOf(duration) === 1 ? '1 đoạn' : `${videoChunksOf(duration)} đoạn nối`}, {fixedRes ? (service === 'pika' ? '768p' : '~1MP') : resolution})
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || !hasEnoughCredits}
                className="w-full sm:w-auto bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B1220] px-8 py-3 rounded-full font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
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
          <AuthGate
            next="/create"
            title="Đăng nhập để tạo video"
            description="Video được tạo và trừ credit trên tài khoản của bạn. Đăng nhập hoặc tạo tài khoản để bắt đầu."
          >
            <CreateVideoContent />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
