'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Grid3x3, Undo2, Redo2, Download, FolderOpen, Save, FilePlus, Ghost, Sparkles } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  addFrame, addLayer, compositeFrame, createDocument, estimateMemoryBytes, isValidSize, moveFrame,
  moveLayer, removeFrame, removeLayer, resizeDocument, setCel, setFrameDuration, updateLayer,
  type ResizeAnchor,
} from '@/lib/pixel/document';
import { canRedo, canUndo, commitHistory, createHistory, redoHistory, undoHistory, type History } from '@/lib/pixel/history';
import { buildSpriteSheet, bufferToCanvas, canvasToPngBlob, downloadBlob, safeFileName } from '@/lib/pixel/export';
import { parseProject, serializeProject } from '@/lib/pixel/project';
import {
  PIXEL_HISTORY_LIMIT, PIXEL_MAX_FRAMES, PIXEL_MAX_SIZE, PIXEL_MIN_SIZE,
  type PixelDocument, type PixelLayer, type PixelTool,
} from '@/lib/pixel/types';
import PixelCanvas from './PixelCanvas';
import ToolPanel from './ToolPanel';
import LayerPanel from './LayerPanel';
import FrameTimeline from './FrameTimeline';
import MotionPanel from './MotionPanel';
import AssetPanel, { type AssetPlaceMode } from './AssetPanel';
import AssetHelper from './AssetHelper';
import { insertMotionFrames, type MotionPresetId } from '@/lib/pixel/motion';
import { centreOf, insertAssetAsLayer, stampAsset, type PixelAsset } from '@/lib/pixel/assets';
import { decodeImageFile, importedAsset } from '@/lib/pixel/import';
import { encodeGif } from '@/lib/pixel/gif';
import { loadDraft, saveDraft, type DraftSaveResult } from '@/lib/pixel/autosave';
import { pick } from '@/lib/i18n/pick';

const ZOOM_LEVELS = [4, 8, 12, 16, 24, 32] as const;
const DEFAULT_SIZE = 32;

function freshHistory(width: number, height: number, name?: string): History<PixelDocument> {
  return createHistory(createDocument({ width, height, name }));
}

/**
 * Pixel Forge: xưởng vẽ pixel art theo khung và lớp. Chạy hoàn toàn trên trình duyệt.
 * Phần AI tạo ảnh sẽ được gắn vào nút "Tạo bằng AI" ở thanh trên, hiện còn khóa.
 */
