'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  removeGeminiWatermarkFromFile,
  removeGeminiWatermarkFromVideo,
  supportsVideoRemoval,
  type RemoveStatus,
} from '@/lib/gemini-watermark/remove';
import { Download, Eraser, Lock, Trash2, Upload, X } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

const MAX_FILES = 20;
const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES, '.mov', '.mp4', '.webm'].join(',');

type MediaKind = 'image' | 'video';
type ItemStatus = 'pending' | 'processing' | 'done' | 'error';

interface Item {
  id: string;
  name: string;
  kind: MediaKind;
  file: File;
  originalUrl: string;
  status: ItemStatus;
  /** Pha hiện tại của video: detect hoặc export, và tiến độ 0-1. */
  phase?: 'detect' | 'export';
  progress?: number;
  removeStatus?: RemoveStatus;
  resultUrl?: string;
  resultName?: string;
  resultBytes?: number;
  error?: string;
}

function classify(file: File): MediaKind | null {
  if (IMAGE_TYPES.includes(file.type)) return 'image';
  if (VIDEO_TYPES.includes(file.type) || /\.(mp4|webm|mov)$/i.test(file.name)) return 'video';
  return null;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

function outputName(name: string, kind: MediaKind): string {
  const base = name.replace(/\.[^.]+$/, '') || (kind === 'video' ? 'video' : 'image');
  return kind === 'video' ? `${base}-no-watermark.mp4` : `${base}-no-watermark.png`;
}

export default function GeminiWatermarkRemover() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hàng đợi tuần tự: một lúc chỉ xử lý một file, tránh treo máy
  const queueRef = useRef<Item[]>([]);
  const runningRef = useRef(false);
  // Ảnh bị xóa khi đang xử lý: kết quả đến sau phải được thu hồi, không gắn lại
  const removedIdsRef = useRef<Set<string>>(new Set());
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  // Thu hồi mọi object URL khi rời trang, và hủy việc đang chạy
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  useEffect(() => {
    return () => {
      controllersRef.current.forEach((c) => c.abort());
      itemsRef.current.forEach((it) => {
        URL.revokeObjectURL(it.originalUrl);
        if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
      });
    };
  }, []);

  const updateItem = (id: string, patch: Partial<Item>) => {
    if (removedIdsRef.current.has(id)) {
      if (patch.resultUrl) URL.revokeObjectURL(patch.resultUrl);
      return;
    }
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const errorText = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (/WebCodecs/i.test(msg) || /不支持/.test(msg)) {
      return v('Trình duyệt này chưa hỗ trợ xuất video H.264. Hãy dùng Chrome hoặc Edge mới.', 'This browser cannot export H.264 video. Use a recent Chrome or Edge.');
    }
    return v('Không đọc hoặc xử lý được file này.', 'This file could not be read or processed.');
  };

  const processVideo = async (target: Item) => {
    if (!supportsVideoRemoval()) {
      updateItem(target.id, {
        status: 'error',
        error: v('Trình duyệt này chưa hỗ trợ xử lý video. Hãy dùng Chrome hoặc Edge mới.', 'This browser cannot process video. Use a recent Chrome or Edge.'),
      });
      return;
    }
    const controller = new AbortController();
    controllersRef.current.set(target.id, controller);
    let lastPct = -1;
    try {
      const result = await removeGeminiWatermarkFromVideo(target.file, {
        signal: controller.signal,
        onProgress: (p) => {
          // Chỉ cập nhật khi tiến độ đổi đáng kể, tránh render theo từng frame
          const pct = Math.floor(p.progress * 100);
          if (pct === lastPct && p.phase === 'export') return;
          lastPct = pct;
          updateItem(target.id, { phase: p.phase, progress: p.progress });
        },
      });
      if (result.status === 'not-detected') {
        updateItem(target.id, { status: 'done', removeStatus: 'not-detected', progress: undefined });
      } else {
        const url = URL.createObjectURL(result.blob);
        updateItem(target.id, {
          status: 'done',
          removeStatus: 'removed',
          resultUrl: url,
          resultName: outputName(target.name, 'video'),
          resultBytes: result.blob.size,
          progress: undefined,
        });
      }
    } catch (err) {
      if (controller.signal.aborted) {
        updateItem(target.id, { status: 'error', error: v('Đã hủy.', 'Cancelled.'), progress: undefined });
      } else {
        updateItem(target.id, { status: 'error', error: errorText(err), progress: undefined });
      }
    } finally {
      controllersRef.current.delete(target.id);
    }
  };

  const processImage = async (target: Item) => {
    try {
      const result = await removeGeminiWatermarkFromFile(target.file);
      if (result.status === 'not-detected') {
        updateItem(target.id, { status: 'done', removeStatus: 'not-detected' });
      } else {
        const url = URL.createObjectURL(result.blob);
        updateItem(target.id, {
          status: 'done',
          removeStatus: 'removed',
          resultUrl: url,
          resultName: outputName(target.name, 'image'),
          resultBytes: result.blob.size,
        });
      }
    } catch (err) {
      updateItem(target.id, { status: 'error', error: errorText(err) });
    }
  };

  const drain = async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      let next = queueRef.current.shift();
      while (next) {
        const target = next;
        if (!removedIdsRef.current.has(target.id)) {
          updateItem(target.id, { status: 'processing' });
          if (target.kind === 'video') await processVideo(target);
          else await processImage(target);
        }
        next = queueRef.current.shift();
      }
    } finally {
      runningRef.current = false;
    }
  };

  const addFiles = (list: FileList | File[]) => {
    const files = Array.from(list);
    setMessage(null);
    const valid: Array<{ file: File; kind: MediaKind }> = [];
    for (const f of files) {
      const kind = classify(f);
      if (!kind) {
        setMessage(v('Chỉ nhận ảnh PNG, JPG, WEBP hoặc video MP4, WEBM, MOV.', 'Only PNG, JPG, WEBP images or MP4, WEBM, MOV videos are accepted.'));
        continue;
      }
      const limit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (f.size > limit) {
        setMessage(
          kind === 'video'
            ? v('Mỗi video tối đa 500 MB.', 'Each video must be 500 MB or smaller.')
            : v('Mỗi ảnh tối đa 30 MB.', 'Each image must be 30 MB or smaller.')
        );
        continue;
      }
      valid.push({ file: f, kind });
    }
    const room = Math.max(0, MAX_FILES - items.length);
    if (valid.length > room) {
      setMessage(v(`Tối đa ${MAX_FILES} file mỗi lần.`, `Up to ${MAX_FILES} files at a time.`));
    }
    const added: Item[] = valid.slice(0, room).map(({ file, kind }) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      kind,
      file,
      originalUrl: URL.createObjectURL(file),
      status: 'pending',
    }));
    if (added.length === 0) return;
    queueRef.current.push(...added);
    setItems((prev) => [...prev, ...added]);
    void drain();
  };

  const dropItem = (it: Item) => {
    removedIdsRef.current.add(it.id);
    controllersRef.current.get(it.id)?.abort();
    URL.revokeObjectURL(it.originalUrl);
    if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
  };

  const removeItem = (id: string) => {
    queueRef.current = queueRef.current.filter((it) => it.id !== id);
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) dropItem(target);
      return prev.filter((i) => i.id !== id);
    });
  };

  const cancelItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target || target.status !== 'processing') return;
    controllersRef.current.get(id)?.abort();
  };

  const clearAll = () => {
    queueRef.current.forEach((it) => removedIdsRef.current.add(it.id));
    items.forEach((it) => dropItem(it));
    queueRef.current = [];
    setItems([]);
    setMessage(null);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  const removedCount = items.filter((i) => i.removeStatus === 'removed').length;

  return (
    <section className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
      <div className="glass rounded-3xl p-5 sm:p-7">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragOver ? 'border-[#FF9F1C] bg-[#FF9F1C]/10' : 'border-[#26324D] hover:border-[#FF9F1C]/60'
          }`}
        >
          <Upload className="w-8 h-8 mx-auto text-[#FF9F1C]" />
          <p className="mt-3 font-semibold text-[#F8FAFC]">
            {v('Kéo ảnh hoặc video Gemini vào đây, hoặc bấm để chọn', 'Drop Gemini images or videos here, or click to choose')}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {v(
              `Tối đa ${MAX_FILES} file. Ảnh PNG, JPG, WEBP (30 MB). Video MP4, WEBM, MOV (500 MB).`,
              `Up to ${MAX_FILES} files. Images PNG, JPG, WEBP (30 MB). Videos MP4, WEBM, MOV (500 MB).`
            )}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <p className="mt-4 flex items-center gap-2 text-xs text-[#94A3B8]">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          {v(
            'File được xử lý ngay trên máy bạn và không được tải lên máy chủ. Video mất khoảng thời gian bằng độ dài của chính video đó.',
            'Files are processed on your device and never uploaded. Videos take roughly as long as their length.'
          )}
        </p>
        <p className="mt-2 text-xs text-[#94A3B8]">
          {v(
            'Công cụ chỉ nhận diện logo sao của Gemini. Chỉ dùng cho file do bạn tạo hoặc bạn có quyền sử dụng.',
            'This tool only detects the Gemini sparkle logo. Use it only for files you created or have the rights to use.'
          )}
        </p>

        {items.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2.5 text-sm text-[#CBD5E1] hover:text-[#F8FAFC]"
            >
              <Trash2 className="w-4 h-4" />
              {v('Xóa tất cả', 'Clear all')}
            </button>
          </div>
        )}

        {message && (
          <p role="alert" className="mt-4 text-sm text-[#FCA5A5]">
            {message}
          </p>
        )}

        {removedCount > 0 && (
          <p className="mt-5 text-sm text-[#6EE7B7]">
            {v('Đã xóa logo', 'Logo removed')}: {removedCount} / {items.length}
          </p>
        )}

        {items.length > 0 && (
          <ul className="mt-5 divide-y divide-[#26324D]">
            {items.map((it) => (
              <li key={it.id} className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="shrink-0 text-center">
                    {it.kind === 'video' ? (
                      // eslint-disable-next-line jsx-a11y/media-has-caption
                      <video src={it.originalUrl} muted preload="metadata" className="h-16 w-28 rounded-lg object-cover bg-[#0B1220]" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.originalUrl} alt="" className="h-16 w-16 rounded-lg object-cover bg-[#0B1220]" />
                    )}
                    <p className="mt-1 text-[10px] text-[#94A3B8]">{v('Gốc', 'Original')}</p>
                  </div>
                  <div className="shrink-0 text-center">
                    {it.resultUrl && it.kind === 'video' ? (
                      // eslint-disable-next-line jsx-a11y/media-has-caption
                      <video src={it.resultUrl} muted controls preload="metadata" className="h-16 w-28 rounded-lg object-cover bg-[#0B1220]" />
                    ) : it.resultUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.resultUrl} alt="" className="h-16 w-16 rounded-lg object-cover bg-[#0B1220]" />
                    ) : (
                      <div
                        className={`${it.kind === 'video' ? 'h-16 w-28' : 'h-16 w-16'} rounded-lg border border-[#26324D] bg-[#0B1220] flex items-center justify-center`}
                      >
                        <Eraser className="w-5 h-5 text-[#475569]" />
                      </div>
                    )}
                    <p className="mt-1 text-[10px] text-[#94A3B8]">{v('Đã xóa logo', 'Cleaned')}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#F8FAFC]">
                      {it.name}
                      {it.kind === 'video' && (
                        <span className="ml-2 rounded bg-[#26324D] px-1.5 py-0.5 text-[10px] font-normal text-[#CBD5E1]">
                          {v('VIDEO', 'VIDEO')}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#94A3B8]">
                      {it.status === 'pending' && v('Đang chờ', 'Queued')}
                      {it.status === 'processing' && it.kind === 'video' && (
                        <>
                          {it.phase === 'export'
                            ? v('Đang xóa logo từng khung hình...', 'Removing the logo frame by frame...')
                            : v('Đang tìm logo trong video...', 'Looking for the logo in the video...')}
                          {typeof it.progress === 'number' && ` ${Math.round(it.progress * 100)}%`}
                        </>
                      )}
                      {it.status === 'processing' && it.kind === 'image' && v('Đang xử lý...', 'Processing...')}
                      {it.status === 'done' && it.removeStatus === 'removed' && (
                        <span className="text-[#6EE7B7]">
                          {v('Đã xóa logo', 'Logo removed')} · {formatBytes(it.resultBytes ?? 0)}
                        </span>
                      )}
                      {it.status === 'done' && it.removeStatus === 'not-detected' && (
                        <span className="text-[#FCD34D]">
                          {v('Không thấy logo Gemini trong file này, nên giữ nguyên.', 'No Gemini logo found in this file, so it was left unchanged.')}
                        </span>
                      )}
                      {it.status === 'error' && <span className="text-[#FCA5A5]">{it.error}</span>}
                    </p>
                    {it.status === 'processing' && it.kind === 'video' && typeof it.progress === 'number' && (
                      <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#26324D]">
                        <div className="h-full bg-[#FF9F1C] transition-all" style={{ width: `${Math.round(it.progress * 100)}%` }} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0">
                  {it.status === 'done' && it.resultUrl && it.resultName && (
                    <a
                      href={it.resultUrl}
                      download={it.resultName}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F1C] px-3.5 py-1.5 text-xs font-bold text-[#0B1220]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {it.kind === 'video' ? v('Tải MP4', 'Download MP4') : v('Tải PNG', 'Download PNG')}
                    </a>
                  )}
                  {it.status === 'processing' && it.kind === 'video' && (
                    <button
                      type="button"
                      onClick={() => cancelItem(it.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#26324D] px-3 py-1.5 text-xs text-[#CBD5E1] hover:text-[#FCA5A5]"
                    >
                      <X className="w-3.5 h-3.5" />
                      {v('Hủy', 'Cancel')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    aria-label={v('Xóa file', 'Remove file')}
                    className="p-1.5 text-[#94A3B8] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
