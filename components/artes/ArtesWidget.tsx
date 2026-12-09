'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArtesSkeleton, type ArtesPhase } from './ArtesSkeleton';
import { ArtesChat } from './ArtesChat';
import {
  FIG,
  arcControl,
  clamp,
  clampToViewport,
  easeInOutCubic,
  flightDuration,
  pickRoamTarget,
  quadBezier,
  roamBounds,
  seatTopLeft,
  type Point,
  type Rect,
} from '@/lib/artes/motion';
import { CHATTER_LINES, DROP_LINES, GRAB_LINES, pickLine } from '@/lib/artes/chatter';
import styles from './artes.module.css';

/**
 * Artes: nhân vật tự bay quanh màn hình.
 * - Bấm "Gọi Artes" để bay về ngồi trên mép khung chat.
 * - Kéo thân Artes để đưa đi chỗ khác. Thả ra thì Artes bay tự do tiếp (kể cả khi khung chat đang mở).
 * - Thỉnh thoảng nói một câu có sẵn trong bong bóng. Không gọi model nên không tốn Space.
 * Chuyển động chạy trong requestAnimationFrame và chỉ đổi transform.
 */

type Flight = { from: Point; ctrl: Point; to: Point; start: number; dur: number; then: 'idle' | 'perch' };

interface Runtime {
  pos: Point;
  flight: Flight | null;
  phase: ArtesPhase;
  idleUntil: number;
  facing: 1 | -1;
  bank: number;
  bankCur: number;
  lastX: number;
  gaze: Point;
  mouse: Point | null;
  dragging: boolean;
  /** Đã kéo đi khi khung chat đang mở: không tự bay về mép khung nữa, cho tới khi bấm Gọi lại. */
  detached: boolean;
}

const ROAM_SPEED = 240;
const CALL_SPEED = 360;

