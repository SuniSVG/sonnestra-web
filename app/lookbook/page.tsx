'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { User, Shirt, SlidersHorizontal, Wand2, Plus, Minus, X, Maximize2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REFERENCE_BUCKET } from '@/lib/validations/api';
import { lookbookCreditCost } from '@/config/pricing';

/* ───────────────────────── Kiểu dữ liệu ───────────────────────── */

type Kind = 'faces' | 'outfit' | 'settings' | 'generator';
type Ratio = '9:16' | '16:9' | '1:1';
type RunStatus = 'idle' | 'uploading' | 'queued' | 'running' | 'done' | 'failed';
type Item = { id: string; outfit: string | null; url: string | null; error: string | null };

type FlowNode = {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  outfit?: string;
  files?: File[];
  previews?: string[];
  aspect?: Ratio;
};

type Drag =
  | { kind: 'pan'; sx: number; sy: number; ox: number; oy: number }
  | { kind: 'node'; id: string; sx: number; sy: number; ox: number; oy: number; z: number }
  | { kind: 'connect'; from: string };

/* ───────────────────────── Hằng số ───────────────────────── */

const GEN_ID = 'generator';
const MAX_LOOKS = 12;
const MAX_FACES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const MIMES = ['image/png', 'image/jpeg', 'image/webp'];
const MIN_OUTFIT_CHARS = 3;
const STORAGE_KEY = 'sonnestra-lookbook-canvas-v1';

const NODE_W = 260;
const GEN_W = 380;
/** Vị trí chấm đầu ra, tính từ đỉnh node */
const OUT_Y = 20;
/** Vị trí chấm đầu vào của node Lookbook, tính từ đỉnh node (mỗi hàng 36px) */
const IN_Y: Record<Exclude<Kind, 'generator'>, number> = { faces: 58, outfit: 94, settings: 130 };

const KIND_COLOR: Record<Kind, string> = {
  faces: '#FF9F1C',
  outfit: '#38BDF8',
  settings: '#A78BFA',
  generator: '#34D399',
};

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.6;
const DEFAULT_VIEW = { x: 40, y: 40, z: 0.85 };

const RATIO_LABEL: Record<Ratio, string> = { '9:16': '9:16 · dọc', '1:1': '1:1 · vuông', '16:9': '16:9 · ngang' };
const STATUS_LABEL: Record<RunStatus, string> = {
  idle: 'Sẵn sàng',
  uploading: 'Đang tải ảnh',
  queued: 'Đang chờ',
  running: 'Đang tạo',
  done: 'Hoàn tất',
  failed: 'Lỗi',
};

const INITIAL_NODES: FlowNode[] = [
  { id: GEN_ID, kind: 'generator', x: 440, y: 60 },
  { id: 'faces', kind: 'faces', x: 60, y: 60, files: [], previews: [] },
  { id: 'settings', kind: 'settings', x: 60, y: 330, aspect: '9:16' },
  {
    id: 'outfit-1',
    kind: 'outfit',
    x: 60,
    y: 500,
    outfit: 'cream tweed blazer with pearl buttons, A-line skirt, Mary Jane shoes',
  },
  {
    id: 'outfit-2',
    kind: 'outfit',
    x: 60,
    y: 700,
    outfit: 'black cropped jacket, wide-leg silver denim, black boots',
  },
];
const INITIAL_LINKS = ['faces', 'settings', 'outfit-1', 'outfit-2'];

