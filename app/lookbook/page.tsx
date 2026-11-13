'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  User, Shirt, SlidersHorizontal, Wand2, Plus, Minus, X, Maximize2, Grid3x3, Square,
  LayoutGrid, Layers, Sparkles, Download, ChevronDown, Check, AlertTriangle, Loader2, ImagePlus, Film,
  Trash2, Undo2, Lock, MapPin, Eye, Mic,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REFERENCE_BUCKET } from '@/lib/validations/api';
import { lookbookGraphCreditCost, VIDEO_DURATIONS, type VideoDuration } from '@/config/pricing';
import FilmPanel from '@/components/lookbook/FilmPanel';
import ResultBoard from '@/components/lookbook/ResultBoard';
import VoiceNodeBody from '@/components/lookbook/VoiceNodeBody';
import {
  BOARD_W, expectedItemCount, finishSummary, groupResults, layoutBoards, progressPercent, summarizeItems, waitingNotice,
} from '@/lib/lookbook-progress';
import {
  countLookGenerations, countLookVideos, LOOKBOOK_MAX_GENERATIONS, LOOKBOOK_MAX_VIDEO_CLIPS,
  lookbookVideoCreditCost, type LookGraphInput,
} from '@/lib/lookbook-graph';

/* ───────────────────────── Kiểu dữ liệu ───────────────────────── */

type Kind = 'faces' | 'char' | 'face' | 'outfit' | 'settings' | 'scene' | 'video' | 'sheet' | 'frame' | 'voice' | 'prompt' | 'generator';
type CanvasKind = Exclude<Kind, 'generator'>;
type Ratio = '9:16' | '16:9' | '1:1';
type RunStatus = 'idle' | 'uploading' | 'queued' | 'running' | 'done' | 'failed';
type Item = {
  id: string;
  nodeId: string | null;
  kind: string | null;
  outfit: string | null;
  url: string | null;
  error: string | null;
  skipped: boolean;
};

type FlowNode = {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  outfit?: string;
  /** Node Bối cảnh: mô tả địa điểm (chữ) và ảnh địa điểm tuỳ chọn. */
  scene?: string;
  sceneFile?: File;
  scenePreview?: string;
  refFile?: File;
  refPreview?: string;
  cols?: number;
  width?: number;
  labels?: boolean;
  title?: string;
  tint?: string;
  w?: number;
  h?: number;
  files?: File[];
  previews?: string[];
  aspect?: Ratio;
  views?: 'front-side' | 'front-back-side';
  grid?: 4 | 6 | 9;
  duration?: VideoDuration;
  resolution?: '720p' | '1080p';
  motion?: string;
  /** Node Prompt: mô tả, chế độ (ảnh/video) và job đang theo dõi (chỉ lưu id, không lưu link ký). */
  promptText?: string;
  promptMode?: 'image' | 'video';
  jobId?: string | null;
  /** Node Giọng VieNeu: lời đọc và mã giọng (file âm thanh không lưu trong bố cục). */
  text?: string;
  voiceId?: string;
};

type Drag =
  | { kind: 'pan'; sx: number; sy: number; ox: number; oy: number }
  | { kind: 'node'; id: string; sx: number; sy: number; ox: number; oy: number; z: number; kids?: { id: string; ox: number; oy: number }[] }
  | { kind: 'connect'; from: string };

/* ───────────────────────── Hằng số ───────────────────────── */

const GEN_ID = 'generator';
const MAX_LOOKS = 12;
const MAX_FACES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const MIMES = ['image/png', 'image/jpeg', 'image/webp'];
const MIN_OUTFIT_CHARS = 3;

const NODE_W = 260;
const GEN_W = 400;
const OUT_Y = 22;
/** Vị trí chấm đầu vào của node Lookbook, tính từ đỉnh node (mỗi hàng 36px, sau thanh tiêu đề 40px) */
type InputKind = Exclude<CanvasKind, 'video' | 'sheet' | 'frame' | 'voice' | 'prompt'>;
const IN_Y: Record<InputKind, number> = { faces: 58, char: 94, face: 130, outfit: 166, settings: 202, scene: 238 };

const KIND_META: Record<Kind, { color: string; label: string; icon: LucideIcon }> = {
  faces: { color: '#FF9F1C', label: 'Ảnh khuôn mặt', icon: User },
  char: { color: '#2DD4BF', label: 'Bảng nhân vật', icon: Layers },
  face: { color: '#F472B6', label: 'Bảng góc mặt', icon: LayoutGrid },
  outfit: { color: '#38BDF8', label: 'Trang phục (flat-lay)', icon: Shirt },
  settings: { color: '#A78BFA', label: 'Cấu hình', icon: SlidersHorizontal },
  scene: { color: '#FB923C', label: 'Bối cảnh', icon: MapPin },
  video: { color: '#F87171', label: 'Tạo video', icon: Film },
  prompt: { color: '#FACC15', label: 'Prompt', icon: Sparkles },
  voice: { color: '#A3E635', label: 'Giọng VieNeu', icon: Mic },
  generator: { color: '#34D399', label: 'Lookbook', icon: Wand2 },
  sheet: { color: '#E8C36A', label: 'Bảng tổng (lưới look)', icon: Grid3x3 },
  frame: { color: '#8AA0B8', label: 'Khung nhóm', icon: Square },
};

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.6;
const DEFAULT_VIEW = { x: 40, y: 30, z: 0.8 };

const RATIO_LABEL: Record<Ratio, string> = { '9:16': '9:16 · dọc', '1:1': '1:1 · vuông', '16:9': '16:9 · ngang' };
const STEPS = ['Tải ảnh', 'Xếp hàng', 'Tạo ảnh', 'Hoàn tất'] as const;

const INITIAL_NODES: FlowNode[] = [
  { id: GEN_ID, kind: 'generator', x: 700, y: 60 },
  { id: 'faces', kind: 'faces', x: 40, y: 60, files: [], previews: [] },
  { id: 'char-1', kind: 'char', x: 40, y: 300, views: 'front-side' },
  { id: 'face-1', kind: 'face', x: 40, y: 660, grid: 6 },
  { id: 'settings', kind: 'settings', x: 40, y: 780, aspect: '9:16' },
  { id: 'outfit-1', kind: 'outfit', x: 340, y: 60, outfit: 'cream tweed blazer with pearl buttons, A-line skirt, Mary Jane shoes' },
  { id: 'outfit-2', kind: 'outfit', x: 340, y: 300, outfit: 'black cropped jacket, wide-leg silver denim, black boots' },
  { id: 'video-1', kind: 'video', x: 1180, y: 60, duration: '5s', resolution: '720p', motion: '' },
];
const INITIAL_LINKS = ['faces', 'char-1', 'face-1', 'settings', 'outfit-1', 'outfit-2'];

