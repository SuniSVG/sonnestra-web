'use client';

import React, { useEffect, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { UGC_SCENES, UGC_TRANSITIONS, type UgcScene, type UgcTransition } from '@/config/ugc';

/**
 * Demo cảnh và chuyển cảnh tương tác. Không dùng video thật: mỗi cảnh là một khung màu có chữ,
 * để người dùng thử thứ tự cảnh, thời lượng và kiểu chuyển trước khi gửi việc render lên VPS.
 */
export default function SceneDemo({ en }: { en: boolean }) {
  const v = (vi: string, e: string) => (en ? e : vi);
  const [scenes, setScenes] = useState<UgcScene[]>(UGC_SCENES);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(0);
  const [loop, setLoop] = useState(true);

  const current = scenes[index];
  const totalSec = scenes.reduce((s, sc) => s + sc.seconds, 0);

  // Tự chuyển cảnh theo thời lượng của cảnh hiện tại
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      setIndex((i) => {
        if (i < scenes.length - 1) return i + 1;
        if (loop) return 0;
        setPlaying(false);
        return i;
      });
    }, current.seconds * 1000);
    return () => window.clearTimeout(t);
  }, [playing, index, scenes, current.seconds, loop]);

  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(scenes.length - 1, i)));
    setReplay((r) => r + 1);
  };

  const setEnter = (sceneId: string, enter: UgcTransition) => {
    setScenes((list) => list.map((s) => (s.id === sceneId ? { ...s, enter } : s)));
    if (current.id === sceneId) setReplay((r) => r + 1);
  };

  const setSeconds = (sceneId: string, seconds: number) => {
    setScenes((list) => list.map((s) => (s.id === sceneId ? { ...s, seconds } : s)));
  };

  const enterCss = current.enter === 'cut' ? 'none' : `ugc-${current.enter} 600ms ease both`;

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes ugc-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes ugc-slide { from { transform: translateX(100%) } to { transform: translateX(0) } }
        @keyframes ugc-zoom { from { transform: scale(1.18); opacity: 0 } to { transform: scale(1); opacity: 1 } }
        @keyframes ugc-wipe { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
      `}</style>

      {/* Khung xem trước */}
      <div className="mx-auto w-full max-w-[260px] aspect-[9/16] overflow-hidden rounded-2xl border border-[#26324D] bg-[#0A0F1A] relative">
        <div
          key={`${current.id}-${replay}`}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
          style={{
            background: `linear-gradient(160deg, ${current.color}, #0A0F1A)`,
            animation: enterCss,
          }}
        >
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#A7F3D0]">
            {index + 1} / {scenes.length} · {v(current.vi, current.en)}
          </span>
          <p className="text-base font-bold text-[#F8FAFC]">{current.caption}</p>
          <span className="text-xs text-[#CBD5E1]">
            {v('Vào cảnh:', 'Enter:')} {UGC_TRANSITIONS.find((t) => t.id === current.enter)?.[en ? 'en' : 'vi']}
          </span>
        </div>
      </div>

      {/* Thanh thời gian */}
      <div className="flex h-2 overflow-hidden rounded-full bg-[#0A0F1A]" aria-hidden>
        {scenes.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            style={{ width: `${(s.seconds / totalSec) * 100}%`, background: i <= index ? '#34D399' : '#1E293B' }}
            className="h-full border-r border-[#0A0F1A] last:border-r-0"
            aria-label={v(`Đến cảnh ${s.vi}`, `Go to ${s.en}`)}
          />
        ))}
      </div>

      {/* Điều khiển phát */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="btn-ghost btn-sm" aria-label={v('Cảnh trước', 'Previous scene')}>
          <SkipBack className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setPlaying((p) => !p)} className="btn-primary btn-sm gap-2" aria-pressed={playing}>
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {playing ? v('Tạm dừng', 'Pause') : v('Phát thử', 'Play')}
        </button>
        <button type="button" onClick={() => go(index + 1)} disabled={index === scenes.length - 1} className="btn-ghost btn-sm" aria-label={v('Cảnh sau', 'Next scene')}>
          <SkipForward className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setReplay((r) => r + 1)} className="btn-ghost btn-sm gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          {v('Xem lại chuyển cảnh', 'Replay transition')}
        </button>
        <label className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
          <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
          {v('Lặp lại', 'Loop')}
        </label>
      </div>

      {/* Chỉnh từng cảnh */}
      <div className="space-y-2">
        {scenes.map((s, i) => (
          <div
            key={s.id}
            className={`grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl border p-3 ${
              i === index ? 'border-[#34D399]/60 bg-[#34D399]/5' : 'border-[#26324D] bg-[#0A0F1A]'
            }`}
          >
            <button type="button" onClick={() => go(i)} className="text-left min-w-0">
              <span className="block text-sm font-semibold">{i + 1}. {v(s.vi, s.en)}</span>
              <span className="block truncate text-xs text-[#64748B]">{s.caption}</span>
            </button>
            <label className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              {v('Chuyển', 'Transition')}
              <select
                value={s.enter}
                onChange={(e) => setEnter(s.id, e.target.value as UgcTransition)}
                className="rounded-lg border border-[#26324D] bg-[#111A2D] px-2 py-1 text-xs text-[#F8FAFC]"
              >
                {UGC_TRANSITIONS.map((t) => (
                  <option key={t.id} value={t.id}>{en ? t.en : t.vi}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <input
                type="number"
                min={1}
                max={10}
                value={s.seconds}
                onChange={(e) => setSeconds(s.id, Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                className="w-14 rounded-lg border border-[#26324D] bg-[#111A2D] px-2 py-1 text-xs text-[#F8FAFC]"
              />
              {v('giây', 's')}
            </label>
          </div>
        ))}
      </div>
      <p className="text-xs text-[#64748B]">
        {v(`Tổng ${totalSec} giây. Đây là bản xem trước, không phải video thật.`, `Total ${totalSec}s. This is a preview, not the real video.`)}
      </p>
    </div>
  );
}