const rand = () => Math.random();
const randRange = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export default function ArtesWidget() {
  const figureRef = useRef<HTMLDivElement>(null);
  const bankRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const callRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const [phase, setPhase] = useState<ArtesPhase>('idle');
  const [bubble, setBubble] = useState<string | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLine = useRef<string | undefined>(undefined);
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const rt = useRef<Runtime>({
    pos: { x: 0, y: 0 },
    flight: null,
    phase: 'idle',
    idleUntil: 0,
    facing: 1,
    bank: 0,
    bankCur: 0,
    lastX: 0,
    gaze: { x: 0, y: 0 },
    mouse: null,
    dragging: false,
    detached: false,
  });

  const setPhaseBoth = useCallback((p: ArtesPhase) => {
    if (rt.current.phase === p) return;
    rt.current.phase = p;
    setPhase(p);
  }, []);

  const say = useCallback((text: string, ms = 4500) => {
    setBubble(text);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(null), ms);
  }, []);

  const sayRandom = useCallback(
    (lines: string[]) => {
      const line = pickLine(lines, rand, lastLine.current);
      lastLine.current = line;
      say(line);
    },
    [say],
  );

  // Motion loop
  useEffect(() => {
    const r = rt.current;
    r.pos = { x: window.innerWidth * 0.72, y: window.innerHeight * 0.45 };
    r.lastX = r.pos.x;
    r.idleUntil = performance.now() + 1200;

    const onMove = (e: MouseEvent) => {
      r.mouse = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    let running = false;

    const panelRect = (): Rect | null => {
      const el = panelRef.current;
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    };

    const startFlight = (to: Point, then: 'idle' | 'perch', now: number) => {
      const speed = reducedMotion() ? ROAM_SPEED / 3 : then === 'perch' ? CALL_SPEED : ROAM_SPEED;
      r.flight = {
        from: { ...r.pos },
        ctrl: arcControl(r.pos, to, rand),
        to,
        start: now,
        dur: flightDuration(r.pos, to, speed),
        then,
      };
      setPhaseBoth('fly');
    };

    const roamTarget = (): Point => {
      const vp = { w: window.innerWidth, h: window.innerHeight };
      const mobile = vp.w < 768;
      const avoid: Rect[] = [];
      const cb = callRef.current?.getBoundingClientRect();
      if (cb) avoid.push({ x: cb.x, y: cb.y, w: cb.width, h: cb.height });
      const pr = openRef.current ? panelRect() : null;
      if (pr) avoid.push(pr);
      return pickRoamTarget(roamBounds(vp, mobile), avoid, FIG, rand);
    };

    const step = (now: number) => {
      if (!running) return;
      const pr = panelRect();
      const f = r.flight;

      if (r.dragging) {
        // Đang được kéo: vị trí do con trỏ quyết định, không chạy logic bay
      } else if (f) {
        const t = clamp((now - f.start) / f.dur, 0, 1);
        r.pos = quadBezier(f.from, f.ctrl, f.to, easeInOutCubic(t));
        if (t >= 1) {
          r.pos = { ...f.to };
          r.flight = null;
          if (f.then === 'perch') {
            setPhaseBoth('perch');
          } else {
            setPhaseBoth('idle');
            r.idleUntil = now + randRange(reducedMotion() ? 4000 : 2000, reducedMotion() ? 8000 : 5000);
          }
        }
      } else if (r.phase === 'perch') {
        if (!openRef.current) {
          startFlight(roamTarget(), 'idle', now);
        } else if (pr) {
          r.pos = seatTopLeft(pr); // bám theo khung khi đổi kích thước hoặc cuộn
        }
      } else if (openRef.current && !r.detached) {
        if (pr) startFlight(seatTopLeft(pr), 'perch', now);
      } else if (now >= r.idleUntil) {
        startFlight(roamTarget(), 'idle', now);
      }

      // Hướng: quay mặt theo chiều di chuyển, nghiêng nhẹ theo chuyển động
      const dx = r.pos.x - r.lastX;
      if (Math.abs(dx) > 0.4) r.facing = dx > 0 ? 1 : -1;
      r.lastX = r.pos.x;
      const targetBank = r.flight || r.dragging ? clamp(dx * 2.2, -14, 14) : 0;
      r.bankCur += (targetBank - r.bankCur) * 0.15;

      // Mắt: nhìn xuống khi ngồi, nhìn theo con trỏ khi bay
      if (r.phase === 'perch') {
        r.gaze = { x: 0, y: 0.8 };
      } else if (r.mouse) {
        const fx = r.pos.x + FIG.seatX;
        const fy = r.pos.y + FIG.seatY - 30;
        r.gaze = { x: clamp((r.mouse.x - fx) / 400, -1, 1), y: clamp((r.mouse.y - fy) / 400, -1, 1) };
      }

      const fig = figureRef.current;
      if (fig) {
        fig.style.transform = `translate3d(${r.pos.x.toFixed(1)}px, ${r.pos.y.toFixed(1)}px, 0)`;
        fig.style.setProperty('--gx', r.gaze.x.toFixed(2));
        fig.style.setProperty('--gy', r.gaze.y.toFixed(2));
      }
      if (bankRef.current) {
        bankRef.current.style.transform = `rotate(${r.bankCur.toFixed(2)}deg) scaleX(${r.facing})`;
      }

      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      r.lastX = r.pos.x;
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('mousemove', onMove);
    };
  }, [setPhaseBoth]);

  // Lời nói ngẫu nhiên khi đang bay tự do
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        const r = rt.current;
        if (!openRef.current && !r.dragging && r.phase !== 'fly') sayRandom(CHATTER_LINES);
        schedule();
      }, randRange(22000, 40000));
    };
    schedule();
    return () => {
      alive = false;
      clearTimeout(timer);
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    };
  }, [sayRandom]);

  function toggle() {
    const next = !openRef.current;
    openRef.current = next;
    if (next) rt.current.detached = false; // bấm Gọi thì Artes bay về mép khung
    setOpen(next);
  }

  // Kéo thả. Bấm nhanh không kéo thì coi là bấm để mở/đóng khung chat.
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const r = rt.current;
    drag.current = { px: e.clientX, py: e.clientY, x: r.pos.x, y: r.pos.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const r = rt.current;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) > 5) {
      d.moved = true;
      r.dragging = true;
      r.flight = null;
      setPhaseBoth('fly');
      sayRandom(GRAB_LINES);
      e.currentTarget.style.cursor = 'grabbing';
    }
    if (d.moved) {
      r.pos = clampToViewport({ x: d.x + dx, y: d.y + dy }, { w: window.innerWidth, h: window.innerHeight });
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    e.currentTarget.style.cursor = '';
    const r = rt.current;
    if (!d.moved) {
      toggle();
      return;
    }
    r.dragging = false;
    // Đang mở khung chat thì thả ở đâu Artes ở đó, không tự bay về mép
    if (openRef.current) r.detached = true;
    r.idleUntil = performance.now() + 1500;
    setPhaseBoth('idle');
    sayRandom(DROP_LINES);
  }

  return (
    <>
      <div ref={figureRef} className={styles.figure} aria-label="Artes">
        <div ref={bankRef} className={styles.bank}>
          <div
            ref={bodyRef}
            className={`${styles.body} ${styles.grab} ${styles[phase]}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null;
              rt.current.dragging = false;
            }}
            role="button"
            tabIndex={0}
            aria-expanded={open}
            aria-label={open ? 'Đóng khung chat với Artes' : 'Mở khung chat với Artes'}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
              }
            }}
          >
            <ArtesSkeleton phase={phase} />
          </div>
        </div>
        {bubble && (
          <div className={styles.bubble} role="status" aria-live="polite">
            {bubble}
          </div>
        )}
      </div>

      <div ref={panelRef} className={`${styles.panel} ${open ? styles.panelOpen : ''}`} inert={!open ? true : undefined} aria-hidden={!open}>
        <div className={styles.panelInner}>
          <ArtesChat active={open} onClose={toggle} />
        </div>
      </div>

      <button
        ref={callRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className={`${styles.callBtn} ${open ? styles.callBtnOpen : ''}`}
      >
        {open ? 'Đóng Artes' : 'Gọi Artes'}
      </button>
    </>
  );
}