/* ───────────────────────── Tiện ích ───────────────────────── */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function edgePath(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.max(80, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`;
}

/**
 * Đường nối có dữ liệu chạy khi `flowing`: nét đứt chuyển động dọc đường và các chấm
 * di chuyển từ đầu này sang đầu kia, cho thấy dữ liệu đang được truyền qua node.
 */
function FlowLine({
  d, color, width = 2.5, dashed = false, flowing = false, opacity = 0.9,
}: {
  d: string; color: string; width?: number; dashed?: boolean; flowing?: boolean; opacity?: number;
}) {
  const dash = dashed ? '7 6' : flowing ? '8 6' : undefined;
  return (
    <g pointerEvents="none" opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash}>
        {flowing && <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.7s" repeatCount="indefinite" />}
      </path>
      {flowing && [0, 1, 2].map((i) => (
        <circle key={i} r={4} fill={color}>
          <animateMotion dur="1.8s" begin={`${-i * 0.6}s`} repeatCount="indefinite" path={d} />
        </circle>
      ))}
    </g>
  );
}

/* ───────────────────────── Trang ───────────────────────── */

export default function LookbookPage() {
  return (
    <>
      <Navbar />
      <AuthGate
        next="/lookbook"
        title="Lookbook thời trang"
        description="Đăng nhập để dựng lookbook trên canvas và tạo ảnh cho từng bộ đồ."
      >
        <LookbookCanvas />
      </AuthGate>
    </>
  );
}

function LookbookCanvas() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const idSeq = useRef(10);

  const [nodes, setNodes] = useState<FlowNode[]>(INITIAL_NODES);
  const [links, setLinks] = useState<string[]>(INITIAL_LINKS);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [pending, setPending] = useState<{ from: string; x: number; y: number } | null>(null);

  const [status, setStatus] = useState<RunStatus>('idle');
  const [jobId, setJobId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [preview, setPreview] = useState<Item | null>(null);
  const [multiAngle, setMultiAngle] = useState(false);
  const [requeued, setRequeued] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [offline, setOffline] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  // Hoàn tác: lưu ảnh chụp node/link trước mỗi thao tác xóa hoặc đặt lại
  const history = useRef<Array<{ nodes: FlowNode[]; links: string[] }>>([]);
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const undoTimer = useRef<number | null>(null);
  const nodesRef = useRef(nodes);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);

  const busy = status === 'uploading' || status === 'queued' || status === 'running';

  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    nodesRef.current.forEach((n) => {
      (n.previews ?? []).forEach((u) => URL.revokeObjectURL(u));
      if (n.scenePreview) URL.revokeObjectURL(n.scenePreview);
    });
  }, []);

  const saveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const slim = nodes.map(({ id, kind, x, y, outfit, scene, aspect, views, grid, duration, resolution, motion, cols, width, labels, title, tint, w, h, text, voiceId, promptText, promptMode, jobId }) => ({
        id, kind, x, y, outfit, scene, aspect, views, grid, duration, resolution, motion, cols, width, labels, title, tint, w, h, text, voiceId, promptText, promptMode, jobId,
      }));
      fetch('/api/layouts/lookbook', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layout: { nodes: slim, links, view, jobId, multiAngle } }),
      }).catch(() => { /* mất mạng: lần thay đổi sau sẽ lưu lại */ });
    }, 600);
  }, [nodes, links, view, jobId, multiAngle, hydrated]);

  // Phím tắt: Delete/Backspace xóa node đang chọn, Ctrl/⌘+Enter chạy lookbook, Esc đóng xem ảnh
  const keyActions = useRef<{ del: () => void; run: () => void; undo: () => void }>({ del: () => {}, run: () => {}, undo: () => {} });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setPreview(null); setMenuOpen(false); setClearOpen(false); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        keyActions.current.run();
        return;
      }
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('input,textarea,select')) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        keyActions.current.undo();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') keyActions.current.del();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── Suy ra cấu hình từ các node đã nối ── */
  const genNode = nodes.find((n) => n.id === GEN_ID)!;
  const linked = links.map((id) => nodes.find((n) => n.id === id)).filter((n): n is FlowNode => Boolean(n));
  // Desktop cho phép nhiều node Ảnh khuôn mặt; gom ảnh từ tất cả (tối đa 3 ảnh gốc)
  const facesNodes = linked.filter((n) => n.kind === 'faces');
  const facesNode = facesNodes[0];
  const facesFiles = facesNodes.flatMap((n) => n.files ?? []).slice(0, 3);
  const settingsNode = linked.find((n) => n.kind === 'settings');
  const sceneNode = linked.find((n) => n.kind === 'scene');
  const sceneText = (sceneNode?.scene ?? '').trim();
  const charNodes = linked.filter((n) => n.kind === 'char');
  const faceNodes = linked.filter((n) => n.kind === 'face');
  const outfitNodes = linked.filter((n) => n.kind === 'outfit').sort((a, b) => a.y - b.y || a.x - b.x);
  const outfitPairs = outfitNodes
    .map((n) => ({ text: (n.outfit ?? '').trim(), file: n.refFile ?? null }))
    .filter((p) => p.text.length >= MIN_OUTFIT_CHARS);
  const outfits = outfitPairs.map((p) => p.text);
  const aspect: Ratio = settingsNode?.aspect ?? '9:16';
  // Đánh số "Trang phục N" theo đúng thứ tự hiển thị trên canvas (trên xuống, trái sang)
  const allOutfitNodes = nodes.filter((n) => n.kind === 'outfit').sort((a, b) => a.y - b.y || a.x - b.x);
  const outfitCount = allOutfitNodes.length;
  // Node video luôn nằm sau Lookbook (không qua đường nối), nên lấy trực tiếp từ danh sách node
  // Nhiều node Tạo video: mỗi node dựng một video cho mỗi look (giống desktop)
  const videoNodes = nodes.filter((n) => n.kind === 'video');
  const sheetNodes = nodes.filter((n) => n.kind === 'sheet');

  /** Graph gửi lên worker. Mỗi node trong canvas tương ứng một node graph. */
  const buildGraph = (refs: Array<string | null>, sceneRef: string | null = null): LookGraphInput | null => {
    if (outfits.length === 0) return null;
    const gnodes: LookGraphInput['nodes'] = [];
    const cIds = charNodes.map((n, i) => {
      const id = `char-${i + 1}`;
      gnodes.push({ id, type: 'char_sheet', inputs: [], params: { views: multiAngle ? 'front-back-side' : (n.views ?? 'front-side') } });
      return id;
    });
    const fIds = faceNodes.map((n, i) => {
      const id = `face-${i + 1}`;
      gnodes.push({ id, type: 'face_sheet', inputs: [], params: { grid: n.grid ?? 6, expression: 'neutral' } });
      return id;
    });
    gnodes.push({ id: 'flat', type: 'flatlay', inputs: [], params: { outfits, background: 'white' } });
    gnodes.push({ id: 'look', type: 'tryon', inputs: [...cIds, ...fIds, 'flat'], params: { outfitRefs: refs, views: multiAngle ? 'front-back' : 'front', ...(sceneText ? { scene: sceneText } : {}), ...(sceneRef ? { sceneRef } : {}) } });
    videoNodes.forEach((v, i) => {
      gnodes.push({
        id: `video-${i + 1}`,
        type: 'video',
        inputs: ['look'],
        params: {
          duration: v.duration ?? '5s',
          resolution: '720p',
          motion: (v.motion ?? '').trim(),
        },
      });
    });
    sheetNodes.forEach((sh, i) => {
      gnodes.push({
        id: `grid-${i + 1}`,
        type: 'lookbook_sheet',
        inputs: ['look'],
        params: { cols: sh.cols ?? 0, width: sh.width ?? 2048, labels: sh.labels !== false },
      });
    });
    return { version: 1, nodes: gnodes };
  };
  const graph = buildGraph(outfitPairs.map(() => null), null);

  const generations = graph ? countLookGenerations(graph) : 0;
  const videoClips = graph ? countLookVideos(graph) : 0;
  const cost = generations > 0 ? lookbookGraphCreditCost(generations) : 0;
  const filmCost = graph ? lookbookVideoCreditCost(graph) : 0;
  const tooMany = generations > LOOKBOOK_MAX_GENERATIONS;
  const tooManyVideos = videoClips > LOOKBOOK_MAX_VIDEO_CLIPS;
  const summary = [generations > 0 ? `${generations} ảnh` : '', videoClips > 0 ? `${videoClips} video` : '']
    .filter(Boolean)
    .join(' + ');

  /* ── Chuyển đổi tọa độ & zoom ── */

  const toWorld = (cx: number, cy: number) => {
    const r = rootRef.current!.getBoundingClientRect();
    return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z };
  };

  const zoomAt = (mx: number, my: number, factor: number) =>
    setView((v) => {
      const nz = clamp(v.z * factor, ZOOM_MIN, ZOOM_MAX);
      const wx = (mx - v.x) / v.z;
      const wy = (my - v.y) / v.z;
      return { x: mx - wx * nz, y: my - wy * nz, z: nz };
    });

  const fitView = () => {
    const el = rootRef.current;
    if (!el || nodes.length === 0) return;
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + (n.kind === 'generator' ? GEN_W : NODE_W)), ...(boardPlacements.length ? [boardX + BOARD_W] : []));
    const maxY = Math.max(...nodes.map((n) => n.y + 260), ...boardPlacements.map((b) => b.y + b.h));
    const bw = maxX - minX + 80;
    const bh = maxY - minY + 80;
    const z = clamp(Math.min(el.clientWidth / bw, el.clientHeight / bh, 1), ZOOM_MIN, ZOOM_MAX);
    setView({
      z,
      x: (el.clientWidth - (maxX - minX) * z) / 2 - minX * z,
      y: (el.clientHeight - (maxY - minY) * z) / 2 - minY * z,
    });
  };

  const zoomBy = (factor: number) => {
    const el = rootRef.current;
    if (!el) return;
    zoomAt(el.clientWidth / 2, el.clientHeight / 2, factor);
  };

  // Cuộn chuột để zoom (không zoom khi đang cuộn trong ô nhập)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('textarea,[data-scroll]')) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.1 : 0.9);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  /* ── Sự kiện kéo thả ── */

  const onRootPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as Element).closest('[data-node-id],[data-ui]')) return;
    setSelected(null);
    setMenuOpen(false);
    dragRef.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
    rootRef.current?.setPointerCapture(e.pointerId);
  };

  const onRootPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    if (d.kind === 'pan') {
      setView((v) => ({ ...v, x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) }));
    } else if (d.kind === 'node') {
      const dx = (e.clientX - d.sx) / d.z;
      const dy = (e.clientY - d.sy) / d.z;
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id === d.id) return { ...n, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) };
          const k = d.kids?.find((c) => c.id === n.id);
          return k ? { ...n, x: Math.round(k.ox + dx), y: Math.round(k.oy + dy) } : n;
        }),
      );
    } else {
      const w = toWorld(e.clientX, e.clientY);
      setPending((p) => (p ? { ...p, x: w.x, y: w.y } : p));
    }
  };

  const onRootPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    dragRef.current = null;
    try { rootRef.current?.releasePointerCapture(e.pointerId); } catch { /* đã nhả */ }
    if (d?.kind === 'connect') {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const targetId = el?.closest('[data-node-id]')?.getAttribute('data-node-id');
      if (targetId === GEN_ID && d.from !== GEN_ID) {
        setLinks((prev) => (prev.includes(d.from) ? prev : [...prev, d.from]));
      }
      setPending(null);
    }
  };

  const startNodeDrag = (e: React.PointerEvent, n: FlowNode) => {
    if (e.button !== 0) return;
    // Không kéo khi bấm vào nút, ô nhập, nhãn (nhãn mở hộp chọn file) hoặc phần tử đánh dấu không kéo
    if ((e.target as Element).closest('button,input,textarea,select,label,a,audio,[data-no-drag]')) return;
    e.stopPropagation();
    setSelected(n.id);
    // Kéo khung nhóm thì các node nằm trong khung đi cùng
    const kids = n.kind === 'frame'
      ? nodes
          .filter((k) => k.kind !== 'frame' && k.x >= n.x && k.y >= n.y && k.x <= n.x + (n.w ?? 900) && k.y <= n.y + (n.h ?? 640))
          .map((k) => ({ id: k.id, ox: k.x, oy: k.y }))
      : [];
    dragRef.current = { kind: 'node', id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, z: view.z, kids };
    rootRef.current?.setPointerCapture(e.pointerId);
  };

  // Nối node chỉ đổi bố cục trên canvas, không ảnh hưởng job đang chạy, nên cho phép cả khi đang tạo
  const startConnect = (e: React.PointerEvent, from: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const w = toWorld(e.clientX, e.clientY);
    dragRef.current = { kind: 'connect', from };
    setPending({ from, x: w.x, y: w.y });
    rootRef.current?.setPointerCapture(e.pointerId);
  };

  /* ── Thao tác node ── */

  const patchNode = (id: string, patch: Partial<FlowNode>) =>
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  const removeLink = (id: string) => setLinks((prev) => prev.filter((x) => x !== id));

  const notifyUndo = (text: string) => {
    setUndoNotice(text);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndoNotice(null), 6000);
  };

  const pushHistory = () => {
    history.current = [...history.current.slice(-29), { nodes, links }];
  };

  const undoLast = () => {
    const last = history.current.pop();
    if (!last) return;
    setNodes(last.nodes);
    setLinks(last.links);
    setSelected(null);
    setUndoNotice(null);
  };

  /** Xóa node. Node Lookbook là trung tâm nên không xóa được. Có thể hoàn tác. */
  const removeNode = (n: FlowNode) => {
    if (n.kind === 'generator' || busy) return;
    const label = KIND_META[n.kind].label;
    pushHistory();
    if (n.scenePreview) URL.revokeObjectURL(n.scenePreview);
    setNodes((prev) => prev.filter((x) => x.id !== n.id));
    removeLink(n.id);
    setSelected((cur) => (cur === n.id ? null : cur));
    notifyUndo(`Đã xóa “${label}”`);
  };


  const importInputRef = useRef<HTMLInputElement | null>(null);
  /** Import từ ảnh đồ: mat_N = khuôn mặt (tối đa 3), set-X_N = bộ đồ (lấy ảnh N nhỏ nhất), nen_N bỏ qua. */
  const importFiles = (list: FileList | null) => {
    if (!list || busy) return;
    const picked = Array.from(list).slice(0, 60);
    const bad = picked.find((f) => !MIMES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) { setMessage('Chỉ nhận PNG, JPEG, WebP tối đa 10MB mỗi ảnh.'); return; }
    const faces: Array<{ n: number; file: File }> = [];
    const sets = new Map<string, { n: number; file: File }>();
    for (const f of picked) {
      const m = /^(mat|set-[^_]+)_(\d+)$/i.exec(f.name.replace(/\.[^.]+$/, ''));
      if (!m) continue;
      const n = Number(m[2]);
      if (m[1].toLowerCase() === 'mat') faces.push({ n, file: f });
      else {
        const cur = sets.get(m[1]);
        if (!cur || n < cur.n) sets.set(m[1], { n, file: f });
      }
    }
    if (!faces.length && !sets.size) {
      setMessage('Không nhận ra tên ảnh. Dùng mat_1.jpg (khuôn mặt) hoặc set-A_1.jpg (bộ đồ).');
      return;
    }
    setMessage(null);
    faces.sort((a, b) => a.n - b.n);
    const faceFiles = faces.slice(0, MAX_FACES).map((x) => x.file);
    const outfitCount = nodes.filter((n) => n.kind === 'outfit').length;
    const setKeys = [...sets.keys()].sort();
    const chosen = setKeys.slice(0, Math.max(0, MAX_LOOKS - outfitCount));
    const skipped = setKeys.length - chosen.length;

    const newNodes: FlowNode[] = [];
    const newLinks: string[] = [];
    const existingFaces = nodes.find((n) => n.kind === 'faces');
    if (faceFiles.length) {
      const previews = faceFiles.map((f) => URL.createObjectURL(f));
      if (existingFaces) {
        setNodes((prev) => prev.map((n) => (n.id === existingFaces.id ? { ...n, files: faceFiles, previews } : n)));
      } else {
        const id = `faces-${idSeq.current++}`;
        newNodes.push({ id, kind: 'faces', x: 40, y: 60, files: faceFiles, previews });
        newLinks.push(id);
      }
    }
    chosen.forEach((key, i) => {
      const id = `outfit-${idSeq.current++}`;
      const file = sets.get(key)!.file;
      newNodes.push({
        id, kind: 'outfit', x: 340, y: 60 + ((outfitCount + i) % 4) * 240,
        outfit: `Bộ ${key.replace(/^set-/i, '')}`, refFile: file, refPreview: URL.createObjectURL(file),
      });
      newLinks.push(id);
    });
    if (newNodes.length) {
      setNodes((prev) => [...prev, ...newNodes]);
      setLinks((prev) => [...prev, ...newLinks]);
    }
    setMessage(
      `Đã import ${faceFiles.length} ảnh khuôn mặt và ${chosen.length} bộ đồ.` +
      (skipped ? ` Bỏ ${skipped} bộ vì quá ${MAX_LOOKS} bộ.` : '') +
      ' Ảnh nền (nen_*) và tên không khớp được bỏ qua.',
    );
  };

  const addNode = (kind: CanvasKind) => {
    const id = `${kind}-${idSeq.current++}`;
    setNodes((prev) => {
      if (kind === 'video') {
        return [...prev, { id, kind, x: genNode.x + GEN_W + 80, y: genNode.y, duration: '5s', resolution: '720p', motion: '' }];
      }
      if (kind === 'prompt') {
        const k = prev.filter((n) => n.kind === 'prompt').length;
        return [...prev, { id, kind, x: genNode.x + GEN_W + 80, y: genNode.y + 700 + k * 260, promptText: '', promptMode: 'image' }];
      }
      if (kind === 'sheet') {
        const k = prev.filter((n) => n.kind === 'sheet').length;
        return [...prev, { id, kind, x: genNode.x + GEN_W + 80, y: genNode.y + 200 + k * 300, cols: 0, width: 2048, labels: true }];
      }
      if (kind === 'frame') {
        const k = prev.filter((n) => n.kind === 'frame').length;
        return [...prev, { id, kind, x: 60 + k * 40, y: 60 + k * 40, title: 'Nhóm', tint: '#8AA0B8', w: 900, h: 640 }];
      }
      if (kind === 'voice') {
        const k = prev.filter((n) => n.kind === 'voice').length;
        return [...prev, { id, kind, x: genNode.x + GEN_W + 80, y: genNode.y + 420 + k * 260, text: '', voiceId: '' }];
      }
      const lowest = Math.max(...prev.filter((n) => n.kind !== 'generator').map((n) => n.y), 0);
      if (kind === 'outfit') {
        const col = prev.filter((n) => n.kind === 'outfit').length;
        return [...prev, { id, kind, x: 340, y: 60 + (col % 4) * 240, outfit: '' }];
      }
      const y = lowest + 240;
      if (kind === 'faces') return [...prev, { id, kind, x: 40, y, files: [], previews: [] }];
      if (kind === 'char') return [...prev, { id, kind, x: 40, y, views: 'front-side' }];
      if (kind === 'face') return [...prev, { id, kind, x: 40, y, grid: 6 }];
      if (kind === 'scene') return [...prev, { id, kind, x: 40, y, scene: '' }];
      return [...prev, { id, kind, x: 40, y, aspect: '9:16' }];
    });
    if (kind !== 'video' && kind !== 'sheet' && kind !== 'frame' && kind !== 'voice') setLinks((prev) => [...prev, id]);
    setMenuOpen(false);
  };

  const pickScene = (list: FileList | null, id: string) => {
    const f = list?.[0];
    if (!f) return;
    if (!MIMES.includes(f.type) || f.size > MAX_BYTES) {
      setMessage('Chỉ nhận PNG, JPEG, WebP tối đa 10MB.');
      return;
    }
    setMessage(null);
    const old = nodes.find((n) => n.id === id)?.scenePreview;
    if (old) URL.revokeObjectURL(old);
    patchNode(id, { sceneFile: f, scenePreview: URL.createObjectURL(f) });
  };

  const clearScenePhoto = (id: string) => {
    const old = nodes.find((n) => n.id === id)?.scenePreview;
    if (old) URL.revokeObjectURL(old);
    patchNode(id, { sceneFile: undefined, scenePreview: undefined });
  };

  const pickFaces = (list: FileList | null, id: string) => {
    if (!list) return;
    const picked = Array.from(list).slice(0, MAX_FACES);
    const bad = picked.find((f) => !MIMES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) {
      setMessage('Chỉ nhận PNG, JPEG, WebP tối đa 10MB mỗi ảnh.');
      return;
    }
    setMessage(null);
    const old = nodes.find((n) => n.id === id)?.previews ?? [];
    old.forEach((u) => URL.revokeObjectURL(u));
    patchNode(id, { files: picked, previews: picked.map((f) => URL.createObjectURL(f)) });
  };

  /* ── Chạy lookbook ── */

  const poll = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    const stop = () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
    };
    const tick = async () => {
      // Tab đang ẩn: bỏ qua lượt này, sẽ kiểm tra ngay khi người dùng quay lại
      if (typeof document !== 'undefined' && document.hidden) return;
      let res: Response;
      try {
        res = await fetch(`/api/lookbooks/${id}`, { cache: 'no-store' });
      } catch {
        setOffline(true); // mất mạng: giữ nguyên trạng thái, thử lại ở lượt sau
        return;
      }
      setOffline(false);
      if (res.status === 404) {
        stop();
        setJobId(null);
        setStatus('idle');
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items || []);
      setRequeued(Boolean(data.requeued));
      setAttempts(typeof data.attempts === 'number' ? data.attempts : 0);
      if (data.status === 'done' || data.status === 'failed' || data.status === 'refunded') {
        setStatus(data.status === 'done' ? 'done' : 'failed');
        setMessage(data.status === 'done' ? null : (data.error || 'Lookbook lỗi, token đã được hoàn.'));
        setRequeued(false);
        stop();
      } else {
        setStatus(data.status === 'running' ? 'running' : 'queued');
      }
    };
    void tick();
    pollRef.current = setInterval(tick, 4000);
  };

  // Quay lại tab: cập nhật ngay thay vì đợi lượt poll kế tiếp
  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && jobId && pollRef.current) poll(jobId);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [jobId]);

  // Khôi phục bố cục theo tài khoản từ máy chủ, và tiếp tục theo dõi job đang chạy (ảnh khuôn mặt phải chọn lại)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/layouts/lookbook', { cache: 'no-store' });
        const body = res.ok ? ((await res.json()) as { layout: null | {
          nodes?: Omit<FlowNode, 'files' | 'previews'>[];
          links?: string[];
          view?: { x: number; y: number; z: number };
          jobId?: string | null;
          multiAngle?: boolean;
        } }) : null;
        const s = body?.layout;
        if (!cancelled && s) {
          if (Array.isArray(s.nodes) && s.nodes.some((n) => n.id === GEN_ID)) {
            setNodes(s.nodes.map((n) => ({ ...n, files: [], previews: [] })));
            setLinks(Array.isArray(s.links) ? s.links : []);
          }
          if (s.view && typeof s.view.z === 'number') setView(s.view);
          if (typeof s.multiAngle === 'boolean') setMultiAngle(s.multiAngle);
          if (typeof s.jobId === 'string' && s.jobId) {
            setJobId(s.jobId);
            setStatus('queued');
            poll(s.jobId);
          }
        }
      } catch {
        /* mất mạng hoặc dữ liệu hỏng: dùng bố cục mặc định */
      }
      if (!cancelled) setHydrated(true);
    })();
    return () => { cancelled = true; };
  }, []);

  /** Dừng theo dõi job đang chạy trên canvas (job vẫn còn trên máy chủ, chỉ không hiển thị nữa). */
  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };

  /** Xóa kết quả và job đang gắn với canvas, giữ nguyên các node và cách nối. */
  const clearResults = () => {
    stopPolling();
    setItems([]);
    setJobId(null);
    setStatus('idle');
    setRequeued(false);
    setAttempts(0);
    setOffline(false);
    setMessage(null);
    setPreview(null);
    setClearOpen(false);
  };

  /**
   * Xóa toàn bộ lookbook: đưa canvas về mẫu mặc định, bỏ kết quả và job đang gắn.
   * Lưu ngay lên máy chủ (không chờ debounce) để bản lưu cũ bị ghi đè và không xung đột giữa các lần mở.
   * Có thể hoàn tác bằng Ctrl+Z (chỉ khôi phục node và nối, không khôi phục kết quả).
   */
  const clearAll = () => {
    stopPolling();
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    pushHistory();
    setNodes(INITIAL_NODES);
    setLinks(INITIAL_LINKS);
    setView(DEFAULT_VIEW);
    setItems([]);
    setJobId(null);
    setStatus('idle');
    setRequeued(false);
    setAttempts(0);
    setOffline(false);
    setMultiAngle(false);
    setMessage(null);
    setSelected(null);
    setPreview(null);
    setClearOpen(false);
    fetch('/api/layouts/lookbook', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        layout: { nodes: INITIAL_NODES, links: INITIAL_LINKS, view: DEFAULT_VIEW, jobId: null, multiAngle: false },
      }),
    }).catch(() => { /* mất mạng: lần thay đổi sau sẽ lưu lại */ });
    notifyUndo('Đã xóa toàn bộ lookbook');
  };

  const run = async () => {
    setMessage(null);
    if (!facesNode) { setMessage('Nối node "Ảnh khuôn mặt" vào Lookbook.'); return; }
    const files = facesFiles;
    if (files.length < 1) { setMessage('Thêm ít nhất 1 ảnh khuôn mặt.'); return; }
    if (outfits.length < 1) { setMessage('Nối ít nhất 1 node "Trang phục" có nội dung.'); return; }
    if (outfits.length > MAX_LOOKS) { setMessage(`Tối đa ${MAX_LOOKS} bộ đồ mỗi lookbook.`); return; }
    if (!graph) return;
    if (tooMany) { setMessage(`Tối đa ${LOOKBOOK_MAX_GENERATIONS} ảnh mỗi lookbook. Giảm bớt bảng hoặc bộ đồ.`); return; }
    if (tooManyVideos) { setMessage(`Tối đa ${LOOKBOOK_MAX_VIDEO_CLIPS} video mỗi lookbook. Giảm bớt bộ đồ.`); return; }

    try {
      setStatus('uploading');
      setItems([]);
      setJobId(null);
      setRequeued(false);
      setAttempts(0);
      const prep = await fetch('/api/uploads/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: files.map((f) => ({ mime: f.type, size: f.size })) }),
      });
      const prepData = await prep.json();
      if (!prep.ok) throw new Error(prepData?.error?.message || 'Không chuẩn bị được tải ảnh');

      const supabase = createSupabaseBrowserClient();
      const paths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const { path, token } = prepData.uploads[i];
        const { error } = await supabase.storage.from(REFERENCE_BUCKET).uploadToSignedUrl(path, token, files[i]);
        if (error) throw new Error('Tải ảnh lên thất bại. Thử lại.');
        paths.push(path);
      }

      const refPairs = outfitPairs.filter((p) => p.file);
      const sceneFile = sceneNode?.sceneFile ?? null;
      // Ảnh trang phục và ảnh bối cảnh dùng chung một lần xin link tải; ảnh bối cảnh đứng cuối.
      const refFiles: File[] = [...refPairs.map((p) => p.file!), ...(sceneFile ? [sceneFile] : [])];
      const allRefPaths: string[] = [];
      if (refFiles.length) {
        const prep2 = await fetch('/api/uploads/reference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files: refFiles.map((f) => ({ mime: f.type, size: f.size })) }),
        });
        const prep2Data = await prep2.json();
        if (!prep2.ok) throw new Error(prep2Data?.error?.message || 'Không chuẩn bị được tải ảnh trang phục');
        for (let i = 0; i < refFiles.length; i++) {
          const { path, token } = prep2Data.uploads[i];
          const { error } = await supabase.storage.from(REFERENCE_BUCKET).uploadToSignedUrl(path, token, refFiles[i]);
          if (error) throw new Error('Tải ảnh trang phục lên thất bại. Thử lại.');
          allRefPaths.push(path);
        }
      }
      const outfitRefPaths = allRefPaths.slice(0, refPairs.length);
      const scenePath = sceneFile ? allRefPaths[refPairs.length] : null;
      let k = 0;
      const refs = outfitPairs.map((p) => (p.file ? outfitRefPaths[k++] : null));
      const graphWithRefs = buildGraph(refs, scenePath);
      if (!graphWithRefs) throw new Error('Không dựng được graph lookbook');

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'image',
          prompt: `Lookbook ${outfits.length} bộ đồ`,
          aspectRatio: aspect,
          lookbook: { graph: graphWithRefs, faces: paths, outfitRefs: allRefPaths, aspectRatio: aspect },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || 'Không tạo được lookbook');
      setJobId(data.job.id);
      setStatus('queued');
      poll(data.job.id);
    } catch (e) {
      setStatus('failed');
      setMessage(e instanceof Error ? e.message : 'Lỗi không xác định');
    }
  };

  useEffect(() => {
    keyActions.current = {
      del: () => {
        const n = nodes.find((x) => x.id === selected);
        if (n) removeNode(n);
      },
      run: () => { if (!busy) void run(); },
      undo: () => undoLast(),
    };
  });

  /* ── Vẽ đường nối ── */

  const sourceOf = (n: FlowNode) => ({ x: n.x + NODE_W, y: n.y + OUT_Y });
  const genInput = (kind: InputKind) => ({ x: genNode.x, y: genNode.y + IN_Y[kind] });

  const edges = linked.map((n) => {
    const s = sourceOf(n);
    const t = genInput(n.kind as InputKind);
    return { id: n.id, kind: n.kind, d: edgePath(s.x, s.y, t.x, t.y) };
  });
  // Node video nối cố định từ đầu ra của Lookbook (không gỡ được bằng cách nhấp)
  const postEdgePaths = [...videoNodes, ...sheetNodes].map((v) => ({ id: v.id, d: edgePath(genNode.x + GEN_W, genNode.y + OUT_Y, v.x, v.y + OUT_Y), kind: v.kind }));

  const pendingNode = pending ? nodes.find((n) => n.id === pending.from) : null;
  const pendingPath = pending && pendingNode
    ? edgePath(sourceOf(pendingNode).x, sourceOf(pendingNode).y, pending.x, pending.y)
    : null;

  /* ── Tiến độ ── */

  const itemSummary = summarizeItems(items);
  const finished = status === 'done' || status === 'failed';
  const expected = expectedItemCount({ generations, sheets: sheetNodes.length, videoClips, items }) || items.length;
  const percent = progressPercent({ settled: itemSummary.settled, expected, finished });
  const waiting = waitingNotice({ status, requeued, attempts });
  const doneNote = status === 'done' ? finishSummary(itemSummary) : null;

  /* ── Bảng kết quả trên canvas: cột bên phải, sau cột node Tạo video và Bảng tổng ── */
  /* ── Gắn kết quả vào đúng node tạo ra nó (hiện ngay trên node). Mỗi kết quả chỉ gắn một lần. ── */
  const inlineByNode = new Map<string, Item[]>();
  const claimed = new Set<string>();
  const claim = (nodeId: string, pick: (it: Item) => boolean) => {
    const got = items.filter((it) => !claimed.has(it.id) && pick(it));
    got.forEach((it) => claimed.add(it.id));
    inlineByNode.set(nodeId, got);
  };
  // Id trong graph: char-N, face-N, video-N theo thứ tự node (khớp buildGraph)
  charNodes.forEach((n, i) => claim(n.id, (it) => it.kind === 'sheet' && it.nodeId === `char-${i + 1}`));
  faceNodes.forEach((n, i) => claim(n.id, (it) => it.kind === 'face' && it.nodeId === `face-${i + 1}`));
  // Flat-lay: khớp theo nội dung trang phục của node
  outfitNodes.forEach((n) => claim(n.id, (it) => it.kind === 'flat' && (it.outfit ?? '').trim() === (n.outfit ?? '').trim()));
  videoNodes.forEach((n, i) => claim(n.id, (it) => it.kind === 'video' && it.nodeId === `video-${i + 1}`));
  // Kết quả không khớp node nào (ví dụ đã sửa trang phục sau khi chạy) vẫn hiện ở bảng chung
  const resultGroups = groupResults(items.filter((it) => !claimed.has(it.id)));
  const boardX = genNode.x + GEN_W + 80 + NODE_W + 70;
  const boardPlacements = layoutBoards(resultGroups, boardX, genNode.y);
  // Bảng Video nhận dữ liệu từ các node Tạo video (cổng ra bên phải), các bảng khác từ Lookbook
  const boardEdges = boardPlacements.flatMap((b) => {
    if (b.key === 'video' && videoNodes.length > 0) {
      return videoNodes.map((v) => ({ key: `${b.key}-${v.id}`, kind: 'video' as Kind, d: edgePath(v.x + NODE_W, v.y + OUT_Y, b.x, b.y + 17) }));
    }
    return [{ key: b.key, kind: 'generator' as Kind, d: edgePath(genNode.x + GEN_W, genNode.y + OUT_Y, b.x, b.y + 17) }];
  });
  const focusResults = () => {
    const el = rootRef.current;
    if (!el || boardPlacements.length === 0) return;
    const z = clamp(Math.min(1, (el.clientWidth - 120) / (BOARD_W + 80)), ZOOM_MIN, ZOOM_MAX);
    setView({ z, x: el.clientWidth / 2 - (boardX + BOARD_W / 2) * z, y: 70 - genNode.y * z });
  };
  const stepIndex =
    status === 'uploading' ? 0 : status === 'queued' ? 1 : status === 'running' ? 2 : status === 'done' || status === 'failed' ? 3 : -1;

  const menuItems: Array<{ kind: CanvasKind; disabled: boolean; hint: string }> = [
    { kind: 'faces', disabled: false, hint: 'Ảnh gốc, 1–3 ảnh' },
    { kind: 'char', disabled: false, hint: 'Bảng toàn thân nhiều góc' },
    { kind: 'face', disabled: false, hint: 'Lưới chân dung nhiều góc' },
    { kind: 'outfit', disabled: outfitCount >= MAX_LOOKS, hint: 'Mỗi dòng 1 bộ đồ' },
    { kind: 'settings', disabled: false, hint: 'Tỉ lệ khung' },
    { kind: 'scene', disabled: false, hint: 'Địa điểm: chữ mô tả và ảnh tham chiếu' },
    { kind: 'video', disabled: false, hint: 'Video cho mỗi look, lấy từ Lookbook' },
    { kind: 'prompt', disabled: false, hint: 'Mô tả ý tưởng, tạo ảnh hoặc video ngay tại node' },
    { kind: 'voice', disabled: false, hint: 'Đọc văn bản tiếng Việt, tải WAV' },
    { kind: 'sheet', disabled: false, hint: 'Ghép các look thành một ảnh lưới' },
    { kind: 'frame', disabled: false, hint: 'Khung bao quanh một nhóm node' },
  ];

  /* ── Giao diện ── */

  return (
    <div
      ref={rootRef}
      onPointerDown={onRootPointerDown}
      onPointerMove={onRootPointerMove}
      onPointerUp={onRootPointerUp}
      onPointerCancel={onRootPointerUp}
      className="relative h-[calc(100vh-68px)] min-h-[640px] overflow-hidden text-[#F8FAFC] touch-none select-none"
      style={{
        background:
          'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.12) 1px, transparent 0) 0 0 / 24px 24px, #0A1020',
      }}
    >
      {/* Thanh công cụ */}
      <div data-ui className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111A2D]/90 backdrop-blur border border-[#26324D]">
          <Sparkles className="w-4 h-4 text-[#34D399]" />
          <h1 className="text-sm font-bold">Lookbook</h1>
          <span className="text-[11px] text-[#64748B]">· canvas</span>
        </div>

        <button
          type="button"
          onClick={() => setMultiAngle((v) => !v)}
          disabled={busy}
          title="Bật: bảng nhân vật gồm trước, sau, bên; ảnh look gồm trước và sau"
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium backdrop-blur border transition disabled:opacity-40 ${multiAngle ? 'bg-[#34D399]/15 border-[#34D399] text-[#34D399]' : 'bg-[#111A2D]/90 border-[#26324D] hover:bg-[#162238]'}`}
        >
          {multiAngle ? '✓ ' : ''}Nhiều góc quay
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => importInputRef.current?.click()}
          title="mat_N = khuôn mặt, set-X_N = bộ đồ (ảnh N nhỏ nhất của mỗi bộ), nen_N bỏ qua"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#111A2D]/90 backdrop-blur border border-[#26324D] hover:bg-[#162238] transition disabled:opacity-40"
        >
          📥 Import ảnh đồ
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          hidden
          onChange={(e) => { importFiles(e.target.files); e.target.value = ''; }}
        />

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            disabled={busy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#111A2D]/90 backdrop-blur border border-[#26324D] hover:border-[#34D399] hover:bg-[#162238] transition disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm node <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>
          {menuOpen && (
            <div className="absolute top-full mt-2 left-0 w-64 rounded-xl bg-[#111A2D] border border-[#26324D] shadow-2xl shadow-black/60 p-1.5 z-30">
              {menuItems.map((m) => {
                const meta = KIND_META[m.kind];
                const Icon = meta.icon;
                return (
                  <button
                    key={m.kind}
                    type="button"
                    disabled={m.disabled}
                    onClick={() => addNode(m.kind)}
                    className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-[#1A2540] disabled:opacity-35 disabled:hover:bg-transparent"
                  >
                    <span className="grid place-items-center w-7 h-7 rounded-md" style={{ background: `${meta.color}22`, color: meta.color }}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-xs font-semibold">{meta.label}</span>
                      <span className="block text-[11px] text-[#64748B]">{m.hint}</span>
                    </span>
                    {m.disabled && <Check className="w-3.5 h-3.5 text-[#64748B]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setClearOpen((v) => !v)}
            disabled={busy}
            title={busy ? 'Chờ lookbook đang chạy xong rồi mới xóa' : 'Xóa kết quả hoặc xóa toàn bộ lookbook'}
            aria-expanded={clearOpen}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs bg-[#111A2D]/90 backdrop-blur border border-[#26324D] hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/40 transition disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" /> Xóa
            <ChevronDown className={`w-3 h-3 transition-transform ${clearOpen ? 'rotate-180' : ''}`} />
          </button>
          {clearOpen && (
            <div className="absolute left-0 top-full mt-2 w-64 rounded-xl bg-[#111A2D] border border-[#26324D] shadow-2xl shadow-black/50 p-1.5 space-y-1">
              <button
                type="button"
                onClick={clearResults}
                className="w-full text-left rounded-lg px-3 py-2 hover:bg-[#162238]"
              >
                <span className="block text-xs font-semibold">Xóa kết quả</span>
                <span className="block text-[11px] text-[#64748B]">Bỏ ảnh và video đã tạo, giữ nguyên node và cách nối</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ lookbook và dựng lại từ mẫu mặc định? Kết quả đã tạo sẽ không còn hiển thị trên canvas.')) clearAll();
                }}
                className="w-full text-left rounded-lg px-3 py-2 hover:bg-red-500/10"
              >
                <span className="block text-xs font-semibold text-red-300">Xóa toàn bộ và dựng lại</span>
                <span className="block text-[11px] text-[#64748B]">Về mẫu mặc định, xóa node, kết quả và bản lưu cũ</span>
              </button>
              <button
                type="button"
                onClick={() => setClearOpen(false)}
                className="w-full rounded-lg px-3 py-1.5 text-[11px] text-[#64748B] hover:text-[#CBD5E1]"
              >
                Hủy
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            pushHistory();
            setNodes(INITIAL_NODES);
            setLinks(INITIAL_LINKS);
            setView(DEFAULT_VIEW);
            setMessage(null);
            setSelected(null);
            notifyUndo('Đã đặt lại mẫu mặc định');
          }}
          disabled={busy}
          title="Đặt lại về mẫu mặc định (có thể hoàn tác bằng Ctrl+Z)"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs bg-[#111A2D]/90 backdrop-blur border border-[#26324D] hover:bg-[#162238] transition disabled:opacity-40"
        >
          <ImagePlus className="w-3.5 h-3.5" /> Mẫu mặc định
        </button>
      </div>

      {undoNotice && (
        <div
          role="status"
          aria-live="polite"
          className="absolute left-1/2 bottom-5 -translate-x-1/2 z-30 flex items-center gap-3 pl-4 pr-2 py-2 rounded-full bg-[#1E293B] border border-[#334155] shadow-2xl shadow-black/50 text-sm"
        >
          <span className="text-[#E2E8F0] whitespace-nowrap">{undoNotice}</span>
          <button
            type="button"
            onClick={undoLast}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34D399]/15 text-[#34D399] hover:bg-[#34D399]/25 text-xs font-semibold"
          >
            <Undo2 className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={() => setUndoNotice(null)}
            className="p-1 rounded-full text-[#64748B] hover:text-[#E2E8F0]"
            aria-label="Đóng thông báo"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lớp nội dung có zoom/pan */}
      <div
        className="absolute left-0 top-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`, transformOrigin: '0 0' }}
      >
        <svg className="absolute left-0 top-0 overflow-visible" width={1} height={1}>
          {edges.map((e) => (
            <g key={e.id}>
              <FlowLine d={e.d} color={KIND_META[e.kind].color} flowing={busy} />
              <path
                data-ui
                d={e.d}
                fill="none"
                stroke="transparent"
                strokeWidth={14}
                pointerEvents="stroke"
                className="cursor-pointer"
                onClick={() => removeLink(e.id)}
              >
                <title>Nhấp để gỡ nối</title>
              </path>
            </g>
          ))}
          {postEdgePaths.map((e) => (
            <FlowLine key={`post-${e.id}`} d={e.d} color={KIND_META[e.kind].color} flowing={busy} />
          ))}
          {boardEdges.map((e) => (
            <FlowLine
              key={`board-${e.key}`}
              d={e.d}
              color={KIND_META[e.kind].color}
              width={2}
              dashed={!busy}
              flowing={busy}
              opacity={0.75}
            />
          ))}
          {pendingPath && (
            <path d={pendingPath} fill="none" stroke="#94A3B8" strokeWidth={2} strokeDasharray="6 5" pointerEvents="none" />
          )}
        </svg>

        {[...nodes.filter((n) => n.kind === 'frame'), ...nodes.filter((n) => n.kind !== 'frame')].map((n) => {
          if (n.kind === 'faces') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Ảnh khuôn mặt"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3">
                  <label className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#334155] py-4 text-center ${busy ? 'opacity-50' : 'hover:border-[#FF9F1C] cursor-pointer'}`}>
                    <ImagePlus className="w-5 h-5 text-[#FF9F1C]" />
                    <span className="text-xs text-[#CBD5E1]">Chọn 1–3 ảnh khuôn mặt</span>
                    <span className="text-[10px] text-[#64748B]">PNG, JPEG, WebP · tối đa 10MB</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      disabled={busy}
                      onChange={(e) => pickFaces(e.target.files, n.id)}
                      className="sr-only"
                    />
                  </label>
                  {(n.previews ?? []).length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5 mt-2.5">
                      {(n.previews ?? []).map((src, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={src} src={src} alt={`Khuôn mặt ${i + 1}`} className="aspect-square w-full object-cover rounded-md ring-1 ring-[#26324D]" />
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-[#64748B] mt-2">Ảnh rõ nhất đặt đầu tiên.</p>
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'char') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Bảng nhân vật"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3 space-y-2">
                  <Caption>Góc hiển thị</Caption>
                  <Segmented
                    disabled={busy}
                    value={n.views ?? 'front-side'}
                    onChange={(v) => patchNode(n.id, { views: v as FlowNode['views'] })}
                    options={[
                      { value: 'front-side', label: 'Trước + bên' },
                      { value: 'front-back-side', label: 'Trước + sau + bên' },
                    ]}
                    color={KIND_META.char.color}
                  />
                  <p className="text-[10px] text-[#64748B]">Toàn thân, nền trắng. Dùng làm danh tính cho mọi look.</p>
                </div>
                <InlineResults items={inlineByNode.get(n.id) ?? []} onOpen={(it) => setPreview(it)} />
              </NodeShell>
            );
          }

          if (n.kind === 'face') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Bảng góc mặt"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3 space-y-2">
                  <Caption>Số ô trong lưới</Caption>
                  <Segmented
                    disabled={busy}
                    value={String(n.grid ?? 6)}
                    onChange={(v) => patchNode(n.id, { grid: Number(v) as 4 | 6 | 9 })}
                    options={[
                      { value: '4', label: '4 ô' },
                      { value: '6', label: '6 ô' },
                      { value: '9', label: '9 ô' },
                    ]}
                    color={KIND_META.face.color}
                  />
                  <p className="text-[10px] text-[#64748B]">Chân dung cận mặt nhiều góc, giữ cùng khuôn mặt.</p>
                </div>
                <InlineResults items={inlineByNode.get(n.id) ?? []} onOpen={(it) => setPreview(it)} />
              </NodeShell>
            );
          }

          if (n.kind === 'outfit') {
            const idx = allOutfitNodes.findIndex((o) => o.id === n.id) + 1;
            return (
              <NodeShell
                key={n.id}
                node={n}
                title={`Trang phục ${idx}`}
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3">
                  {n.refPreview && (
                    <img src={n.refPreview} alt="" className="w-full h-20 object-cover rounded-lg mb-2 border border-[#26324D]" />
                  )}
                  <textarea
                    value={n.outfit ?? ''}
                    maxLength={200}
                    disabled={busy}
                    onChange={(e) => patchNode(n.id, { outfit: e.target.value })}
                    placeholder="cream tweed blazer, A-line skirt, Mary Jane shoes"
                    className="w-full h-24 resize-none select-text rounded-lg bg-[#0A1020] border border-[#26324D] p-2.5 text-xs leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/20"
                  />
                  <div className="flex justify-between text-[10px] text-[#64748B] mt-1.5">
                    <span>Tiếng Anh, cụ thể càng tốt</span>
                    <span>{(n.outfit ?? '').length}/200</span>
                  </div>
                </div>
                <InlineResults items={inlineByNode.get(n.id) ?? []} onOpen={(it) => setPreview(it)} />
              </NodeShell>
            );
          }

          if (n.kind === 'settings') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Cấu hình"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3 space-y-2">
                  <Caption>Tỉ lệ khung</Caption>
                  <Segmented
                    disabled={busy}
                    value={n.aspect ?? '9:16'}
                    onChange={(v) => patchNode(n.id, { aspect: v as Ratio })}
                    options={(Object.keys(RATIO_LABEL) as Ratio[]).map((r) => ({ value: r, label: r }))}
                    color={KIND_META.settings.color}
                  />
                  <p className="text-[10px] text-[#64748B]">{RATIO_LABEL[n.aspect ?? '9:16']}</p>
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'prompt') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Prompt"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onDelete={() => removeNode(n)}
              >
                <PromptBody node={n} onPatch={(patch) => patchNode(n.id, patch)} onOpen={(it) => setPreview(it)} />
              </NodeShell>
            );
          }

          if (n.kind === 'voice') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Giọng VieNeu"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onDelete={() => removeNode(n)}
              >
                <VoiceNodeBody text={n.text ?? ''} voiceId={n.voiceId ?? ''} onChange={(patch) => patchNode(n.id, patch)} />
              </NodeShell>
            );
          }

          if (n.kind === 'scene') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Bối cảnh"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3 space-y-2">
                  {n.scenePreview && (
                    <img src={n.scenePreview} alt="" className="w-full h-24 object-cover rounded-lg border border-[#26324D]" />
                  )}
                  <textarea
                    value={n.scene ?? ''}
                    maxLength={160}
                    disabled={busy}
                    onChange={(e) => patchNode(n.id, { scene: e.target.value })}
                    placeholder="riverside park at dusk, city bridge in the background, soft golden light"
                    className="w-full h-20 resize-none select-text rounded-lg bg-[#0A1020] border border-[#26324D] p-2.5 text-xs leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#FB923C] focus:ring-2 focus:ring-[#FB923C]/20"
                  />
                  <div className="flex items-center gap-2">
                    <label className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#334155] py-1.5 text-[11px] text-[#CBD5E1] ${busy ? 'opacity-50' : 'hover:border-[#FB923C] cursor-pointer'}`}>
                      <ImagePlus className="w-3.5 h-3.5" />
                      {n.sceneFile ? 'Đổi ảnh địa điểm' : 'Thêm ảnh địa điểm'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        disabled={busy}
                        onChange={(e) => { pickScene(e.target.files, n.id); e.target.value = ''; }}
                      />
                    </label>
                    {n.sceneFile && (
                      <button type="button" disabled={busy} onClick={() => clearScenePhoto(n.id)} className="p-1.5 rounded-lg border border-[#26324D] text-[#94A3B8] hover:text-[#F87171] disabled:opacity-40" aria-label="Bỏ ảnh địa điểm">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex justify-between text-[10px] text-[#64748B]">
                    <span>{n.sceneFile ? 'Ảnh dùng làm nền chung cho mọi look' : 'Chữ tiếng Anh, ảnh là tuỳ chọn'}</span>
                    <span>{(n.scene ?? '').length}/160</span>
                  </div>
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'frame') {
            const tint = n.tint ?? '#8AA0B8';
            return (
              <div
                key={n.id}
                data-node-id={n.id}
                className="absolute rounded-2xl border-2 border-dashed"
                style={{ left: n.x, top: n.y, width: n.w ?? 900, height: n.h ?? 640, borderColor: `${tint}aa`, background: `${tint}12`, pointerEvents: 'none' }}
              >
                <div
                  onPointerDown={(e) => startNodeDrag(e, n)}
                  className="flex items-center gap-2 px-3 py-2 cursor-move select-none"
                  style={{ color: tint, pointerEvents: 'auto' }}
                >
                  <Square className="w-3.5 h-3.5 shrink-0" />
                  <input
                    value={n.title ?? ''}
                    disabled={busy}
                    onChange={(e) => patchNode(n.id, { title: e.target.value.slice(0, 40) })}
                    className="bg-transparent text-xs font-semibold outline-none w-40"
                  />
                  <div className="ml-auto flex items-center gap-1">
                    {[{ l: 'S', w: 600, h: 400 }, { l: 'M', w: 900, h: 640 }, { l: 'L', w: 1200, h: 820 }].map((sz) => (
                      <button
                        key={sz.l}
                        type="button"
                        disabled={busy}
                        onClick={() => patchNode(n.id, { w: sz.w, h: sz.h })}
                        className="px-1.5 py-0.5 rounded text-[10px] border border-current/40 hover:bg-white/10"
                      >
                        {sz.l}
                      </button>
                    ))}
                    <button type="button" onClick={() => removeNode(n)} title="Xóa node (Delete)" aria-label="Xóa node" className="grid place-items-center w-5 h-5 rounded text-[#94A3B8] hover:text-red-300 hover:bg-red-500/10"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            );
          }

          if (n.kind === 'sheet') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Bảng tổng (lưới look)"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3 space-y-2">
                  <Caption>Số cột</Caption>
                  <Segmented
                    disabled={busy}
                    value={String(n.cols ?? 0)}
                    onChange={(v) => patchNode(n.id, { cols: Number(v) })}
                    options={[
                      { value: '0', label: 'Tự động' },
                      { value: '2', label: '2' },
                      { value: '3', label: '3' },
                      { value: '4', label: '4' },
                    ]}
                    color={KIND_META.sheet.color}
                  />
                  <Caption>Chiều rộng</Caption>
                  <Segmented
                    disabled={busy}
                    value={String(n.width ?? 2048)}
                    onChange={(v) => patchNode(n.id, { width: Number(v) })}
                    options={[
                      { value: '1024', label: '1024' },
                      { value: '2048', label: '2048' },
                      { value: '3072', label: '3072' },
                    ]}
                    color={KIND_META.sheet.color}
                  />
                  <label className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={n.labels !== false}
                      onChange={(e) => patchNode(n.id, { labels: e.target.checked })}
                    />
                    In tên look lên ảnh
                  </label>
                  <p className="text-[10px] text-[#64748B]">Ghép các look thành một ảnh PNG. Không tốn token.</p>
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'video') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                title="Tạo video"
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onDelete={busy ? undefined : () => removeNode(n)}
                rightPort
              >
                <div className="p-3 space-y-2">
                  <Caption>Thời lượng</Caption>
                  <Segmented
                    disabled={busy}
                    value={n.duration ?? '5s'}
                    onChange={(v) => patchNode(n.id, { duration: v as VideoDuration })}
                    options={VIDEO_DURATIONS.map((d) => ({ value: d, label: `${parseInt(d, 10)} giây` }))}
                    color={KIND_META.video.color}
                  />
                  <Caption>Chuyển động (tuỳ chọn)</Caption>
                  <textarea
                    value={n.motion ?? ''}
                    maxLength={200}
                    disabled={busy}
                    onChange={(e) => patchNode(n.id, { motion: e.target.value })}
                    placeholder="slow camera push-in, hair moving gently in the breeze"
                    className="w-full h-16 resize-none select-text rounded-lg bg-[#0A1020] border border-[#26324D] p-2.5 text-xs leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#F87171] focus:ring-2 focus:ring-[#F87171]/20"
                  />
                  <p className="text-[10px] text-[#64748B]">
                    {outfits.length > 0 ? `Mỗi look 1 video 720p · ${outfits.length} video` : 'Nối trang phục trước khi chạy'}
                  </p>
                  <p className="text-[10px] leading-relaxed text-[#FCD34D] bg-[#FCD34D]/10 border border-[#FCD34D]/25 rounded-lg px-2 py-1.5">
                    Ghi chú: cần ghép nhiều ảnh thì chọn <b>Wan + Flux</b>. Chỉ từ 1 ảnh thì chọn <b>Pika</b>.
                  </p>
                </div>
                <InlineResults items={inlineByNode.get(n.id) ?? []} onOpen={(it) => setPreview(it)} />
              </NodeShell>
            );
          }

          // Node Lookbook (đích của mọi đường nối)
          const rows: Array<{ kind: CanvasKind; label: string; ok: boolean; detail: string }> = [
            { kind: 'faces', label: 'Ảnh khuôn mặt', ok: facesFiles.length > 0, detail: facesNode ? `${facesFiles.length} ảnh` : 'Chưa nối' },
            { kind: 'char', label: 'Bảng nhân vật', ok: charNodes.length > 0, detail: charNodes.length ? `${charNodes.length} bảng` : 'Tuỳ chọn' },
            { kind: 'face', label: 'Bảng góc mặt', ok: faceNodes.length > 0, detail: faceNodes.length ? `${faceNodes.length} bảng` : 'Tuỳ chọn' },
            { kind: 'outfit', label: 'Trang phục', ok: outfits.length > 0, detail: `${outfits.length} bộ` },
            { kind: 'settings', label: 'Tỉ lệ', ok: true, detail: settingsNode ? RATIO_LABEL[aspect] : `${RATIO_LABEL[aspect]} (mặc định)` },
            { kind: 'scene', label: 'Bối cảnh', ok: Boolean(sceneText || sceneNode?.sceneFile), detail: sceneNode ? (sceneNode.sceneFile ? 'Có ảnh' : sceneText ? 'Chữ' : 'Trống') : 'Tuỳ chọn' },
            { kind: 'video', label: 'Tạo video', ok: videoNodes.length > 0, detail: videoNodes.length ? (outfits.length ? `${videoNodes.length * outfits.length} video` : 'Chưa có look') : 'Tuỳ chọn' },
          ];

          return (
            <div
              key={n.id}
              data-node-id={n.id}
              className={`absolute rounded-2xl bg-[#111A2D] shadow-2xl shadow-black/60 border transition-shadow ${selected === n.id ? 'ring-2 ring-[#34D399]/50' : ''}`}
              style={{ left: n.x, top: n.y, width: GEN_W, borderColor: `${KIND_META.generator.color}66` }}
            >
              <span
                className="absolute -right-[7px] top-[15px] w-3.5 h-3.5 rounded-full ring-2 ring-[#111A2D]"
                style={{ background: KIND_META.generator.color }}
              />
              <div
                onPointerDown={(e) => startNodeDrag(e, n)}
                className="h-10 flex items-center gap-2.5 px-3.5 rounded-t-2xl bg-gradient-to-r from-[#0F2A24] to-[#111A2D] border-b border-[#26324D] cursor-grab active:cursor-grabbing"
              >
                <span className="grid place-items-center w-6 h-6 rounded-md" style={{ background: `${KIND_META.generator.color}26`, color: KIND_META.generator.color }}>
                  <Wand2 className="w-3.5 h-3.5" />
                </span>
                <span className="text-sm font-semibold flex-1">Lookbook</span>
                <StatusPill status={status} />
              </div>

              {rows.map((r) => (
                <div key={r.kind} className="relative h-9 flex items-center justify-between pl-5 pr-3.5 text-xs border-b border-[#1E293B]">
                  <span
                    className="absolute -left-[7px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ring-2 ring-[#111A2D]"
                    style={{ background: r.ok ? KIND_META[r.kind].color : '#334155' }}
                  />
                  <span className="text-[#E2E8F0]">{r.label}</span>
                  <span className={r.ok ? 'text-[#94A3B8]' : 'text-[#64748B]'}>{r.detail}</span>
                </div>
              ))}

              <div className="p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#94A3B8]">
                    {summary || 'Chưa đủ dữ liệu'}
                  </span>
                  <span className="font-semibold text-[#FF9F1C]">{cost} token</span>
                </div>
                {filmCost > 0 && (
                  <p className="text-[11px] text-[#64748B] -mt-1">Dựng phim sau khi xong ảnh: {filmCost} token (trừ khi bấm Dựng phim)</p>
                )}

                {(busy || status === 'done' || status === 'failed') && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                      {STEPS.map((s, i) => (
                        <React.Fragment key={s}>
                          <span className={`whitespace-nowrap ${i <= stepIndex ? 'text-[#34D399]' : ''}`}>{s}</span>
                          {i < STEPS.length - 1 && <span className="flex-1 h-px bg-[#26324D]" />}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#2DD4BF] transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    {busy && <p className="text-[10px] text-[#64748B]">{itemSummary.settled}/{expected} mục</p>}
                    {waiting && (
                      <p className="flex items-start gap-1.5 text-[11px] text-[#FCD34D] leading-snug">
                        <Loader2 className="w-3 h-3 mt-px shrink-0 animate-spin" /> {waiting}
                      </p>
                    )}
                    {offline && busy && (
                      <p className="text-[11px] text-[#94A3B8]">Mất kết nối, đang thử lại. Lookbook vẫn chạy trên máy chủ.</p>
                    )}
                    {doneNote && <p className="text-[11px] text-[#6EE7B7]">{doneNote}</p>}
                    {jobId && <p className="text-[10px] text-[#475569]">Mã tác vụ: {jobId}</p>}
                  </div>
                )}

                {jobId && status === 'done' && <FilmPanel jobId={jobId} hasVideoNode={videoClips > 0} />}

                <button
                  type="button"
                  onClick={run}
                  disabled={busy || tooMany || tooManyVideos}
                  className="btn-primary btn-sm w-full justify-center gap-2 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {status === 'uploading' ? 'Đang tải ảnh…' : busy ? 'Đang tạo…' : 'Chạy lookbook'}
                </button>
                <p className="text-[10px] text-center text-[#64748B]">Chạy lookbook miễn phí · chỉ trừ token cho ảnh và video</p>

                {message && (
                  <p className="flex items-start gap-1.5 text-xs text-[#FBBF24]">
                    <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" /> {message}
                  </p>
                )}

                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={focusResults}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-[#26324D] py-1.5 text-[11px] text-[#CBD5E1] hover:border-[#34D399] hover:text-[#34D399] transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> Xem {itemSummary.ok} kết quả trên canvas
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Bảng kết quả: đầu ra của node Lookbook, hiện dần khi worker tạo xong từng mục */}
        {resultGroups.map((g, i) => {
          const pl = boardPlacements[i];
          return (
            <ResultBoard key={g.key} title={g.title} count={g.items.length} color={KIND_META.generator.color} left={pl.x} top={pl.y} height={pl.h}>
              {g.items.map((it) => (
                <ResultCard key={it.id} item={it} onOpen={() => setPreview(it)} />
              ))}
            </ResultBoard>
          );
        })}
      </div>

      {/* Điều khiển zoom */}
      <div data-ui className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full bg-[#111A2D]/90 backdrop-blur border border-[#26324D] p-1">
        <button type="button" onClick={() => zoomBy(0.85)} className="p-1.5 rounded-full hover:bg-[#1A2540]" aria-label="Thu nhỏ">
          <Minus className="w-4 h-4" />
        </button>
        <span className="w-12 text-center text-xs text-[#94A3B8]">{Math.round(view.z * 100)}%</span>
        <button type="button" onClick={() => zoomBy(1.15)} className="p-1.5 rounded-full hover:bg-[#1A2540]" aria-label="Phóng to">
          <Plus className="w-4 h-4" />
        </button>
        <button type="button" onClick={fitView} className="p-1.5 rounded-full hover:bg-[#1A2540]" aria-label="Vừa khung">
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      <p data-ui className="absolute bottom-3 left-3 z-10 max-w-[70%] text-[11px] text-[#64748B] pointer-events-none">
        Kéo chấm bên phải node sang Lookbook để nối · Chọn node rồi nhấn Delete để xóa · Ctrl/⌘+Enter để chạy · Cuộn để zoom
      </p>

      {/* Xem ảnh phóng to */}
      {preview?.url && (
        <div
          data-ui
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setPreview(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            {preview.kind === 'video' ? (
              <video src={preview.url} controls autoPlay playsInline className="w-full max-h-[80vh] rounded-xl bg-black" />
            ) : (
              <img src={preview.url} alt={labelOf(preview)} className="w-full max-h-[80vh] object-contain rounded-xl" />
            )}
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm text-[#CBD5E1] truncate">{labelOf(preview)}</span>
              <div className="flex items-center gap-2">
                <a href={preview.url} download className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#111A2D] border border-[#26324D] hover:bg-[#1A2540]">
                  <Download className="w-3.5 h-3.5" /> Tải về
                </a>
                <button type="button" onClick={() => setPreview(null)} className="p-1.5 rounded-full bg-[#111A2D] border border-[#26324D] hover:bg-[#1A2540]" aria-label="Đóng">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Thành phần con ───────────────────────── */

function labelOf(it: Item): string {
  if (it.kind === 'sheet') return 'Bảng nhân vật';
  if (it.kind === 'face') return 'Bảng góc mặt';
  if (it.kind === 'video') return `Video · ${it.outfit ?? ''}`;
  if (it.kind === 'flat') return `Flat-lay · ${it.outfit ?? ''}`;
  if (it.kind === 'grid') return 'Bảng tổng (lưới look)';
  return it.outfit ?? 'Look';
}

function ResultCard({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const label = labelOf(item);
  if (item.url) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="group relative block rounded-lg overflow-hidden border border-[#26324D] bg-[#0A1020] text-left hover:border-[#34D399] transition"
      >
        {item.kind === 'video' ? (
          <video src={item.url} muted loop playsInline autoPlay preload="metadata" className="w-full aspect-[3/4] object-cover pointer-events-none" />
        ) : (
          <img src={item.url} alt={label} className="w-full aspect-[3/4] object-cover group-hover:scale-[1.02] transition-transform duration-300" loading="lazy" />
        )}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pb-1.5 pt-6 text-[10px] text-white truncate">
          {label}
        </span>
      </button>
    );
  }
  return (
    <div className="rounded-lg border border-[#3F1D1D] bg-[#1A0F14] p-2.5 aspect-[3/4] flex flex-col">
      <span className="flex items-center gap-1 text-[10px] font-semibold text-[#FCA5A5]">
        <AlertTriangle className="w-3 h-3" /> {item.skipped ? 'Bỏ qua' : 'Lỗi'}
      </span>
      <span className="mt-1 text-[10px] text-[#FECACA] leading-snug line-clamp-4">{item.error ?? 'Node nguồn lỗi'}</span>
      <span className="mt-auto text-[10px] text-[#94A3B8] truncate">{label}</span>
    </div>
  );
}

/**
 * Node Prompt: tạo ảnh hoặc video trực tiếp từ mô tả, không đi qua node Lookbook.
 * Job được theo dõi bằng jobId lưu trên node, nên tải lại trang vẫn tiếp tục theo dõi.
 */
function PromptBody({ node, onPatch, onOpen }: { node: FlowNode; onPatch: (p: Partial<FlowNode>) => void; onOpen: (it: Item) => void }) {
  const mode = node.promptMode ?? 'image';
  const text = node.promptText ?? '';
  const jobId = node.jobId ?? null;
  const [job, setJob] = useState<{ status: string; error: string | null; url: string | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!jobId) { setJob(null); return; }
    let stopped = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`, { cache: 'no-store' });
        if (stopped) return;
        if (!res.ok) {
          setJob({ status: 'failed', error: 'Không tải được tác vụ', url: null });
          return;
        }
        const data = (await res.json()) as { job: { status: string; error?: string | null }; downloadUrl?: string | null };
        if (stopped) return;
        setJob({ status: data.job.status, error: data.job.error ?? null, url: data.downloadUrl ?? null });
        if (['done', 'failed', 'cancelled', 'refunded'].includes(data.job.status)) return;
        timer = window.setTimeout(tick, 4000);
      } catch {
        if (!stopped) timer = window.setTimeout(tick, 6000);
      }
    };
    void tick();
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [jobId]);

  const run = async () => {
    setErr(null);
    const prompt = text.trim();
    if (prompt.length < 10) { setErr('Mô tả cần ít nhất 10 ký tự.'); return; }
    setSending(true);
    try {
      const body = mode === 'image'
        ? { kind: 'image', prompt, aspectRatio: '9:16', imageService: 'flux' }
        : { kind: 'video', prompt, duration: '5s', aspectRatio: '9:16', resolution: '720p', service: 'wan', pipeline: 'text_to_video', referenceImages: [] };
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setErr(data?.error?.message ?? 'Không tạo được tác vụ'); return; }
      onPatch({ jobId: data.job.id });
      setJob({ status: 'queued', error: null, url: null });
    } catch {
      setErr('Mất kết nối, thử lại sau.');
    } finally {
      setSending(false);
    }
  };

  const working = job?.status === 'queued' || job?.status === 'running';
  const statusText = !job ? null
    : working ? (mode === 'video' ? 'Đang tạo video…' : 'Đang tạo ảnh…')
    : job.status === 'done' ? 'Xong'
    : null;

  return (
    <div className="p-3 space-y-2">
      <Caption>Chế độ</Caption>
      <Segmented
        disabled={sending || working}
        value={mode}
        onChange={(v) => onPatch({ promptMode: v as 'image' | 'video' })}
        options={[{ value: 'image', label: 'Tạo ảnh' }, { value: 'video', label: 'Tạo video' }]}
        color={KIND_META.prompt.color}
      />
      <textarea
        value={text}
        maxLength={1000}
        disabled={sending || working}
        onChange={(e) => onPatch({ promptText: e.target.value })}
        placeholder="Mô tả cảnh, nhân vật, ánh sáng, chuyển động…"
        className="w-full h-24 resize-none select-text rounded-lg bg-[#0A1020] border border-[#26324D] p-2.5 text-xs leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#FACC15] focus:ring-2 focus:ring-[#FACC15]/20"
      />
      <button
        type="button"
        onClick={run}
        disabled={sending || working}
        className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0B1220] text-xs font-semibold py-2 disabled:opacity-50"
      >
        {sending || working ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
        {working ? 'Đang tạo…' : 'Tạo ngay'}
      </button>
      {err && <p className="text-[11px] text-[#FCA5A5]">{err}</p>}
      {statusText && <p className="text-[11px] text-[#94A3B8]">{statusText}</p>}
      {job?.status === 'failed' && (
        <p className="text-[11px] text-[#FCA5A5]">{job.error ?? 'Tạo lỗi, token đã được hoàn.'}</p>
      )}
      {job?.status === 'done' && job.url && (
        <button
          type="button"
          onClick={() => onOpen({ id: jobId ?? node.id, nodeId: node.id, kind: mode === 'video' ? 'video' : 'look', outfit: text, url: job.url, error: null, skipped: false })}
          className="block w-full rounded-lg overflow-hidden border border-[#26324D] bg-[#0A1020]"
        >
          {mode === 'video' ? (
            <video src={job.url} muted loop playsInline autoPlay preload="metadata" className="w-full aspect-[3/4] object-cover pointer-events-none" />
          ) : (
            <img src={job.url} alt="" className="w-full aspect-[3/4] object-cover" />
          )}
        </button>
      )}
    </div>
  );
}

/** Kết quả hiện ngay trên node tạo ra nó (ảnh hoặc video). Ô lỗi cũng hiện để biết node nào hỏng. */
function InlineResults({ items, onOpen }: { items: Item[]; onOpen: (it: Item) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="px-3 pb-3 pt-2 grid grid-cols-3 gap-1.5 border-t border-[#26324D]">
      {items.map((it) => (
        <ResultCard key={it.id} item={it} onOpen={() => onOpen(it)} />
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: RunStatus }) {
  const map: Record<RunStatus, { text: string; cls: string }> = {
    idle: { text: 'Sẵn sàng', cls: 'bg-[#1E293B] text-[#94A3B8]' },
    uploading: { text: 'Đang tải ảnh', cls: 'bg-[#1E3A5F] text-[#93C5FD]' },
    queued: { text: 'Đang chờ', cls: 'bg-[#3A2F12] text-[#FCD34D]' },
    running: { text: 'Đang tạo', cls: 'bg-[#0F3A2E] text-[#6EE7B7]' },
    done: { text: 'Hoàn tất', cls: 'bg-[#0F3A2E] text-[#6EE7B7]' },
    failed: { text: 'Lỗi', cls: 'bg-[#3F1D1D] text-[#FCA5A5]' },
  };
  const m = map[status];
  return <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${m.cls}`}>{m.text}</span>;
}

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] uppercase tracking-wider text-[#64748B]">{children}</p>;
}

function Segmented({
  value, options, onChange, disabled, color,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
  disabled?: boolean;
  color: string;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className="py-1.5 px-1 rounded-md text-[11px] border transition-colors disabled:opacity-50"
            style={
              on
                ? { borderColor: color, background: `${color}22`, color: '#F8FAFC' }
                : { borderColor: '#26324D', color: '#94A3B8' }
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function NodeShell({
  node, selected, title, onHeaderDown, onOutDown, onDelete, rightPort, children,
}: {
  node: FlowNode;
  selected: boolean;
  title: string;
  onHeaderDown: (e: React.PointerEvent) => void;
  onOutDown?: (e: React.PointerEvent) => void;
  onDelete?: () => void;
  /** Cổng ra bên phải: node nguồn của dữ liệu (ví dụ Tạo video → bảng Video) */
  rightPort?: boolean;
  children: React.ReactNode;
}) {
  const meta = KIND_META[node.kind];
  const Icon = meta.icon;
  return (
    <div
      data-node-id={node.id}
      onPointerDown={onHeaderDown}
      className={`absolute rounded-2xl bg-[#111A2D] shadow-xl shadow-black/50 border border-[#26324D] transition-shadow cursor-grab active:cursor-grabbing ${selected ? 'ring-2 ring-white/25' : ''}`}
      style={{ left: node.x, top: node.y, width: NODE_W }}
    >
      <div
        onPointerDown={onHeaderDown}
        className="h-10 flex items-center gap-2.5 px-3 rounded-t-2xl border-b border-[#26324D] cursor-grab active:cursor-grabbing"
        style={{ background: `linear-gradient(90deg, ${meta.color}1F, #111A2D 70%)` }}
      >
        <span className="grid place-items-center w-6 h-6 rounded-md" style={{ background: `${meta.color}26`, color: meta.color }}>
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span className="text-sm font-semibold truncate flex-1">{title}</span>
        {onDelete && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            title="Xóa node (Delete)"
            aria-label={`Xóa ${title}`}
            className="grid place-items-center w-7 h-7 -mr-1 rounded-lg text-[#94A3B8] opacity-100 md:opacity-50 hover:opacity-100 hover:text-red-300 hover:bg-red-500/10 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        {node.kind === 'generator' && <Lock className="w-3.5 h-3.5 text-[#475569]" aria-label="Node cố định" />}
      </div>
      {children}
      {onOutDown ? (
        <div
          onPointerDown={onOutDown}
          title="Kéo sang node Lookbook để nối"
          className="absolute w-3.5 h-3.5 rounded-full bg-[#0A1020] border-2 cursor-crosshair hover:scale-125 transition-transform"
          style={{ right: -7, top: OUT_Y - 7, borderColor: meta.color }}
        />
      ) : (
        <span
          className="absolute w-3.5 h-3.5 rounded-full ring-2 ring-[#111A2D]"
          style={{ left: -7, top: OUT_Y - 7, background: meta.color }}
        />
      )}
      {rightPort && (
        <span
          className="absolute w-3.5 h-3.5 rounded-full ring-2 ring-[#111A2D]"
          style={{ right: -7, top: OUT_Y - 7, background: meta.color }}
        />
      )}
    </div>
  );
}

