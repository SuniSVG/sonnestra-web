'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import { minimalAdsCreditCost } from '@/config/pricing';
import {
  MINIMAL_ASPECTS,
  MINIMAL_MAX_LINES,
  MINIMAL_MAX_LINE_CHARS,
  MINIMAL_TEMPLATES,
  MOTION_GROUPS,
  MOTION_NAME,
  parseMinimalResult,
  type MinimalMotion,
  type MinimalAspect,
  type MinimalTemplate,
} from '@/lib/minimal-ads/contract';
import { parseDataCsv, DATA_MAX_BYTES, type Dataset } from '@/lib/minimal-ads/csv';
import { loadVoiceCatalog, listVoices, resolveVoiceId, GENDER_LABEL, GENDER_LABEL_EN, STYLE_LABEL, STYLE_LABEL_EN, type VoiceInfo } from '@/lib/vieneu/voices';
import type { VideoJob } from '@/lib/types';
import { Clapperboard, Upload, X, Plus, Loader2, CheckCircle2, AlertCircle, Download, FileSpreadsheet, ImagePlus } from 'lucide-react';
import Timeline from './Timeline';
import ShotLibrary from './ShotLibrary';
import ShotCard from './ShotCard';
import ShotSampleLibrary, { SAMPLE_COUNT } from './ShotSampleLibrary';
import { voiceLabelOf } from '@/lib/minimal-ads/library';
import { pick } from '@/lib/i18n/pick';

const MIN_PROMPT = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPT_IMAGE = ['image/png', 'image/jpeg', 'image/webp'];
const MIN_SCENES = 3;
const TERMINAL = ['done', 'failed', 'cancelled', 'refunded'];

interface PickedImage { file: File; url: string }
interface PickedData { name: string; text: string; dataset: Dataset | null; error: string | null }

const field =
  'w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none focus:border-[#FF9F1C]';
const label = 'text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block mb-1.5';

/** Tải ảnh (sản phẩm hoặc logo) lên Storage bằng signed URL do server cấp. Trả về đường dẫn trong bucket. */
async function uploadAssets(files: File[], errorText: string): Promise<string[]> {
  if (files.length === 0) return [];
  let prep: Response;
  try {
    prep = await fetch('/api/uploads/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: files.map((f) => ({ mime: f.type, size: f.size })) }),
    });
  } catch {
    throw new Error(errorText);
  }
  const prepData = await prep.json().catch(() => ({}));
  if (!prep.ok) throw new Error(prepData.error?.message || errorText);

  const supabase = createSupabaseStorageClient();
  const paths: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const { path, token } = prepData.uploads[i];
    const { error } = await supabase.storage
      .from('reference-images')
      .uploadToSignedUrl(path, token, files[i], { contentType: files[i].type });
    if (error) throw new Error(`${files[i].name}: ${error.message}`);
    paths.push(path);
  }
  return paths;
}