export default function PixelStudio() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [hist, setHist] = useState<History<PixelDocument>>(() => freshHistory(DEFAULT_SIZE, DEFAULT_SIZE, v('Dự án mới', 'New project')));
  const doc = hist.present;

  const [selFrame, setSelFrame] = useState<string>(() => hist.present.frames[0].id);
  const [selLayer, setSelLayer] = useState<string>(() => hist.present.layers[0].id);
  const frameId = doc.frames.some((f) => f.id === selFrame) ? selFrame : doc.frames[0].id;
  const layerId = doc.layers.some((l) => l.id === selLayer) ? selLayer : doc.layers[0].id;

  const [tool, setTool] = useState<PixelTool>('pencil');
  const [color, setColor] = useState('#000000');
  const [zoom, setZoom] = useState<number>(16);
  const [showGrid, setShowGrid] = useState(true);
  const [onion, setOnion] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sizeW, setSizeW] = useState(String(DEFAULT_SIZE));
  const [sizeH, setSizeH] = useState(String(DEFAULT_SIZE));
  const [anchor, setAnchor] = useState<ResizeAnchor>('center');
  const [playing, setPlaying] = useState(false);
  const [playFrame, setPlayFrame] = useState<string | null>(null);
  const [imported, setImported] = useState<PixelAsset[]>([]);
  const [draftChecked, setDraftChecked] = useState(false);
  const [draftState, setDraftState] = useState<DraftSaveResult | 'off'>('off');
  const openRef = useRef<HTMLInputElement>(null);
  const docRef = useRef(doc);

  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  /* ---------- khôi phục và tự lưu bản nháp (chỉ chạy trên trình duyệt) ---------- */
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setHist(createHistory(draft));
      setSelFrame(draft.frames[0].id);
      setSelLayer(draft.layers[0].id);
      setSizeW(String(draft.width));
      setSizeH(String(draft.height));
      setNotice(v('Đã khôi phục bản nháp lần trước trên máy này.', 'Restored your last draft on this device.'));
    }
    setDraftChecked(true);
    // Chỉ chạy một lần khi mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftChecked) return;
    const t = setTimeout(() => setDraftState(saveDraft(doc)), 600);
    return () => clearTimeout(t);
  }, [doc, draftChecked]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  /** Mọi thay đổi dữ liệu đi qua đây: mỗi lần là một bước undo. */
  const apply = useCallback((fn: (d: PixelDocument) => PixelDocument) => {
    setHist((h) => commitHistory(h, fn(h.present), PIXEL_HISTORY_LIMIT));
  }, []);

  const undo = useCallback(() => {
    setHist((h) => undoHistory(h));
  }, []);
  const redo = useCallback(() => {
    setHist((h) => redoHistory(h));
  }, []);

  /* ---------- phát thử ---------- */
  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idx = 0;
    const tick = () => {
      if (cancelled) return;
      const frames = docRef.current.frames;
      if (!frames.length) return;
      idx = idx % frames.length;
      const f = frames[idx];
      setPlayFrame(f.id);
      idx++;
      timer = setTimeout(tick, f.duration);
    };
    tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [playing]);

  /* ---------- phím tắt ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (k === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        } else if (k === 'y') {
          e.preventDefault();
          redo();
        }
        return;
      }
      const toolKeys: Record<string, PixelTool> = { b: 'pencil', e: 'eraser', g: 'fill', l: 'line', r: 'rect', i: 'picker' };
      if (toolKeys[k]) {
        setTool(toolKeys[k]);
        return;
      }
      if (k === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
        return;
      }
      if (k === '[' || k === ']') {
        const i = doc.frames.findIndex((f) => f.id === frameId);
        const j = i + (k === ']' ? 1 : -1);
        if (j >= 0 && j < doc.frames.length) setSelFrame(doc.frames[j].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc.frames, frameId, redo, undo]);

  /* ---------- kích thước và dự án ---------- */
  const applySize = () => {
    const w = Number(sizeW);
    const h = Number(sizeH);
    if (!isValidSize(w, h)) {
      setNotice(v(`Kích thước phải từ ${PIXEL_MIN_SIZE} đến ${PIXEL_MAX_SIZE} pixel.`, `Size must be between ${PIXEL_MIN_SIZE} and ${PIXEL_MAX_SIZE} pixels.`));
      return;
    }
    if (w === doc.width && h === doc.height) return;
    apply((d) => resizeDocument(d, w, h, anchor));
  };

  const newProject = () => {
    const w = Number(sizeW);
    const h = Number(sizeH);
    if (!isValidSize(w, h)) {
      setNotice(v(`Kích thước phải từ ${PIXEL_MIN_SIZE} đến ${PIXEL_MAX_SIZE} pixel.`, `Size must be between ${PIXEL_MIN_SIZE} and ${PIXEL_MAX_SIZE} pixels.`));
      return;
    }
    if (!window.confirm(v('Tạo dự án mới? Dự án hiện tại sẽ mất nếu chưa lưu file.', 'Start a new project? The current one is lost unless you saved it.'))) return;
    const next = freshHistory(w, h, v('Dự án mới', 'New project'));
    setHist(next);
    setSelFrame(next.present.frames[0].id);
    setSelLayer(next.present.layers[0].id);
    setPlaying(false);
  };

  /* ---------- khung ---------- */
  const handleAddFrame = () => {
    const r = addFrame(doc, frameId);
    if (!r.frameId) {
      setNotice(v('Đã đạt giới hạn số khung.', 'Frame limit reached.'));
      return;
    }
    apply(() => r.doc);
    setSelFrame(r.frameId);
  };

  const handleDuplicateFrame = () => {
    const r = addFrame(doc, frameId, frameId);
    if (!r.frameId) {
      setNotice(v('Đã đạt giới hạn số khung.', 'Frame limit reached.'));
      return;
    }
    apply(() => r.doc);
    setSelFrame(r.frameId);
  };

  const handleRemoveFrame = () => {
    const idx = doc.frames.findIndex((f) => f.id === frameId);
    const next = removeFrame(doc, frameId);
    if (next === doc) return;
    apply(() => next);
    setSelFrame(next.frames[Math.min(idx, next.frames.length - 1)].id);
  };

  /* ---------- lớp ---------- */
  const handleAddLayer = () => {
    const next = addLayer(doc);
    if (next === doc) {
      setNotice(v('Đã đạt giới hạn số lớp.', 'Layer limit reached.'));
      return;
    }
    apply(() => next);
    setSelLayer(next.layers[next.layers.length - 1].id);
  };

  const handleRemoveLayer = (id: string) => {
    const next = removeLayer(doc, id);
    if (next === doc) return;
    apply(() => next);
  };

  const handlePatchLayer = (id: string, patch: Partial<Omit<PixelLayer, 'id'>>) => {
    apply((d) => updateLayer(d, id, patch));
  };

  /* ---------- chuyển động và asset ---------- */
  const handleMotion = (presetId: MotionPresetId) => {
    const r = insertMotionFrames(doc, frameId, presetId);
    if (!r.frameIds.length) {
      setNotice(v('Không còn chỗ cho khung mới.', 'No room for new frames.'));
      return;
    }
    apply(() => r.doc);
    setSelFrame(r.frameIds[0]);
    if (r.skipped > 0) {
      setNotice(v(`Đã bỏ ${r.skipped} khung vì chạm giới hạn ${PIXEL_MAX_FRAMES}.`, `Skipped ${r.skipped} frames at the ${PIXEL_MAX_FRAMES}-frame limit.`));
    }
  };

  const handleImport = async (file: File) => {
    try {
      const { width, height, buf } = await decodeImageFile(file);
      const asset = importedAsset(`import-${Date.now()}`, file.name, width, height, buf);
      setImported((list) => [...list, asset]);
      setNotice(v(`Đã nhập ${asset.name.vi} (${width}×${height})`, `Imported ${asset.name.en} (${width}×${height})`));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : v('Không nhập được ảnh.', 'Could not import the image.'));
    }
  };

  const handlePlaceAsset = (asset: PixelAsset, mode: AssetPlaceMode) => {
    const name = pick(locale, { en: asset.name.en, vi: asset.name.vi });
    if (mode === 'stamp') {
      const layer = doc.layers.find((l) => l.id === layerId);
      if (!layer || !layer.visible || layer.locked) {
        setNotice(v('Lớp đang ẩn hoặc khóa. Mở lại lớp để dán.', 'This layer is hidden or locked. Unhide or unlock it to stamp.'));
        return;
      }
      const { x, y } = centreOf(doc, asset);
      apply((d) => stampAsset(d, frameId, layerId, asset, x, y));
      return;
    }
    const r = insertAssetAsLayer(doc, frameId, asset, name);
    if (!r.layerId) {
      setNotice(v('Đã đạt giới hạn số lớp.', 'Layer limit reached.'));
      return;
    }
    apply(() => r.doc);
    setSelLayer(r.layerId);
  };

  /* ---------- xuất và nhập ---------- */
  const exportFramePng = async () => {
    const idx = doc.frames.findIndex((f) => f.id === frameId);
    const scale = Math.max(1, Math.min(16, Math.floor(512 / Math.max(doc.width, doc.height))));
    const canvas = bufferToCanvas(compositeFrame(doc, frameId), doc.width, doc.height, scale);
    const blob = await canvasToPngBlob(canvas);
    downloadBlob(blob, `${safeFileName(doc.name)}-khung-${idx + 1}.png`);
  };

  const exportSpriteSheet = async () => {
    const sheet = buildSpriteSheet(doc);
    const scale = Math.max(1, Math.min(16, Math.floor(2048 / sheet.width)));
    const canvas = bufferToCanvas(sheet.buf, sheet.width, sheet.height, scale);
    const blob = await canvasToPngBlob(canvas);
    downloadBlob(blob, `${safeFileName(doc.name)}-spritesheet.png`);
  };

  const exportGif = () => {
    const scale = Math.max(1, Math.min(16, Math.floor(512 / Math.max(doc.width, doc.height))));
    const frames = doc.frames.map((f) => ({ buf: compositeFrame(doc, f.id), duration: f.duration }));
    try {
      const bytes = encodeGif(frames, { width: doc.width, height: doc.height, scale, loop: 0 });
      downloadBlob(new Blob([bytes], { type: 'image/gif' }), `${safeFileName(doc.name)}.gif`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : v('Không xuất được GIF.', 'Could not export the GIF.'));
    }
  };

  const saveProject = () => {
    const json = JSON.stringify(serializeProject(doc));
    downloadBlob(new Blob([json], { type: 'application/json' }), `${safeFileName(doc.name)}.pixel.json`);
  };

  const openProject = async (file: File) => {
    try {
      const text = await file.text();
      const next = parseProject(JSON.parse(text));
      setHist(createHistory(next));
      setSelFrame(next.frames[0].id);
      setSelLayer(next.layers[0].id);
      setSizeW(String(next.width));
      setSizeH(String(next.height));
      setPlaying(false);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : v('Không mở được file.', 'Could not open the file.'));
    }
  };

  const memMB = estimateMemoryBytes(doc) / 1048576;
  const displayFrameId = playing && playFrame ? playFrame : frameId;
  const frameIndex = doc.frames.findIndex((f) => f.id === frameId);

  const [tab, setTab] = useState<'library' | 'editor'>('library');
  const handleLibraryPlace = (asset: PixelAsset, placeMode: AssetPlaceMode) => {
    handlePlaceAsset(asset, placeMode);
    setTab('editor');
  };

  return (
    <div className="flex w-full flex-col bg-[#0B1220] text-[#F8FAFC] md:h-[calc(100dvh-3.5rem)]">
      {/* Thanh trên */}
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 bg-[#111B2E] px-3 py-2">
        <div className="flex items-center gap-2">
          <Grid3x3 className="h-5 w-5 text-[#FF9F1C]" />
          <div className="leading-tight">
            <h1 className="text-sm font-extrabold">Assets Helper</h1>
            <p className="text-[10px] text-[#94A3B8]">{v('Thư viện asset và trình vẽ pixel · Pixel Forge', 'Asset library and pixel editor · Pixel Forge')}</p>
          </div>
        </div>

        <input
          value={doc.name}
          onChange={(e) => setHist((h) => ({ ...h, present: { ...h.present, name: e.target.value } }))}
          aria-label={v('Tên dự án', 'Project name')}
          maxLength={120}
          className="w-36 rounded-md border border-white/10 bg-[#0F172A] px-2 py-1.5 text-xs outline-none focus:border-[#FF9F1C]"
        />

        <div className="flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-xs">
          <span className="text-[#94A3B8]">{v('Pixel', 'Pixels')}</span>
          <input
            type="number"
            min={PIXEL_MIN_SIZE}
            max={PIXEL_MAX_SIZE}
            value={sizeW}
            onChange={(e) => setSizeW(e.target.value)}
            aria-label={v('Chiều rộng', 'Width')}
            className="w-14 rounded bg-[#0F172A] px-1.5 py-0.5 font-mono outline-none focus:ring-1 focus:ring-[#FF9F1C]"
          />
          <span className="text-[#94A3B8]">×</span>
          <input
            type="number"
            min={PIXEL_MIN_SIZE}
            max={PIXEL_MAX_SIZE}
            value={sizeH}
            onChange={(e) => setSizeH(e.target.value)}
            aria-label={v('Chiều cao', 'Height')}
            className="w-14 rounded bg-[#0F172A] px-1.5 py-0.5 font-mono outline-none focus:ring-1 focus:ring-[#FF9F1C]"
          />
          <select
            value={anchor}
            onChange={(e) => setAnchor(e.target.value as ResizeAnchor)}
            aria-label={v('Neo khi đổi kích thước', 'Resize anchor')}
            className="rounded bg-[#0F172A] px-1 py-0.5 outline-none"
          >
            <option value="center">{v('Giữ tâm', 'Keep centre')}</option>
            <option value="tl">{v('Giữ góc trên trái', 'Keep top-left')}</option>
          </select>
          <button type="button" onClick={applySize} className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20">
            {v('Đổi', 'Resize')}
          </button>
          <button type="button" onClick={newProject} className="flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 hover:bg-white/20">
            <FilePlus className="h-3.5 w-3.5" />
            {v('Mới', 'New')}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <IconBtn label={v('Hoàn tác (Ctrl+Z)', 'Undo (Ctrl+Z)')} onClick={undo} disabled={!canUndo(hist)}>
            <Undo2 className="h-4 w-4" />
          </IconBtn>
          <IconBtn label={v('Làm lại (Ctrl+Shift+Z)', 'Redo (Ctrl+Shift+Z)')} onClick={redo} disabled={!canRedo(hist)}>
            <Redo2 className="h-4 w-4" />
          </IconBtn>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <label className="flex items-center gap-1 text-[#94A3B8]">
            {v('Phóng', 'Zoom')}
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="rounded bg-[#0F172A] px-1 py-0.5 font-mono outline-none"
            >
              {ZOOM_LEVELS.map((z) => (
                <option key={z} value={z}>{z}x</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            className={`rounded px-2 py-1 ${showGrid ? 'bg-white/15' : 'bg-white/5 text-[#94A3B8]'}`}
          >
            {v('Lưới', 'Grid')}
          </button>
          <button
            type="button"
            onClick={() => setOnion((o) => !o)}
            aria-pressed={onion}
            title={v('Hiện khung trước mờ để căn chuyển động', 'Show the previous frame faintly to line up motion')}
            className={`flex items-center gap-1 rounded px-2 py-1 ${onion ? 'bg-white/15' : 'bg-white/5 text-[#94A3B8]'}`}
          >
            <Ghost className="h-3.5 w-3.5" />
            {v('Khung trước', 'Onion skin')}
          </button>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5 text-xs">
          <button type="button" onClick={exportFramePng} className="flex items-center gap-1 rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
            <Download className="h-3.5 w-3.5" />
            {v('PNG khung', 'Frame PNG')}
          </button>
          <button type="button" onClick={exportSpriteSheet} className="flex items-center gap-1 rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
            <Download className="h-3.5 w-3.5" />
            {v('Sprite sheet', 'Sprite sheet')}
          </button>
          <button type="button" onClick={exportGif} className="flex items-center gap-1 rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
            <Download className="h-3.5 w-3.5" />
            {v('GIF động', 'Animated GIF')}
          </button>
          <button type="button" onClick={saveProject} className="flex items-center gap-1 rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
            <Save className="h-3.5 w-3.5" />
            {v('Lưu .json', 'Save .json')}
          </button>
          <button type="button" onClick={() => openRef.current?.click()} className="flex items-center gap-1 rounded bg-white/10 px-2 py-1.5 hover:bg-white/20">
            <FolderOpen className="h-3.5 w-3.5" />
            {v('Mở', 'Open')}
          </button>
          <input
            ref={openRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void openProject(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled
            title={v('Sẽ có ở bước tích hợp AI', 'Coming in the AI integration step')}
            className="flex cursor-not-allowed items-center gap-1 rounded border border-dashed border-white/20 px-2 py-1.5 text-[#64748B]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {v('Tạo bằng AI · sắp có', 'Generate with AI · soon')}
          </button>
        </div>
      </header>

      {/* Thân: công cụ | vùng vẽ + timeline | lớp */}
      <div role="tablist" className="flex gap-1 border-b border-white/10 bg-[#111B2E] px-3">
        {(['library', 'editor'] as const).map((tb) => (
          <button
            key={tb}
            type="button"
            role="tab"
            aria-selected={tab === tb}
            onClick={() => setTab(tb)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-bold transition ${tab === tb ? 'border-[#FF9F1C] text-[#FF9F1C]' : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'}`}
          >
            {tb === 'library' ? v('Thư viện asset', 'Asset library') : v('Trình vẽ', 'Editor')}
          </button>
        ))}
      </div>

      {tab === 'library' ? (
        <AssetHelper locale={locale} disabled={playing} imported={imported} onPlace={handleLibraryPlace} onImport={handleImport} />
      ) : (
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="max-h-56 shrink-0 overflow-y-auto border-b border-white/10 bg-[#111B2E] md:max-h-none md:w-60 md:border-b-0 md:border-r">
          <ToolPanel
            locale={locale}
            tool={tool}
            onTool={setTool}
            color={color}
            onColor={setColor}
            palette={doc.palette}
            onPalette={(next) => apply((d) => ({ ...d, palette: next }))}
          />
          <MotionPanel locale={locale} disabled={playing} onApply={handleMotion} />
          <AssetPanel locale={locale} disabled={playing} imported={imported} onPlace={handlePlaceAsset} onImport={handleImport} />
        </div>

        <div className="flex min-h-[320px] min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#070D18] p-6">
            <PixelCanvas
              doc={doc}
              frameId={displayFrameId}
              layerId={layerId}
              tool={tool}
              color={color}
              zoom={zoom}
              showGrid={showGrid}
              onionFrameId={onion && frameIndex > 0 ? doc.frames[frameIndex - 1].id : null}
              readOnly={playing}
              onCommit={(f, l, buf) => apply((d) => setCel(d, f, l, buf))}
              onPickColor={(hex) => {
                setColor(hex);
                setTool('pencil');
              }}
              onNotice={setNotice}
              locale={locale}
            />
            {notice && (
              <div
                role="status"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md border border-[#FF9F1C]/40 bg-[#111B2E] px-3 py-1.5 text-xs text-[#FDE68A] shadow"
              >
                {notice}
              </div>
            )}
          </div>

          <FrameTimeline
            locale={locale}
            doc={doc}
            activeFrameId={frameId}
            shownFrameId={displayFrameId}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            onSelect={setSelFrame}
            onAdd={handleAddFrame}
            onDuplicate={handleDuplicateFrame}
            onRemove={handleRemoveFrame}
            onMove={(delta) => apply((d) => moveFrame(d, frameId, delta))}
            onDuration={(ms) => apply((d) => setFrameDuration(d, frameId, ms))}
          />

          <footer className="flex flex-wrap items-center gap-3 border-t border-white/10 px-3 py-1 font-mono text-[10px] text-[#64748B]">
            <span>{doc.width}×{doc.height} px</span>
            <span>{doc.layers.length} {v('lớp', 'layers')}</span>
            <span>{doc.frames.length} {v('khung', 'frames')}</span>
            <span>~{memMB.toFixed(1)} MB</span>
            <span>
              {draftState === 'saved' && v('Đã tự lưu bản nháp', 'Draft saved')}
              {draftState === 'skipped' && v('Dự án quá lớn để tự lưu', 'Project too large to autosave')}
              {draftState === 'failed' && v('Trình duyệt không cho tự lưu', 'Browser blocked autosave')}
            </span>
            <span className="ml-auto hidden sm:inline">
              {v('B/E/G/L/R/I công cụ · Space phát · [ ] đổi khung · Ctrl+Z hoàn tác', 'B/E/G/L/R/I tools · Space play · [ ] switch frame · Ctrl+Z undo')}
            </span>
          </footer>
        </div>

        <div className="max-h-72 shrink-0 overflow-y-auto border-t border-white/10 bg-[#111B2E] md:max-h-none md:w-60 md:border-l md:border-t-0">
          <LayerPanel
            locale={locale}
            layers={doc.layers}
            activeLayerId={layerId}
            onSelect={setSelLayer}
            onAdd={handleAddLayer}
            onRemove={handleRemoveLayer}
            onMove={(id, delta) => apply((d) => moveLayer(d, id, delta === 1 ? 1 : -1))}
            onPatch={handlePatchLayer}
          />
        </div>
      </div>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 text-[#CBD5E1] hover:border-white/25 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

