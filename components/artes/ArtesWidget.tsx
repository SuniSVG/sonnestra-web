'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArtesSkeleton, type ArtesPhase } from './ArtesSkeleton';
import { ArtesChat } from './ArtesChat';
import {
  FIG,
  arcControl,
  clamp,
  easeInOutCubic,
  flightDuration,
  pickRoamTarget,
  quadBezier,
  roamBounds,
  seatTopLeft,
  type Point,
  type Rect,
} from '@/lib/artes/motion';
import styles from './artes.module.css';

/**
 * Artes: nhân vật tự bay quanh màn hình. Bấm "Gọi Artes" để Artes bay về ngồi trên mép khung chat.
 * Chuyển động chạy trong requestAnimationFrame và chỉ đổi transform, nên không gây layout lại.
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
  const panelRef = useRef<HTMLDivElement>(null);
  const callRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const [phase, setPhase] = useState<ArtesPhase>('idle');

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
  });

  const setPhaseBoth = useCallback((p: ArtesPhase) => {
    if (rt.current.phase === p) return;
    rt.current.phase = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    const r = rt.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    r.pos = { x: vw * 0.72, y: vh * 0.45 };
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

      if (f) {
        const t = clamp((now - f.start) / f.dur, 0, 1);
        const p = quadBezier(f.from, f.ctrl, f.to, easeInOutCubic(t));
        r.pos = p;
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
      } else if (openRef.current) {
        if (pr) startFlight(seatTopLeft(pr), 'perch', now);
      } else if (now >= r.idleUntil) {
        startFlight(roamTarget(), 'idle', now);
      }

      // Hướng bay: quay mặt theo chiều di chuyển, nghiêng nhẹ theo gia tốc
      const dx = r.pos.x - r.lastX;
      if (Math.abs(dx) > 0.4) r.facing = dx > 0 ? 1 : -1;
      r.lastX = r.pos.x;
      const targetBank = r.flight ? clamp(dx * 2.2, -14, 14) : 0;
      r.bankCur += (targetBank - r.bankCur) * 0.15;

      // Mắt: nhìn xuống khi ngồi, nhìn theo con trỏ khi bay
      if (r.phase === 'perch') {
        r.gaze = { x: 0, y: 0.8 };
      } else if (r.mouse) {
        const fx = r.pos.x + FIG.seatX;
        const fy = r.pos.y + FIG.seatY - 30;
        r.gaze = {
          x: clamp((r.mouse.x - fx) / 400, -1, 1),
          y: clamp((r.mouse.y - fy) / 400, -1, 1),
        };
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

  function toggle() {
    const next = !openRef.current;
    openRef.current = next;
    setOpen(next);
  }

  return (
    <>
      <div ref={figureRef} className={styles.figure} aria-hidden>
        <div ref={bankRef} className={styles.bank}>
          <div className={`${styles.body} ${styles[phase]}`}>
            <ArtesSkeleton phase={phase} />
          </div>
        </div>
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