function Toggle({ checked, onChange, children, disabled, hint }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; disabled?: boolean; hint?: string }) {
  return (
    <label className={`flex items-start gap-3 text-sm ${disabled ? 'opacity-50' : 'cursor-pointer'} text-[#F8FAFC]`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#FF9F1C]" />
      <span>
        {children}
        {hint && <span className="block text-xs text-[#64748B] mt-0.5">{hint}</span>}
      </span>
    </label>
  );
}

export default function MinimalAdsStudio() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  // Ảnh sản phẩm và các câu
  const [images, setImages] = useState<PickedImage[]>([]);
  const [scenes, setScenes] = useState<string[]>(Array(MIN_SCENES).fill(''));
  const [aspect, setAspect] = useState<MinimalAspect>('9:16');
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [voiceId, setVoiceId] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [template, setTemplate] = useState<MinimalTemplate>('minimal');
  const [motion, setMotion] = useState<MinimalMotion>('auto');
  const [libOpen, setLibOpen] = useState(false);
  const [subtitles, setSubtitles] = useState(true);
  // Tài sản: logo và bảng dữ liệu cho biểu đồ
  const [logo, setLogo] = useState<PickedImage | null>(null);
  const [dataFile, setDataFile] = useState<PickedData | null>(null);
  const [aiCharts, setAiCharts] = useState(true);
  // Xuất
  const [exportFull, setExportFull] = useState(false);

  const [balance, setBalance] = useState<number | null>(null);
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [job, setJob] = useState<VideoJob | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Số video đứng trước trong hàng chờ, chỉ có khi job đang queued. */
  const [queueAhead, setQueueAhead] = useState<number | null>(null);
  const imagesRef = useRef<PickedImage[]>([]);
  const logoRef = useRef<PickedImage | null>(null);

  // Hai mẫu Tách đôi và Điện thoại không dùng phụ đề mặc định, chữ hiển thị trong mẫu.
  const largeText = template !== 'minimal';
  const cost = minimalAdsCreditCost();
  const lines = scenes.map((s) => s.trim()).filter(Boolean);
  const prompt = lines.join(' | ');
  const hasData = !!dataFile?.dataset;
  const jobShots = job ? parseMinimalResult(job.result_text)?.shots ?? [] : [];
  const jobTimeline = job ? parseMinimalResult(job.result_text)?.timeline ?? [] : [];

  useEffect(() => { imagesRef.current = images; }, [images]);
  useEffect(() => { logoRef.current = logo; }, [logo]);
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.url));
      if (logoRef.current) URL.revokeObjectURL(logoRef.current.url);
    };
  }, []);

  const loadJobs = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.balance === 'number') setBalance(data.balance);
      if (Array.isArray(data.jobs)) setJobs((data.jobs as VideoJob[]).filter((j) => j.kind === 'minimal_ads').slice(0, 60));
    } catch {
      /* lịch sử chỉ là phần phụ */
    }
  };
  useEffect(() => { loadJobs(); }, []);
  useEffect(() => {
    let alive = true;
    loadVoiceCatalog()
      .then((catalog) => {
        if (!alive) return;
        setVoices(listVoices(catalog));
        setVoiceId((cur) => cur || resolveVoiceId(catalog.default_voice, catalog));
      })
      .catch((e: unknown) => {
        if (alive) setVoiceError(e instanceof Error ? e.message : 'Không tải được giọng');
      });
    return () => { alive = false; };
  }, []);

  const pickImages = (fileList: FileList | null) => {
    if (!fileList) return;
    const next: PickedImage[] = [];
    for (const file of Array.from(fileList)) {
      if (images.length + next.length >= 6) break;
      if (!ACCEPT_IMAGE.includes(file.type)) {
        setErrorMsg(v('Chỉ nhận ảnh PNG, JPG hoặc WebP.', 'Only PNG, JPG or WebP images are accepted.'));
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg(v(`Ảnh "${file.name}" vượt quá 10MB.`, `"${file.name}" is larger than 10MB.`));
        continue;
      }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    if (next.length) setImages((prev) => [...prev, ...next]);
  };

  const removeImage = (i: number) => {
    setImages((prev) => {
      const target = prev[i];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, idx) => idx !== i);
    });
  };

  const pickLogo = (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (!ACCEPT_IMAGE.includes(file.type) || file.size > MAX_FILE_BYTES) {
      setErrorMsg(v('Logo phải là PNG, JPG hoặc WebP, tối đa 10MB.', 'The logo must be a PNG, JPG or WebP up to 10MB.'));
      return;
    }
    if (logo) URL.revokeObjectURL(logo.url);
    setLogo({ file, url: URL.createObjectURL(file) });
  };

  const pickData = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (file.size > DATA_MAX_BYTES) {
      setDataFile({ name: file.name, text: '', dataset: null, error: v('Bảng vượt quá 20KB.', 'The table is larger than 20KB.') });
      return;
    }
    const text = await file.text();
    const parsed = parseDataCsv(text);
    setDataFile(parsed.ok
      ? { name: file.name, text, dataset: parsed.dataset, error: null }
      : { name: file.name, text: '', dataset: null, error: parsed.error });
  };

  const setScene = (i: number, text: string) => setScenes((prev) => prev.map((s, idx) => (idx === i ? text : s)));
  const addScene = () => setScenes((prev) => (prev.length < MINIMAL_MAX_LINES ? [...prev, ''] : prev));
  const removeScene = (i: number) => setScenes((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));

  const poll = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || v('Không tải được tác vụ', 'Could not load the job'));
        setJob(data.job);
        setQueueAhead(typeof data.queue?.ahead === 'number' ? data.queue.ahead : null);
        if (TERMINAL.includes(data.job.status) && pollRef.current) {
          clearInterval(pollRef.current);
          loadJobs();
        }
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current);
        setErrorMsg(err instanceof Error ? err.message : v('Lỗi kết nối', 'Connection error'));
      }
    }, 3000);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setJob(null);

    if (images.length < 1) return setErrorMsg(v('Tải lên ít nhất 1 ảnh sản phẩm.', 'Upload at least 1 product image.'));
    if (lines.length < 1) return setErrorMsg(v('Nhập ít nhất 1 cảnh có nội dung.', 'Enter at least 1 scene with text.'));
    if (!voiceId) return setErrorMsg(v('Danh sách giọng chưa tải xong, thử lại sau.', 'The voice list has not loaded yet, please try again.'));
    if (prompt.length < MIN_PROMPT) return setErrorMsg(v('Nội dung quá ngắn, hãy viết thêm.', 'The copy is too short, please add more.'));
    if (dataFile?.error) return setErrorMsg(v(`Bảng dữ liệu: ${dataFile.error}`, `Data table: ${dataFile.error}`));
    if (balance !== null && balance < cost) {
      return setErrorMsg(v(`Số dư không đủ (${balance} / ${cost} credit cần).`, `Not enough credits (${balance} / ${cost} credits needed).`));
    }

    setSubmitting(true);
    try {
      const errText = v('Không tải được tài sản lên.', 'Could not upload the assets.');
      const productPaths = await uploadAssets(images.map((i) => i.file), errText);
      const logoPath = logo ? (await uploadAssets([logo.file], errText))[0] : undefined;

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'minimal_ads',
          prompt,
          minimalAds: {
            lines,
            images: productPaths,
            aspectRatio: aspect,
            voice: voiceId,
            template,
            motion,
            // Mẫu Tách đôi và Điện thoại không dùng phụ đề thường
            subtitles: largeText ? false : subtitles,
            ...(logoPath ? { logo: logoPath } : {}),
            ...(hasData && dataFile?.text ? { data: dataFile.text, charts: aiCharts ? 'auto' : 'off' } : {}),
            exportFull,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || v('Không tạo được video.', 'Could not create the video.'));
        return;
      }
      setJob({ id: data.job.id, status: 'queued' } as VideoJob);
      setQueueAhead(null);
      images.forEach((img) => URL.revokeObjectURL(img.url));
      setImages([]);
      poll(data.job.id);
      loadJobs();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : v('Lỗi kết nối máy chủ.', 'Connection error with the server.'));
    } finally {
      setSubmitting(false);
    }
  };

  const statusText: Record<string, string> = {
    queued: v('Đang chờ', 'Queued'),
    running: v('Đang dựng', 'Rendering'),
    done: v('Hoàn thành', 'Completed'),
    failed: v('Lỗi, đã hoàn credit', 'Failed, credit refunded'),
    cancelled: v('Đã hủy', 'Cancelled'),
    refunded: v('Lỗi, đã hoàn credit', 'Failed, credit refunded'),
  };
  const templateInfo: Record<MinimalTemplate, { name: string; desc: string }> = {
    minimal: { name: v('Tối giản', 'Minimal'), desc: v('Ảnh zoom chậm, phụ đề chạy dưới hình.', 'Slow-zoom photo, subtitles along the bottom.') },
    split: { name: v('Tách đôi', 'Split'), desc: v('Nền ảnh mờ, khung ảnh bo gọn, chữ lớn. Cụm *trong dấu sao* tô xanh.', 'Blurred backdrop, framed photo, large headline. Phrases *in stars* turn green.') },
    phone: { name: v('Điện thoại', 'Phone'), desc: v('Ảnh trong khung điện thoại, chú thích dưới hình. Cụm *trong dấu sao* tô vàng.', 'Photo inside a phone frame, caption below. Phrases *in stars* turn yellow.') },
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <span className="text-[11px] uppercase tracking-widest font-bold bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full border border-[#FF9F1C]/30 inline-flex items-center gap-1">
          <Clapperboard className="w-3 h-3" /> Minimal Ads
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-2">{v('Quảng cáo ngắn cho sản phẩm', 'Short product ads')}</h1>
        <p className="text-sm text-[#94A3B8]">
          {v(
            `Mỗi câu thành một shot. Mỗi shot là một file riêng để bạn xem và tải. Mỗi video tốn ${cost} credit.`,
            `Each line becomes one shot, exported as its own file. Each video costs ${cost} credits.`,
          )}
        </p>
      </header>

      <form onSubmit={submit} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Tài sản: ảnh sản phẩm */}
        <div className="space-y-2">
          <span className={label}>{v('Ảnh sản phẩm', 'Product images')} ({images.length}/6)</span>
          <div className="flex flex-wrap gap-3">
            {images.map((img, i) => (
              <div key={img.url} className="relative w-24 h-32 rounded-xl overflow-hidden border border-[#26324D]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button type="button" onClick={() => removeImage(i)} aria-label={v('Xóa ảnh', 'Remove image')} className="absolute top-1 right-1 bg-[#0B1220]/80 rounded-full p-1 text-[#F8FAFC] hover:text-[#FF9F1C]">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {images.length < 6 && (
              <label className="w-24 h-32 rounded-xl border border-dashed border-[#26324D] flex flex-col items-center justify-center gap-1 text-[#94A3B8] hover:border-[#FF9F1C] hover:text-[#F8FAFC] cursor-pointer">
                <Upload className="w-5 h-5" />
                <span className="text-[11px] font-semibold">{v('Thêm ảnh', 'Add image')}</span>
                <input type="file" accept={ACCEPT_IMAGE.join(',')} multiple className="sr-only" onChange={(e) => { pickImages(e.target.files); e.target.value = ''; }} />
              </label>
            )}
          </div>
          <p className="text-xs text-[#64748B]">{v('PNG, JPG hoặc WebP, tối đa 10MB mỗi ảnh. Thiếu ảnh thì các cảnh lặp lại theo thứ tự.', 'PNG, JPG or WebP, up to 10MB each. If there are fewer images than scenes, they repeat in order.')}</p>
        </div>

        {/* Tài sản: logo và bảng dữ liệu */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className={label}>{v('Logo (tuỳ chọn)', 'Logo (optional)')}</span>
            <div className="flex items-center gap-3">
              {logo ? (
                <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-[#26324D] bg-[#0B1220] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.url} alt="" className="max-w-full max-h-full object-contain" />
                  <button type="button" onClick={() => { URL.revokeObjectURL(logo.url); setLogo(null); }} aria-label={v('Xóa logo', 'Remove logo')} className="absolute top-1 right-1 bg-[#0B1220]/80 rounded-full p-1 text-[#F8FAFC] hover:text-[#FF9F1C]">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <label className="w-24 h-16 rounded-xl border border-dashed border-[#26324D] flex items-center justify-center text-[#94A3B8] hover:border-[#FF9F1C] cursor-pointer">
                  <ImagePlus className="w-5 h-5" />
                  <input type="file" accept={ACCEPT_IMAGE.join(',')} className="sr-only" onChange={(e) => { pickLogo(e.target.files); e.target.value = ''; }} />
                </label>
              )}
              <p className="text-xs text-[#64748B]">{v('Hiện góc trên phải mọi shot.', 'Shown in the top-right corner of every shot.')}</p>
            </div>
          </div>
          <div className="space-y-2">
            <span className={label}>{v('Bảng dữ liệu cho biểu đồ (tuỳ chọn)', 'Data table for charts (optional)')}</span>
            <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#26324D] px-4 py-3 text-sm text-[#94A3B8] hover:border-[#FF9F1C] cursor-pointer">
              <FileSpreadsheet className="w-4 h-4" />
              {dataFile ? dataFile.name : v('Chọn file CSV', 'Choose a CSV file')}
              <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={(e) => { pickData(e.target.files); e.target.value = ''; }} />
            </label>
            {dataFile?.error && <p className="text-xs text-[#FCA5A5]">{dataFile.error}</p>}
            {dataFile?.dataset && (
              <div className="overflow-x-auto rounded-lg border border-[#26324D]">
                <table className="w-full text-xs text-[#CBD5E1]">
                  <thead className="bg-[#0B1220] text-[#94A3B8]">
                    <tr><th className="text-left px-2 py-1">{v('Nhãn', 'Label')}</th>{dataFile.dataset.columns.map((c) => <th key={c} className="text-right px-2 py-1">{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {dataFile.dataset.rows.slice(0, 5).map((r) => (
                      <tr key={r.label} className="border-t border-[#1E293B]"><td className="px-2 py-1">{r.label}</td>{dataFile.dataset!.columns.map((c) => <td key={c} className="px-2 py-1 text-right">{r.values[c]}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
                {dataFile.dataset.rows.length > 5 && <p className="text-[11px] text-[#64748B] px-2 py-1">{v(`… và ${dataFile.dataset.rows.length - 5} dòng nữa`, `… and ${dataFile.dataset.rows.length - 5} more rows`)}</p>}
              </div>
            )}
          </div>
        </div>

        {/* Các cảnh */}
        <div className="space-y-3">
          <span className={label}>{v('Nội dung từng shot', 'Copy for each shot')}</span>
          {scenes.map((text, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-3 w-6 shrink-0 text-xs font-bold text-[#64748B]">{i + 1}</span>
              <div className="flex-1 space-y-1">
                <input value={text} maxLength={MINIMAL_MAX_LINE_CHARS} onChange={(e) => setScene(i, e.target.value)} placeholder={v('Ví dụ: Bàn *phím cũ* nằm ngăn kéo bao lâu rồi?', 'For example: How long has the *old keyboard* been in the drawer?')} className={field} />
                <div className="text-[11px] text-[#64748B] text-right">{text.length}/{MINIMAL_MAX_LINE_CHARS}</div>
              </div>
              <button type="button" onClick={() => removeScene(i)} disabled={scenes.length <= 1} aria-label={v('Xóa cảnh', 'Remove scene')} className="mt-2 p-2 text-[#64748B] hover:text-[#F8FAFC] disabled:opacity-30">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          {scenes.length < MINIMAL_MAX_LINES && (
            <button type="button" onClick={addScene} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#34D399] hover:text-[#6EE7B7]">
              <Plus className="w-4 h-4" /> {v('Thêm shot', 'Add shot')}
            </button>
          )}
        </div>

        {/* Mẫu dựng */}
        <div className="space-y-2">
          <span className={label}>{v('Mẫu', 'Template')}</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MINIMAL_TEMPLATES.map((key) => (
              <button key={key} type="button" onClick={() => setTemplate(key)} aria-pressed={template === key} className={`text-left rounded-xl border p-4 transition-colors ${template === key ? 'border-[#34D399] bg-[#34D399]/10' : 'border-[#26324D] hover:border-[#475569]'}`}>
                <span className="block text-sm font-bold text-[#F8FAFC]">{templateInfo[key].name}</span>
                <span className="block text-xs text-[#94A3B8] mt-1">{templateInfo[key].desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tuỳ chọn */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className={label}>{v('Tỉ lệ', 'Aspect ratio')}</span>
            <div className="grid grid-cols-3 gap-2">
              {MINIMAL_ASPECTS.map((a) => (
                <button key={a} type="button" onClick={() => setAspect(a)} aria-pressed={aspect === a} className={`rounded-xl border py-2 text-sm font-semibold ${aspect === a ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'}`}>{a}</button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="ma-voice" className={label}>{v('Giọng đọc', 'Voice')}{voices.length > 0 && ` (${voices.length})`}</label>
            <select id="ma-voice" value={voiceId} onChange={(e) => setVoiceId(e.target.value)} disabled={voices.length === 0} className={field}>
              {voices.length === 0 && <option value="">{voiceError ?? v('Đang tải giọng…', 'Loading voices…')}</option>}
              {(['female', 'male'] as const).map((g) => (
                <optgroup key={g} label={(pick(locale, { en: GENDER_LABEL_EN, vi: GENDER_LABEL }))[g]}>
                  {voices.filter((x) => x.gender === g).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.id} · {x.region} · {(pick(locale, { en: STYLE_LABEL_EN, vi: STYLE_LABEL }))[x.style] ?? x.style}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ma-motion" className={label}>{v('Chuyển động shot', 'Shot motion')}</label>
            <select id="ma-motion" value={motion} onChange={(e) => setMotion(e.target.value as MinimalMotion)} className={field}>
              {MOTION_GROUPS.map((g) => (
                <optgroup key={g.category} label={pick(locale, { en: g.categoryEn, vi: g.category })}>
                  {g.ids.map((m) => <option key={m} value={m}>{pick(locale, { en: MOTION_NAME[m].en, vi: MOTION_NAME[m].vi })}</option>)}
                </optgroup>
              ))}
            </select>
            <p className="text-[11px] text-[#64748B] mt-1">{pick(locale, { en: MOTION_NAME[motion].hint.en, vi: MOTION_NAME[motion].hint.vi })}</p>
            <button
              type="button"
              onClick={() => setLibOpen(true)}
              className="mt-2 text-xs font-semibold text-[#FF9F1C] hover:text-[#FFB347]"
            >
              {v(`Xem thư viện shot mẫu (${SAMPLE_COUNT})`, `Browse sample shots (${SAMPLE_COUNT})`)}
            </button>
          </div>
        </div>
        <div>
          <Toggle checked={subtitles && !largeText} disabled={largeText} onChange={setSubtitles}>
            {template === 'split' ? v('Mẫu Tách đôi dùng chữ lớn thay phụ đề', 'Split uses large text instead of subtitles') : template === 'phone' ? v('Mẫu Điện thoại luôn hiện chú thích dưới hình', 'Phone shows the caption below the photo') : v('Hiện phụ đề', 'Show subtitles')}
          </Toggle>
        </div>

        {/* Biểu đồ và xuất */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#1E293B] pt-5">
          <Toggle checked={aiCharts && hasData} disabled={!hasData} onChange={setAiCharts} hint={hasData ? v('AI tự chọn shot nào có biểu đồ, kiểu cột, tiêu đề và số liệu nổi bật từ bảng của bạn. AI không tự tạo số.', 'AI picks which shots get a chart, the chart type, title and highlight from your table. AI never invents numbers.') : v('Tải bảng CSV để bật biểu đồ.', 'Upload a CSV table to enable charts.')}>
            {v('Để AI quyết định biểu đồ', 'Let AI decide the charts')}
          </Toggle>
          <Toggle checked={exportFull} onChange={setExportFull} hint={v('Mặc định chỉ xuất từng shot. Bật để có thêm một video ghép dài.', 'By default only the shots are exported. Turn on to also get one long combined video.')}>
            {v('Xuất thêm video ghép', 'Also export a combined video')}
          </Toggle>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2 text-sm text-[#FCA5A5] bg-[#7F1D1D]/20 border border-[#7F1D1D]/40 rounded-xl p-3">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#1E293B] pt-5">
          <span className="text-xs text-[#64748B]">
            {balance !== null && <>{v('Số dư', 'Balance')}: <span className="text-[#F8FAFC] font-semibold">{balance}</span> credit · </>}
            {v('Tốn', 'Costs')} {cost} credit
          </span>
          <button type="submit" disabled={submitting || images.length < 1 || lines.length < 1} className="inline-flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 text-[#0B1220] font-bold px-6 py-3 rounded-xl">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
            {submitting ? v('Đang gửi…', 'Submitting…') : v('Dựng shot', 'Render shots')}
          </button>
        </div>
      </form>

      {/* Kết quả của lượt đang chạy */}
      {job && (
        <section className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#F8FAFC]">{v('Tiến trình', 'Progress')}</h2>
            <span className="text-sm text-[#94A3B8] inline-flex items-center gap-2">
              {job.status === 'done' ? <CheckCircle2 className="w-4 h-4 text-[#34D399]" /> : job.status === 'failed' || job.status === 'refunded' ? <AlertCircle className="w-4 h-4 text-[#FCA5A5]" /> : <Loader2 className="w-4 h-4 animate-spin" />}
              {statusText[job.status] ?? job.status}
              {job.status === 'queued' && queueAhead !== null && (
                <span className="text-[#64748B]">
                  · {queueAhead === 0
                    ? v('đến lượt ngay', 'up next')
                    : v(`còn ${queueAhead} video phía trước`, `${queueAhead} video${queueAhead > 1 ? 's' : ''} ahead`)}
                </span>
              )}
            </span>
          </div>

          {job.status === 'done' && jobShots.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#F8FAFC]">{v('Shot', 'Shots')}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[...jobShots].sort((a, b) => a.index - b.index).map((shot) => {
                  const entry = jobTimeline.find((t) => t.index === shot.index);
                  return (
                    <ShotCard
                      key={shot.index}
                      jobId={job.id}
                      index={shot.index}
                      duration={shot.duration}
                      line={entry?.line ?? ''}
                      aspectRatio={job.options?.minimalAds?.aspectRatio ?? job.options?.aspectRatio ?? '9:16'}
                      chart={entry?.kind === 'chart'}
                      meta={[voiceLabelOf(job.options?.minimalAds), (job.options?.minimalAds?.template ?? 'minimal') === 'split' ? v('Tách đôi', 'Split') : (job.options?.minimalAds?.template ?? 'minimal') === 'phone' ? v('Điện thoại', 'Phone') : v('Tối giản', 'Minimal')]}
                      locale={locale}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {job.status === 'done' && job.output_key && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#F8FAFC]">{v('Video ghép', 'Combined video')}</h3>
              <video src={`/api/videos/${job.id}`} controls playsInline className="w-full max-w-sm rounded-xl bg-black" />
              <a href={`/api/videos/${job.id}`} download={`sonnestra_minimal_ads_${job.id}.mp4`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#34D399] hover:text-[#6EE7B7]">
                <Download className="w-4 h-4" /> {v('Tải video ghép (MP4)', 'Download combined video (MP4)')}
              </a>
            </div>
          )}

          {job.status === 'done' && jobTimeline.length > 0 && (
            <div className="pt-2">
              <h3 className="text-sm font-bold text-[#F8FAFC] mb-3">Timeline</h3>
              <Timeline timeline={jobTimeline} locale={locale} />
            </div>
          )}
          {job.error && <p className="text-xs text-[#FCA5A5] break-words">{job.error}</p>}
        </section>
      )}

      <ShotSampleLibrary
        open={libOpen}
        selected={motion}
        locale={locale}
        onClose={() => setLibOpen(false)}
        onPick={(m) => {
          setMotion(m);
          setLibOpen(false);
        }}
      />

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#94A3B8]">{v('Thư viện shot', 'Shot library')}</h2>
        <ShotLibrary jobs={jobs} />
      </section>
    </div>
  );
}