/* ───────────────────────── Tiện ích ───────────────────────── */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function edgePath(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.max(80, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`;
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
  const idSeq = useRef(3);

  const [nodes, setNodes] = useState<FlowNode[]>(INITIAL_NODES);
  /** Các node đang được nối vào Lookbook (theo id nguồn) */
  const [links, setLinks] = useState<string[]>(INITIAL_LINKS);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [pending, setPending] = useState<{ from: string; x: number; y: number } | null>(null);

  const [status, setStatus] = useState<RunStatus>('idle');
  const [jobId, setJobId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const busy = status === 'uploading' || status === 'queued' || status === 'running';

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);


  useEffect(() => {
    if (!hydrated) return;
    try {
      const slim = nodes.map(({ id, kind, x, y, outfit, aspect }) => ({ id, kind, x, y, outfit, aspect }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes: slim, links, view, jobId }));
    } catch {
      /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
    }
  }, [nodes, links, view, jobId, hydrated]);

  // Phím tắt: Delete/Backspace xóa node đang chọn, Ctrl/⌘+Enter chạy lookbook
  const keyActions = useRef<{ del: () => void; run: () => void }>({ del: () => {}, run: () => {} });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        keyActions.current.run();
        return;
      }
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('input,textarea,select')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') keyActions.current.del();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── Suy ra cấu hình từ các node đã nối ── */
  const genNode = nodes.find((n) => n.id === GEN_ID)!;
  const linked = links
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n): n is FlowNode => Boolean(n));
  const facesNode = linked.find((n) => n.kind === 'faces');
  const settingsNode = linked.find((n) => n.kind === 'settings');
  const outfitNodes = linked
    .filter((n) => n.kind === 'outfit')
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const outfits = outfitNodes
    .map((n) => (n.outfit ?? '').trim())
    .filter((s) => s.length >= MIN_OUTFIT_CHARS);
  const aspect: Ratio = settingsNode?.aspect ?? '9:16';
  const allOutfitNodes = nodes.filter((n) => n.kind === 'outfit');
  const outfitCount = allOutfitNodes.length;
  const hasFaces = nodes.some((n) => n.kind === 'faces');
  const hasSettings = nodes.some((n) => n.kind === 'settings');
  const cost = outfits.length > 0 ? lookbookCreditCost(outfits.length) : 0;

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
    const maxX = Math.max(...nodes.map((n) => n.x + (n.kind === 'generator' ? GEN_W : NODE_W)));
    const maxY = Math.max(...nodes.map((n) => n.y + 320));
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
      if ((e.target as Element).closest('textarea')) return;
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
        prev.map((n) => (n.id === d.id ? { ...n, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) } : n)),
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
    if ((e.target as Element).closest('button')) return;
    e.stopPropagation();
    setSelected(n.id);
    dragRef.current = { kind: 'node', id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, z: view.z };
    rootRef.current?.setPointerCapture(e.pointerId);
  };

  const startConnect = (e: React.PointerEvent, from: string) => {
    if (e.button !== 0 || busy) return;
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

  const removeNode = (n: FlowNode) => {
    (n.previews ?? []).forEach((u) => URL.revokeObjectURL(u));
    setNodes((prev) => prev.filter((x) => x.id !== n.id));
    removeLink(n.id);
  };

  const addNode = (kind: Exclude<Kind, 'generator'>) => {
    const id = `${kind}-${idSeq.current++}`;
    setNodes((prev) => {
      const lowest = Math.max(...prev.filter((n) => n.kind !== 'generator').map((n) => n.y));
      const y = lowest + 200;
      if (kind === 'outfit') return [...prev, { id, kind, x: 60, y, outfit: '' }];
      if (kind === 'faces') return [...prev, { id, kind, x: 60, y, files: [], previews: [] }];
      return [...prev, { id, kind, x: 60, y, aspect: '9:16' }];
    });
    setLinks((prev) => [...prev, id]);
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
    const tick = async () => {
      const res = await fetch(`/api/lookbooks/${id}`);
      if (res.status === 404) {
        if (pollRef.current) clearInterval(pollRef.current);
        setJobId(null);
        setStatus('idle');
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items || []);
      if (data.status === 'done' || data.status === 'failed' || data.status === 'refunded') {
        setStatus(data.status === 'done' ? 'done' : 'failed');
        setMessage(data.status === 'failed' ? (data.error || 'Lookbook lỗi, credit đã được hoàn.') : null);
        if (pollRef.current) clearInterval(pollRef.current);
      } else {
        setStatus(data.status === 'running' ? 'running' : 'queued');
      }
    };
    void tick();
    pollRef.current = setInterval(tick, 4000);
  };

  // Khôi phục bố cục và tiếp tục theo dõi job đang chạy (ảnh khuôn mặt phải chọn lại)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as {
          nodes?: Omit<FlowNode, 'files' | 'previews'>[];
          links?: string[];
          view?: { x: number; y: number; z: number };
          jobId?: string | null;
        };
        if (Array.isArray(s.nodes) && s.nodes.some((n) => n.id === GEN_ID)) {
          setNodes(s.nodes.map((n) => ({ ...n, files: [], previews: [] })));
          setLinks(Array.isArray(s.links) ? s.links : []);
        }
        if (s.view && typeof s.view.z === 'number') setView(s.view);
        if (typeof s.jobId === 'string' && s.jobId) {
          setJobId(s.jobId);
          setStatus('queued');
          poll(s.jobId);
        }
      }
    } catch {
      /* dữ liệu cũ hỏng: dùng bố cục mặc định */
    }
    setHydrated(true);
  }, []);

  const run = async () => {
    setMessage(null);
    if (!facesNode) { setMessage('Nối node "Ảnh khuôn mặt" vào Lookbook.'); return; }
    const files = facesNode.files ?? [];
    if (files.length < 1) { setMessage('Thêm ít nhất 1 ảnh khuôn mặt.'); return; }
    if (outfits.length < 1) { setMessage('Nối ít nhất 1 node "Bộ đồ" có nội dung.'); return; }
    if (outfits.length > MAX_LOOKS) { setMessage(`Tối đa ${MAX_LOOKS} bộ đồ mỗi lookbook.`); return; }

    try {
      setStatus('uploading');
      setItems([]);
      setJobId(null);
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

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'image',
          prompt: `Lookbook ${outfits.length} bộ đồ`,
          aspectRatio: aspect,
          lookbook: { outfits, faces: paths, aspectRatio: aspect },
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
        if (n && n.kind !== 'generator' && !busy) removeNode(n);
      },
      run: () => { if (!busy) void run(); },
    };
  });

  /* ── Vẽ đường nối ── */

  const sourceOf = (n: FlowNode) => ({ x: n.x + NODE_W, y: n.y + OUT_Y });
  const genInput = (kind: Exclude<Kind, 'generator'>) => ({ x: genNode.x, y: genNode.y + IN_Y[kind] });

  const edges = linked.map((n) => {
    const s = sourceOf(n);
    const t = genInput(n.kind as Exclude<Kind, 'generator'>);
    return { id: n.id, kind: n.kind, d: edgePath(s.x, s.y, t.x, t.y) };
  });

  const pendingPath = pending
    ? edgePath(
        sourceOf(nodes.find((n) => n.id === pending.from)!).x,
        sourceOf(nodes.find((n) => n.id === pending.from)!).y,
        pending.x,
        pending.y,
      )
    : null;

  /* ── Giao diện ── */

  return (
    <div
      ref={rootRef}
      onPointerDown={onRootPointerDown}
      onPointerMove={onRootPointerMove}
      onPointerUp={onRootPointerUp}
      onPointerCancel={onRootPointerUp}
      className="relative h-[calc(100vh-68px)] min-h-[600px] overflow-hidden bg-[#0B1220] text-[#F8FAFC] touch-none select-none"
    >
      {/* Thanh công cụ */}
      <div data-ui className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center gap-2">
        <h1 className="text-sm font-bold mr-2 px-3 py-1.5 rounded-full bg-[#121B2E] border border-[#26324D]">
          Lookbook · Canvas
        </h1>
        <button
          type="button"
          onClick={() => addNode('outfit')}
          disabled={busy || outfitCount >= MAX_LOOKS}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#121B2E] border border-[#26324D] hover:bg-[#1A2540] disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" /> Bộ đồ ({outfitCount}/{MAX_LOOKS})
        </button>
        {!hasFaces && (
          <button type="button" onClick={() => addNode('faces')} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#121B2E] border border-[#26324D] hover:bg-[#1A2540] disabled:opacity-40">
            <Plus className="w-3.5 h-3.5" /> Ảnh khuôn mặt
          </button>
        )}
        {!hasSettings && (
          <button type="button" onClick={() => addNode('settings')} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#121B2E] border border-[#26324D] hover:bg-[#1A2540] disabled:opacity-40">
            <Plus className="w-3.5 h-3.5" /> Cấu hình
          </button>
        )}
      </div>

      {/* Lớp nội dung có zoom/pan */}
      <div
        className="absolute left-0 top-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`, transformOrigin: '0 0' }}
      >
        <svg className="absolute left-0 top-0 overflow-visible" width={1} height={1}>
          {edges.map((e) => (
            <g key={e.id}>
              <path d={e.d} fill="none" stroke={KIND_COLOR[e.kind]} strokeWidth={2} pointerEvents="none" opacity={0.85} />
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
          {pendingPath && (
            <path d={pendingPath} fill="none" stroke="#94A3B8" strokeWidth={2} strokeDasharray="6 5" pointerEvents="none" />
          )}
        </svg>

        {nodes.map((n) => {
          if (n.kind === 'faces') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                width={NODE_W}
                title="Ảnh khuôn mặt"
                icon={User}
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    disabled={busy}
                    onChange={(e) => pickFaces(e.target.files, n.id)}
                    className="block w-full text-xs select-text file:mr-3 file:rounded-md file:border-0 file:bg-[#1A2540] file:px-3 file:py-1.5 file:text-[#F8FAFC]"
                  />
                  <p className="text-[11px] text-[#94A3B8] mt-1.5">
                    1–3 ảnh, ảnh rõ nhất đặt đầu. Tối đa 10MB mỗi ảnh.
                  </p>
                  {(n.previews ?? []).length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5 mt-2">
                      {(n.previews ?? []).map((src) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={src} src={src} alt="" className="aspect-square w-full object-cover rounded-md" />
                      ))}
                    </div>
                  )}
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'outfit') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                width={NODE_W}
                title={`Bộ đồ ${allOutfitNodes.findIndex((o) => o.id === n.id) + 1}`}
                icon={Shirt}
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3">
                  <textarea
                    value={n.outfit ?? ''}
                    maxLength={200}
                    disabled={busy}
                    onChange={(e) => patchNode(n.id, { outfit: e.target.value })}
                    placeholder="cream tweed blazer, A-line skirt, Mary Jane shoes"
                    className="w-full h-24 resize-none select-text rounded-md bg-[#0B1220] border border-[#26324D] p-2 text-xs focus:outline-none focus:border-[#38BDF8]"
                  />
                  <div className="flex justify-between text-[11px] text-[#94A3B8] mt-1">
                    <span>Tiếng Anh càng cụ thể càng tốt</span>
                    <span>{(n.outfit ?? '').length}/200</span>
                  </div>
                </div>
              </NodeShell>
            );
          }

          if (n.kind === 'settings') {
            return (
              <NodeShell
                key={n.id}
                node={n}
                width={NODE_W}
                title="Cấu hình"
                icon={SlidersHorizontal}
                selected={selected === n.id}
                onHeaderDown={(e) => startNodeDrag(e, n)}
                onOutDown={(e) => startConnect(e, n.id)}
                onDelete={busy ? undefined : () => removeNode(n)}
              >
                <div className="p-3">
                  <p className="text-[11px] text-[#94A3B8] mb-1.5">Tỉ lệ khung</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(RATIO_LABEL) as Ratio[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={busy}
                        onClick={() => patchNode(n.id, { aspect: r })}
                        className={`py-2 rounded-md text-xs border transition-colors ${
                          (n.aspect ?? '9:16') === r
                            ? 'border-[#A78BFA] bg-[#A78BFA]/15 text-[#F8FAFC]'
                            : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-1.5">{RATIO_LABEL[n.aspect ?? '9:16']}</p>
                </div>
              </NodeShell>
            );
          }

          // Node Lookbook (đích của mọi đường nối)
          const rows: Array<{ kind: Exclude<Kind, 'generator'>; label: string; ok: boolean; detail: string }> = [
            {
              kind: 'faces',
              label: 'Ảnh khuôn mặt',
              ok: Boolean(facesNode && (facesNode.files ?? []).length > 0),
              detail: facesNode ? `${facesNode.files?.length ?? 0} ảnh` : 'Chưa nối',
            },
            {
              kind: 'outfit',
              label: 'Bộ đồ',
              ok: outfits.length > 0,
              detail: `${outfits.length} bộ`,
            },
            {
              kind: 'settings',
              label: 'Tỉ lệ',
              ok: true,
              detail: settingsNode ? RATIO_LABEL[aspect] : `${RATIO_LABEL[aspect]} (mặc định)`,
            },
          ];

          return (
            <div
              key={n.id}
              data-node-id={n.id}
              className={`absolute rounded-xl border-2 bg-[#121B2E] shadow-2xl shadow-black/50 ${selected === n.id ? "ring-2 ring-white/40" : ""}`}
              style={{ left: n.x, top: n.y, width: GEN_W, borderColor: KIND_COLOR.generator }}
            >
              <div
                onPointerDown={(e) => startNodeDrag(e, n)}
                className="h-10 flex items-center gap-2 px-3 rounded-t-[10px] bg-[#0E1729] border-b border-[#26324D] cursor-grab active:cursor-grabbing"
              >
                <Wand2 className="w-4 h-4" style={{ color: KIND_COLOR.generator }} />
                <span className="text-sm font-semibold flex-1">Lookbook</span>
                <span className="text-[11px] text-[#94A3B8]">{STATUS_LABEL[status]}</span>
              </div>

              {rows.map((r) => (
                <div key={r.kind} className="relative h-9 flex items-center justify-between pl-4 pr-3 text-xs border-b border-[#26324D]/60">
                  <span
                    className="absolute -left-[7px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#121B2E]"
                    style={{ background: r.ok ? KIND_COLOR[r.kind] : '#26324D' }}
                  />
                  <span className="text-[#F8FAFC]">{r.label}</span>
                  <span className={r.ok ? 'text-[#94A3B8]' : 'text-[#FF9F1C]'}>{r.detail}</span>
                </div>
              ))}

              <div className="p-3 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>Chi phí ước tính</span>
                  <span className="font-semibold text-[#FF9F1C]">{cost} credit</span>
                </div>
                <button
                  type="button"
                  onClick={run}
                  disabled={busy}
                  className="btn-primary btn-sm w-full justify-center disabled:opacity-50"
                >
                  {status === 'uploading' ? 'Đang tải ảnh…' : busy ? 'Đang tạo…' : 'Chạy lookbook'}
                </button>
                {message && <p className="text-xs text-[#FF9F1C]">{message}</p>}
                {jobId && (
                  <p className="text-[11px] text-[#94A3B8]">Mã tác vụ: {jobId}</p>
                )}
                {items.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {items.map((it) => (
                      <a
                        key={it.id}
                        href={it.url ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-md overflow-hidden border border-[#26324D] bg-[#0B1220] hover:border-[#34D399]"
                      >
                        {it.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={it.url} alt={it.outfit ?? 'Bảng nhân vật'} className="w-full h-auto" loading="lazy" />
                        ) : (
                          <div className="p-2 text-[10px] text-red-300 aspect-square">Lỗi: {it.error ?? 'không rõ'}</div>
                        )}
                        <span className="block truncate text-[10px] text-[#94A3B8] p-1">
                          {it.id === 'sheet' ? 'Bảng nhân vật' : it.outfit}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Điều khiển zoom */}
      <div data-ui className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-full bg-[#121B2E] border border-[#26324D] p-1">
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

      <p data-ui className="absolute bottom-3 left-3 z-10 max-w-[70%] text-[11px] text-[#94A3B8] pointer-events-none">
        Kéo chấm bên phải node sang Lookbook để nối · Chọn node rồi nhấn Delete để xóa · Ctrl/⌘+Enter để chạy · Cuộn để zoom
      </p>
    </div>
  );
}

/* ───────────────────────── Khung node ───────────────────────── */

function NodeShell({
  node,
  selected,
  width,
  title,
  icon: Icon,
  onHeaderDown,
  onOutDown,
  onDelete,
  children,
}: {
  node: FlowNode;
  selected: boolean;
  width: number;
  title: string;
  icon: LucideIcon;
  onHeaderDown: (e: React.PointerEvent) => void;
  onOutDown: (e: React.PointerEvent) => void;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  const color = KIND_COLOR[node.kind];
  return (
    <div
      data-node-id={node.id}
      className={`absolute rounded-xl border border-[#26324D] bg-[#121B2E] shadow-xl shadow-black/40 ${selected ? "ring-2 ring-white/40" : ""}`}
      style={{ left: node.x, top: node.y, width }}
    >
      <div
        onPointerDown={onHeaderDown}
        className="h-10 flex items-center gap-2 px-3 rounded-t-xl bg-[#0E1729] border-b border-[#26324D] cursor-grab active:cursor-grabbing"
      >
        <Icon className="w-4 h-4 shrink-0" style={{ color }} />
        <span className="text-sm font-semibold truncate flex-1">{title}</span>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="p-1 rounded text-[#94A3B8] hover:text-red-300 hover:bg-[#1A2540]"
            aria-label="Xóa node"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {children}
      <div
        onPointerDown={onOutDown}
        title="Kéo sang node Lookbook để nối"
        className="absolute w-3.5 h-3.5 rounded-full bg-[#0B1220] border-2 cursor-crosshair hover:scale-125 transition-transform"
        style={{ right: -7, top: OUT_Y - 7, borderColor: color }}
      />
    </div>
  );
}
