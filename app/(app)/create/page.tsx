'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { referenceMimeOf } from '@/lib/upload/reference-mime';
import { useSearchParams } from 'next/navigation';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { hasFixedResolution, imageCreditCost, videoCreditCost, VIDEO_DURATIONS, videoChunksOf, type VideoDuration, type VideoService } from '@/config/pricing';
import { SONNESTRA_PRESETS, SonnestraPreset, PipelineMode } from '@/config/presets';
import type { VideoJob } from '@/lib/types';
import { previewUrlOf } from '@/lib/jobs/preview';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import { emitCredits } from '@/lib/credits-events';
import { useLocale } from '@/components/i18n/LocaleProvider';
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
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const nf = (n: number) => n.toLocaleString(en ? 'en-US' : 'vi-VN');
  const loc = en ? 'en-US' : 'vi-VN';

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
  // Loại đầu ra: video (mặc định) hoặc ảnh (FLUX 3 Klein, có thể kèm ảnh tham chiếu)
  const [kind, setKind] = useState<'video' | 'image'>('video');
  // Mô hình ảnh: FLUX là mặc định. Qwen chỉ khi người dùng chọn.
  const [imageService, setImageService] = useState<'flux' | 'qwen'>('flux');
  const isImage = kind === 'image';
  // Chế độ Pika (VPS v29) và FLUX: mặc định Text khi chưa có ảnh; hai chế độ này tự đồng bộ theo số ảnh
  const [pikaMode, setPikaMode] = useState<PikaModeValue>('text');
  const [imageMode, setImageMode] = useState<FluxModeValue>('text');
  const [voiceGender, setVoiceGender] = useState<'' | 'nu' | 'nam'>('');

  // System & Balance State
  const [balance, setBalance] = useState<number>(0);
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Giá tính theo dịch vụ đang chọn (Pika được tính như 720p vì luôn xuất 768p)
  const creditCost = isImage ? imageCreditCost() : videoCreditCost(service, duration, resolution);
  const imageTag = v('(ảnh)', '(image)');
  const serviceName = isImage
    ? (imageService === 'qwen' ? `Qwen-Image 2.1 ${imageTag}` : `FLUX 3 Klein ${imageTag}`)
    : service === 'pika' ? 'Pika H3 Flex' : service === 'ltx' ? 'LTX 2.3' : 'Wan 2.2 + FLUX';
  const fixedRes = hasFixedResolution(service);
  const hasEnoughCredits = balance >= creditCost;

  const refCount = referenceImages.length;
  // Tối đa 3 ảnh: ảnh đầu là ảnh gốc, ảnh 2 và 3 là ảnh tham chiếu (Klein nhận đúng thứ tự này)
  const maxRefs = 3;
  // Chế độ Pika do người dùng chọn; pipeline chỉ đặt mặc định (xem effect bên dưới), không khóa
  const effectivePikaMode: PikaModeValue = pikaMode;
  const sendPikaMode = !isImage && service === 'pika';
  const sendImageMode = isImage && imageService === 'flux';

  const isPikaModeDisabled = (m: PikaModeValue): boolean => {
    if (m === 'text') return refCount > 0;
    if (m === 'first_frame') return refCount === 0 || refCount > 1;
    return refCount === 0;
  };
  const isFluxModeDisabled = (m: FluxModeValue): boolean =>
    m === 'text' ? refCount > 0 : refCount === 0;

  // Khi số ảnh đổi, đưa chế độ về trạng thái hợp lệ (0 ảnh: Text; có ảnh: không còn Text)
  // Ảnh đầu tiên ở pipeline Image to Video mặc định là Khung đầu; các trường hợp còn lại mặc định Tham chiếu.
  useEffect(() => {
    setPikaMode((prev) => {
      if (refCount === 0) return 'text';
      if (prev === 'text') return pipeline === 'image_to_video' && refCount === 1 ? 'first_frame' : 'reference';
      if (refCount > 1 && prev === 'first_frame') return 'reference';
      return prev;
    });
    setImageMode(refCount === 0 ? 'text' : 'reference');
  }, [refCount, pipeline]);

  // Đếm lỗi liên tiếp của việc tải danh sách job. Sau 3 lần lỗi thì dừng polling, không spam máy chủ.
  const jobsFailures = useRef(0);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const lastEmittedBalance = useRef<number | null>(null);

  const fetchJobsAndBalance = async () => {
    // Tab ẩn thì không cần làm mới; khi quay lại tab sẽ tải ngay
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        jobsFailures.current = 0;
        if (typeof data.balance === 'number') {
          setBalance(data.balance);
          // Chỉ báo cho navbar khi số dư đổi, để không kích hoạt tải lại số token mỗi 5 giây
          if (data.balance !== lastEmittedBalance.current) {
            lastEmittedBalance.current = data.balance;
            emitCredits(data.balance);
          }
        }
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
        return;
      }
      jobsFailures.current += 1;
      if (res.status === 401) {
        setErrorMsg(v('Bạn cần đăng nhập để xem tác vụ. Tải lại trang sau khi đăng nhập.', 'Please sign in to view your jobs. Reload the page after signing in.'));
      } else if (jobsFailures.current >= 3) {
        setErrorMsg(v(
          `Máy chủ không trả về danh sách tác vụ (mã ${res.status}). Đã dừng tự tải lại; hãy tải lại trang sau khi kiểm tra cấu hình máy chủ.`,
          `The server did not return the job list (code ${res.status}). Automatic reload has stopped; reload the page after checking the server configuration.`
        ));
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
  }, []);

  // Có tác vụ đang chờ hoặc đang chạy: làm mới 5 giây; nhàn rỗi: 30 giây
  const hasActiveJobs = jobs.some((j) => j.status === 'queued' || j.status === 'running');
  useEffect(() => {
    pollTimer.current = setInterval(fetchJobsAndBalance, hasActiveJobs ? 5000 : 30000);
    const onVisible = () => { if (!document.hidden) void fetchJobsAndBalance(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      if (pollTimer.current) clearInterval(pollTimer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActiveJobs]);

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

  const clearReferences = () => {
    referenceImages.forEach((u) => URL.revokeObjectURL(u));
    setReferenceImages([]);
    setReferenceFiles([]);
  };

  // Ảnh tham chiếu giữ nguyên khi đổi giữa video và ảnh FLUX (FLUX nhận ảnh qua input_images).
  // Qwen chưa nhận ảnh tham chiếu: ô tải ảnh bị ẩn nên phải bỏ ảnh đã chọn, nếu không server sẽ từ chối.
  const handleKindChange = (next: 'video' | 'image') => {
    setKind(next);
    if (next === 'image' && imageService === 'qwen') clearReferences();
  };

  const handleImageServiceChange = (next: 'flux' | 'qwen') => {
    setImageService(next);
    if (next === 'qwen') clearReferences();
  };

  const handleApplyPreset = (preset: SonnestraPreset) => {
    setPipeline(preset.pipeline);
    setDuration(preset.defaultDuration);
    setAspectRatio(preset.defaultRatio);
    if (!prompt.trim()) {
      setPrompt(en ? preset.promptHelperEn : preset.promptHelper);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Chép danh sách trước khi reset ô chọn, để chọn lại đúng tệp đó vẫn kích hoạt onChange
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    if (referenceImages.length + files.length > maxRefs) {
      setErrorMsg(v(`Bạn chỉ có thể tải lên tối đa ${maxRefs} ảnh tham chiếu.`, `You can upload up to ${maxRefs} reference images.`));
      return;
    }

    const newImgs: string[] = [];
    const newFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg(v(`Tệp "${file.name}" vượt quá kích thước 10MB.`, `"${file.name}" is larger than 10MB.`));
        return;
      }
      if (!referenceMimeOf(file)) {
        setErrorMsg(v(`Tệp "${file.name}" không đúng định dạng JPG/PNG/WebP.`, `"${file.name}" is not a JPG, PNG or WebP file.`));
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

  // Đưa một ảnh lên vị trí ảnh gốc (vị trí 0), các ảnh khác giữ nguyên thứ tự
  const promoteToBase = (index: number) => {
    if (index <= 0) return;
    const move = <T,>(list: T[]): T[] => {
      const next = [...list];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return next;
    };
    setReferenceImages((prev) => move(prev));
    setReferenceFiles((prev) => move(prev));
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
        body: JSON.stringify({ files: files.map((f) => ({ mime: referenceMimeOf(f) ?? f.type, size: f.size })) }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new Error(v('Không kết nối được máy chủ để tải ảnh lên.', 'Could not reach the server to upload images.'));
    }
    const prepData = await prep.json().catch(() => ({}));
    if (!prep.ok) throw new Error(prepData.error?.message || v('Không chuẩn bị được việc tải ảnh lên.', 'Could not prepare the image upload.'));

    const supabase = createSupabaseStorageClient();
    const paths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const { path, token } = prepData.uploads[i];
      const { error } = await withTimeout(
        supabase.storage
          .from('reference-images')
          .uploadToSignedUrl(path, token, files[i], { contentType: referenceMimeOf(files[i]) ?? files[i].type }),
        120_000,
        v(`Tải ảnh "${files[i].name}" quá lâu. Kiểm tra mạng rồi thử lại.`, `Uploading "${files[i].name}" took too long. Check your connection and try again.`)
      );
      if (error) throw new Error(v(`Tải ảnh "${files[i].name}" thất bại: ${error.message}`, `Failed to upload "${files[i].name}": ${error.message}`));
      paths.push(path);
    }
    return paths;
  };

  const handleSubmitJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessToast(null);

    if (prompt.trim().length < 10) {
      setErrorMsg(v('Mô tả ý tưởng video phải có ít nhất 10 ký tự.', 'The video idea must be at least 10 characters.'));
      return;
    }

    if (!isImage && pipeline === 'image_to_video' && referenceImages.length === 0) {
      setErrorMsg(v('Chế độ Image-to-Video yêu cầu tải lên ít nhất 1 ảnh sản phẩm tham chiếu.', 'Image-to-Video mode requires at least 1 reference product image.'));
      return;
    }

    if (!hasEnoughCredits) {
      setErrorMsg(v(
        `Số dư credit không đủ (${balance} / ${creditCost} credit cần). Vui lòng nạp thêm.`,
        `Not enough credits (${balance} / ${creditCost} credits needed). Please top up.`
      ));
      return;
    }

    setSubmitting(true);

    let referencePaths: string[];
    try {
      referencePaths = await uploadReferenceImages(referenceFiles);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : v('Không tải được ảnh tham chiếu.', 'Could not upload the reference images.'));
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        signal: AbortSignal.timeout(60_000),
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
          ...(sendPikaMode ? { pikaMode: effectivePikaMode } : {}),
          ...(sendImageMode ? { imageMode } : {}),
          ...(!isImage && voiceText.trim()
            ? { voiceover: { text: voiceText.trim(), ...(voiceGender ? { gender: voiceGender } : {}) } }
            : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error?.message || v('Không thể tạo tác vụ video.', 'Could not create the video job.'));
      } else {
        setSuccessToast(v(
          `Đã ghi nhận tác vụ vào hàng đợi ${serviceName}! Worker sẽ xử lý tự động.`,
          `Job added to the ${serviceName} queue! A worker will process it automatically.`
        ));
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
    } catch (err) {
      const timedOut = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      setErrorMsg(
        timedOut
          ? v(
              'Máy chủ phản hồi quá chậm. Tác vụ có thể đã được tạo: kiểm tra danh sách tác vụ và số dư trước khi gửi lại, để tránh trừ credit hai lần.',
              'The server responded too slowly. The job may already have been created: check your job list and balance before submitting again, to avoid being charged twice.'
            )
          : err instanceof Error && err.message
            ? err.message
            : v('Lỗi kết nối máy chủ khi gửi tác vụ.', 'Connection error while submitting the job.')
      );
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
        setSuccessToast(v('Đã hủy tác vụ và hoàn credit thành công!', 'Job cancelled and credits refunded.'));
        if (typeof data.newBalance === 'number') {
          setBalance(data.newBalance);
          emitCredits(data.newBalance);
        }
        fetchJobsAndBalance();
      } else {
        setErrorMsg(data.error?.message || v('Không thể hủy tác vụ này.', 'Could not cancel this job.'));
      }
    } catch {
      setErrorMsg(v('Lỗi kết nối khi hủy tác vụ.', 'Connection error while cancelling the job.'));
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
            {v('Khởi tạo Video AI', 'Start an AI video')}
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            {v(
              'Chọn mô hình, nhập kịch bản mô tả và đưa tác vụ vào hàng đợi kết xuất GPU.',
              'Choose a model, write your script description and queue the job for GPU rendering.'
            )}
          </p>
          <Link href="/create/free" className="inline-flex items-center gap-1.5 mt-3 text-xs sm:text-sm font-semibold text-[#FF9F1C] hover:underline">
            <span>{v('Dùng thử miễn phí: 2 video 5 giây mỗi ngày', 'Try it free: 2 five-second videos per day')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Live Credit Badge */}
        <div className="flex items-center gap-3">
          <div className="bg-[#121B2E] border border-[#26324D] px-4 py-2 rounded-xl flex items-center gap-2 text-sm">
            <Coins className="w-4 h-4 text-[#FF9F1C]" />
            <span className="text-xs text-[#94A3B8]">{v('Số dư:', 'Balance:')}</span>
            <span className="font-bold text-[#FF9F1C]">{balance}</span>
            <span className="text-xs text-[#94A3B8]">credits</span>
          </div>
          <Link
            href="/pricing"
            className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
          >
            {v('+ Nạp thêm', '+ Top up')}
          </Link>
        </div>
      </div>

      {/* Main Grid: Left = Generator Form, Right = Active Jobs Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form */}
        <div className="lg:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          {/* Chọn loại đầu ra */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">{v('Loại đầu ra', 'Output type')}</label>
            <div className="grid grid-cols-2 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
              {(['video', 'image'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKindChange(k)}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${kind === k ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  {k === 'video' ? 'Video' : v('Ảnh', 'Image')}
                </button>
              ))}
            </div>
            {isImage && (
              <div className="grid grid-cols-2 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D] mt-2">
                {(['flux', 'qwen'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleImageServiceChange(m)}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${imageService === m ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                  >
                    {m === 'flux' ? v('FLUX 3 Klein (mặc định)', 'FLUX 3 Klein (default)') : 'Qwen-Image 2.1'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preset Selector */}
          {!isImage && (
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] block">
              {v('Mẫu Preset Thiết lập Nhanh:', 'Quick setup presets:')}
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
                      <span>{(en ? p.labelEn : p.label).split(/[(（]/)[0].trim()}</span>
                    </div>
                    <p className="text-[10px] text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                      {en ? p.descriptionEn : p.description}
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
                      {v('Bấm vào đây để nạp thêm credit ngay →', 'Click here to top up credits now →')}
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
                {v('Dịch vụ tạo video', 'Video service')}
              </label>
              <div className="grid grid-cols-3 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
                <button
                  type="button"
                  onClick={() => setService('pika')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${service === 'pika' ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  {v('Pika H3 Flex (có âm thanh)', 'Pika H3 Flex (with audio)')}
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
                  {v('LTX 2.3 (ảnh → video)', 'LTX 2.3 (image → video)')}
                </button>
              </div>
            </div>

            )}

            {/* Chế độ Pika: Text, Khung đầu hoặc Tham chiếu */}
            {sendPikaMode && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                {v('Chế độ Pika', 'Pika mode')}
              </label>
              <div className="grid grid-cols-3 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
                {PIKA_MODE_OPTIONS.map((opt) => {
                  const active = effectivePikaMode === opt.value;
                  const disabled = isPikaModeDisabled(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => setPikaMode(opt.value)}
                      className={`py-2 px-1 rounded-lg text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${active ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC] disabled:hover:text-[#94A3B8]'}`}
                    >
                      {en ? opt.labelEn : opt.labelVi}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                {effectivePikaMode === 'text'
                    ? v('Chỉ dùng mô tả chữ, không có ảnh. Thêm ảnh sẽ tự chuyển sang Tham chiếu.', 'Text only, no images. Adding an image switches to Reference.')
                    : effectivePikaMode === 'first_frame'
                      ? v('Ảnh duy nhất này là khung đầu của video.', 'This single image is the first frame of the video.')
                      : v('Dùng 1-9 ảnh để giữ nhân vật, sản phẩm hoặc phong cách.', 'Use 1-9 images to keep the character, product or style.')}
              </p>
            </div>
            )}

            {/* Pipeline Mode Switcher */}
            {!isImage && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                {v('Chế độ tạo video (Pipeline Mode)', 'Video mode (pipeline)')}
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
                  <span>{v('Chain Nối Dài', 'Chain (long video)')}</span>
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
                  <span>{v('Kịch bản câu lệnh (Prompt)', 'Script prompt')}</span>
                </label>
                <span
                  className={`text-[11px] font-mono ${
                    prompt.length > 900 ? 'text-[#F87171]' : 'text-[#94A3B8]'
                  }`}
                >
                  {prompt.length} / 1000 {v('ký tự', 'characters')}
                </span>
              </div>

              <textarea
                id="prompt"
                rows={4}
                maxLength={1000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={v('Mô tả bối cảnh, ánh sáng, chuyển động máy quay và chủ thể bằng tiếng Việt tự nhiên...', 'Describe the setting, lighting, camera movement and subject in plain language...')}
                required
                className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors leading-relaxed"
              />
            </div>

            {/* Chế độ FLUX: Text hoặc Tham chiếu (VPS v29) */}
            {sendImageMode && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block">
                {v('Chế độ FLUX', 'FLUX mode')}
              </label>
              <div className="grid grid-cols-2 gap-2 bg-[#0B1220] p-1.5 rounded-xl border border-[#26324D]">
                {FLUX_MODE_OPTIONS.map((opt) => {
                  const active = imageMode === opt.value;
                  const disabled = isFluxModeDisabled(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => setImageMode(opt.value)}
                      className={`py-2 px-1 rounded-lg text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${active ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC] disabled:hover:text-[#94A3B8]'}`}
                    >
                      {en ? opt.labelEn : opt.labelVi}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                {imageMode === 'text'
                  ? v('FLUX vẽ ảnh chỉ từ mô tả. Thêm ảnh sẽ tự chuyển sang Tham chiếu.', 'FLUX draws from the description only. Adding an image switches to Reference.')
                  : v('FLUX bám theo 1-3 ảnh để giữ nhân vật, trang phục hoặc phong cách.', 'FLUX follows 1-3 images to keep the character, outfit or style.')}
              </p>
            </div>
            )}

            {/* Reference Images Upload (Required if Image-to-Video) */}
            {(!isImage || imageService === 'flux') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  <span>{v('Ảnh gốc và ảnh tham chiếu', 'Base and reference images')} {v('(Tùy chọn)', '(optional)')}</span>
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  {referenceImages.length} / {maxRefs} {v('ảnh', 'images')}
                </span>
              </div>

              <div className="rounded-xl border border-[#26324D] bg-[#0B1220]/60 p-3 text-[12px] leading-relaxed text-[#CBD5E1] space-y-1.5">
                <p>
                  <strong className="text-[#F8FAFC]">{v('Ảnh 1 là ảnh gốc.', 'Image 1 is the base image.')}</strong>{' '}
                  {v(
                    'AI dựng hoặc chỉnh sửa từ ảnh này. Nếu chỉ tải 1 ảnh thì ảnh đó làm ảnh gốc, không có ảnh tham chiếu.',
                    'The AI builds or edits from this image. With only one image, it becomes the base image and there are no references.'
                  )}
                </p>
                <p>
                  {v(
                    'Từ ảnh thứ 2 trở đi là ảnh tham chiếu, dùng để giữ nhân vật, trang phục hoặc phong cách.',
                    'From the second image on, images are references that keep the character, outfit or style.'
                  )}
                </p>
                <p>
                  {v(
                    'Muốn đổi ảnh gốc, bấm "Làm ảnh gốc" ở ảnh bạn chọn.',
                    'To change the base image, press "Make base" on the image you want.'
                  )}
                </p>
                <p className="text-[#94A3B8]">
                  {isImage
                    ? v(
                        'Klein chỉnh sửa ảnh gốc theo mô tả, còn ảnh tham chiếu giữ nhân vật và phong cách.',
                        'Klein edits the base image as described, and the references keep the character and style.'
                      )
                    : pipeline === 'image_to_video'
                      ? v(
                          'Ảnh gốc được dùng làm khung hình đầu của video.',
                          'The base image is used as the first frame of the video.'
                        )
                      : v(
                          'Klein tạo khung hình đầu từ ảnh gốc và ảnh tham chiếu, rồi Pika làm chuyển động cho khung đó.',
                          'Klein builds the first frame from the base and reference images, then Pika animates that frame.'
                        )}
                </p>
              </div>

              <details className="text-[12px] text-[#94A3B8]">
                <summary className="cursor-pointer text-[#FF9F1C] font-semibold select-none">
                  {v('Hướng dẫn chi tiết', 'Detailed guide')}
                </summary>
                <div className="mt-2 space-y-2 leading-relaxed">
                  <p className="font-semibold text-[#F8FAFC]">{v('Các bước', 'Steps')}</p>
                  <p>
                    {v(
                      '1. Tải ảnh gốc (ảnh 1). 2. Nếu cần giữ thêm người, trang phục hoặc phong cách, tải ảnh tham chiếu (ảnh 2, 3). 3. Viết prompt mô tả cảnh, nhắc đến từng người theo vị trí.',
                      '1. Upload the base image (image 1). 2. If you need to keep another person, outfit or style, add reference images (images 2 and 3). 3. Write a prompt describing the scene, naming each person by position.'
                    )}
                  </p>
                  <p className="font-semibold text-[#F8FAFC]">{v('Ví dụ ghép 2 người', 'Example: two people together')}</p>
                  <p>
                    {v(
                      'Ảnh 1 là người A, ảnh 2 là người B. Prompt: "Người bên trái là người trong ảnh gốc, người bên phải là người trong ảnh tham chiếu, cùng đứng trong công viên dưới nắng nhẹ, nhìn thẳng vào camera."',
                      'Image 1 is person A, image 2 is person B. Prompt: "The person on the left is the person from the base image, the person on the right is the person from the reference image, standing together in a park in soft sunlight, looking at the camera."'
                    )}
                  </p>
                  <p className="font-semibold text-[#F8FAFC]">{v('Ảnh nên dùng', 'Good photos')}</p>
                  <p>
                    {v(
                      'Rõ mặt, nhìn thẳng, ánh sáng đều, nền đơn giản, mỗi ảnh chỉ có một người. JPG, PNG hoặc WebP, tối đa 10MB mỗi ảnh.',
                      'Clear face, facing the camera, even lighting, plain background, one person per photo. JPG, PNG or WebP, up to 10MB each.'
                    )}
                  </p>
                  <p className="font-semibold text-[#F8FAFC]">{v('Nên tránh', 'Avoid')}</p>
                  <p>
                    {v(
                      'Ảnh nhóm nhiều người, mặt bị che hoặc đeo kính đen, ảnh mờ. Các ảnh nên có ánh sáng và góc chụp gần nhau.',
                      'Group photos, faces covered or wearing dark glasses, blurry photos. Try to keep lighting and camera angle similar across images.'
                    )}
                  </p>
                </div>
              </details>

              <div className="grid grid-cols-3 gap-3">
                {referenceImages.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-xl overflow-hidden border border-[#26324D] group bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={idx === 0 ? v('Ảnh gốc', 'Base image') : v(`Ảnh tham chiếu ${idx}`, `Reference image ${idx}`)}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        idx === 0 ? 'bg-[#FF9F1C] text-[#0B1220]' : 'bg-black/70 text-white'
                      }`}
                    >
                      {idx === 0 ? v('Ảnh gốc', 'Base') : v(`Tham chiếu ${idx}`, `Ref ${idx}`)}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => promoteToBase(idx)}
                        className="absolute bottom-1.5 left-1.5 bg-black/70 hover:bg-[#FF9F1C] hover:text-[#0B1220] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded transition-colors"
                      >
                        {v('Làm ảnh gốc', 'Make base')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-[#F87171] text-white p-1 rounded-full transition-colors"
                      title={v('Xóa ảnh này', 'Remove this image')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {referenceImages.length < maxRefs && (
                  <label className="aspect-square border-2 border-dashed border-[#26324D] hover:border-[#FF9F1C] rounded-xl flex flex-col items-center justify-center p-3 cursor-pointer transition-colors bg-[#0B1220]/50 hover:bg-[#1A2540]/30 text-center">
                    <Upload className="w-5 h-5 text-[#94A3B8] mb-1" />
                    <span className="text-[11px] text-[#94A3B8]">{v('Thêm ảnh (tối đa 10MB)', 'Add image (max 10MB)')}</span>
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
                  {v('Tỉ lệ khung hình', 'Aspect ratio')}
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
                  {v('Thời lượng (tối đa 30 giây)', 'Duration (max 30 seconds)')}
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
                  {v('Độ phân giải', 'Resolution')}
                </label>
                {fixedRes ? (
                  <div className="py-1.5 px-3 text-xs font-bold rounded-xl border border-[#26324D] bg-[#0B1220] text-[#94A3B8]">
                    {service === 'pika'
                      ? v('768p (cố định với Pika H3 Flex)', '768p (fixed for Pika H3 Flex)')
                      : v('Khoảng 1 megapixel (cố định với LTX 2.3)', 'About 1 megapixel (fixed for LTX 2.3)')}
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
                {v('Lời đọc VieNeu (tùy chọn)', 'VieNeu voiceover (optional)')}
              </label>
              <textarea
                id="voiceText"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder={v('Để trống nếu không cần giọng đọc. Video sẽ ghép lời này thay cho âm thanh gốc.', 'Leave empty if you do not need a voiceover. The video will use this text instead of the original audio.')}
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
                      {g === '' ? v('Tự chọn giọng', 'Auto voice') : g === 'nu' ? v('Giọng nữ', 'Female voice') : v('Giọng nam', 'Male voice')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            )}

            {/* Submit Action Bar */}
            <div className="pt-4 border-t border-[#1A2540] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#94A3B8]">
                <span>{v('Chi phí: ', 'Cost: ')}</span>
                <span className="font-extrabold text-[#FF9F1C] text-sm font-mono">
                  {creditCost} credits
                </span>
                <span className="ml-1 text-[11px]">
                  ({videoChunksOf(duration) === 1
                    ? v('1 đoạn', '1 segment')
                    : v(`${videoChunksOf(duration)} đoạn nối`, `${videoChunksOf(duration)} chained segments`)}, {fixedRes ? (service === 'pika' ? '768p' : '~1MP') : resolution})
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
                    <span>{v('Đang đưa vào hàng đợi...', 'Adding to queue...')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{v(`Tạo video (${creditCost} credit)`, `Create video (${creditCost} credits)`)}</span>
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
              <span>{v('Hàng đợi Video GPU', 'GPU video queue')}</span>
            </h2>
            <span className="text-[11px] text-[#94A3B8]">
              {v('Cập nhật mỗi 5 giây', 'Updates every 5 seconds')}
            </span>
          </div>

          <div className="space-y-3">
            {jobs.length === 0 ? (
              <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-8 text-center text-xs text-[#94A3B8]">
                {v('Chưa có tác vụ nào trong hàng đợi.', 'No jobs in the queue yet.')}
              </div>
            ) : (
              jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="bg-[#121B2E] border border-[#26324D] rounded-xl p-4 space-y-2.5 transition-colors hover:border-[#3a4b73]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-[#94A3B8]">
                      {new Date(job.created_at).toLocaleTimeString(loc)}
                    </span>
                    {job.status === 'done' && (
                      <span className="inline-flex items-center gap-1 bg-[#34D399]/15 text-[#34D399] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{v('Hoàn tất', 'Completed')}</span>
                      </span>
                    )}
                    {job.status === 'running' && (
                      <span className="inline-flex items-center gap-1 bg-[#FF9F1C]/15 text-[#FF9F1C] px-2 py-0.5 rounded-full text-[11px] font-bold animate-pulse">
                        <Clock className="w-3 h-3" />
                        <span>{v('Worker đang tạo...', 'Worker generating...')}</span>
                      </span>
                    )}
                    {job.status === 'queued' && (
                      <span className="inline-flex items-center gap-1 bg-[#94A3B8]/15 text-[#94A3B8] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <Clock className="w-3 h-3" />
                        <span>{v('Đang chờ Worker GPU', 'Waiting for a GPU worker')}</span>
                      </span>
                    )}
                    {job.status === 'refunded' && (
                      <span className="inline-flex items-center gap-1 bg-[#FBBF24]/15 text-[#FBBF24] px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <RotateCcw className="w-3 h-3" />
                        <span>{v('Đã hoàn credit', 'Credits refunded')}</span>
                      </span>
                    )}
                  </div>

                  {previewUrlOf(job) && (
                    <figure className="space-y-1">
                      <img
                        src={previewUrlOf(job)!}
                        alt={v('Khung đầu tạo từ ảnh tham chiếu', 'Keyframe created from the reference images')}
                        loading="lazy"
                        className="w-full max-h-56 object-contain rounded-lg bg-[#0B1120] border border-[#1A2540]"
                      />
                      <figcaption className="text-[11px] text-[#94A3B8]">
                        {job.status === 'done'
                          ? v('Khung đầu đã dùng để tạo video', 'Keyframe used to create the video')
                          : v('Ảnh xem trước: video đang được tạo từ khung này', 'Preview: the video is being generated from this frame')}
                      </figcaption>
                    </figure>
                  )}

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
                          <span>{v('Hủy', 'Cancel')}</span>
                        </button>
                      )}

                      <Link
                        href={`/jobs/${job.id}`}
                        className="text-[#FF9F1C] hover:underline font-semibold flex items-center gap-1"
                      >
                        <span>{v('Chi tiết', 'Details')}</span>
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

/** Chạy một promise nhưng tự báo lỗi sau `ms` mili giây, để nút gửi không bị kẹt vô thời hạn. */
function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

type PikaModeValue = 'text' | 'first_frame' | 'reference';
type FluxModeValue = 'text' | 'reference';

const PIKA_MODE_OPTIONS: { value: PikaModeValue; labelVi: string; labelEn: string }[] = [
  { value: 'text', labelVi: 'Text (chỉ chữ)', labelEn: 'Text only' },
  { value: 'first_frame', labelVi: 'Khung đầu (1 ảnh)', labelEn: 'First frame (1 image)' },
  { value: 'reference', labelVi: 'Tham chiếu (1-9 ảnh)', labelEn: 'Reference (1-9 images)' },
];

const FLUX_MODE_OPTIONS: { value: FluxModeValue; labelVi: string; labelEn: string }[] = [
  { value: 'text', labelVi: 'Text (chỉ chữ)', labelEn: 'Text only' },
  { value: 'reference', labelVi: 'Tham chiếu (1-3 ảnh)', labelEn: 'Reference (1-3 images)' },
];

export default function CreateVideoPage() {
  const en = useLocale() === 'en';
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{en ? 'Preparing the video creator...' : 'Đang chuẩn bị trình tạo video...'}</div>}>
          <AuthGate
            next="/create"
            title={en ? 'Sign in to create videos' : 'Đăng nhập để tạo video'}
            description={
              en
                ? 'Videos are created and credits are deducted from your account. Sign in or create an account to start.'
                : 'Video được tạo và trừ credit trên tài khoản của bạn. Đăng nhập hoặc tạo tài khoản để bắt đầu.'
            }
          >
            <CreateVideoContent />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
