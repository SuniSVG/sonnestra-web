/**
 * Logic chuyển động thuần của Artes (không đụng DOM, dễ kiểm thử).
 * Toạ độ là pixel trong viewport. Artes được định vị bằng góc trên trái của khung hình nhân vật.
 */

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface Size { w: number; h: number }

/** Khung nhân vật: điểm "mông" (seat) là nơi Artes ngồi lên mép khung chat. */
export const FIG: Size & { seatX: number; seatY: number } = { w: 120, h: 102, seatX: 60, seatY: 72 };

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Bezier bậc hai: t=0 ở p0, t=1 ở p2. */
export function quadBezier(p0: Point, c: Point, p2: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y,
  };
}

/** Điểm kiểm soát cong nhẹ về một phía để đường bay không thẳng tắp. */
export function arcControl(from: Point, to: Point, rand: () => number): Point {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const amp = Math.min(160, dist * 0.35) * (rand() * 2 - 1);
  // Vector vuông góc với đoạn đường
  return { x: mx - (dy / dist) * amp, y: my + (dx / dist) * amp };
}

export function flightDuration(from: Point, to: Point, speedPxPerS: number): number {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  return clamp((dist / Math.max(1, speedPxPerS)) * 1000, 900, 5000);
}

/** Vùng Artes được phép bay: tránh mép và thanh điều hướng. */
export function roamBounds(viewport: Size, mobile: boolean): Rect {
  const top = 72;
  const bottom = mobile ? 168 : 96;
  const margin = 12;
  return {
    x: margin,
    y: top,
    w: Math.max(0, viewport.w - margin * 2),
    h: Math.max(0, viewport.h - top - bottom),
  };
}

/** Góc trên trái để điểm mông nằm đúng trên mép trên, giữa khung chat. */
export function seatTopLeft(panel: Rect): Point {
  return {
    x: panel.x + panel.w / 2 - FIG.seatX,
    y: panel.y - FIG.seatY + 2,
  };
}

function overlaps(a: Rect, b: Rect, pad: number): boolean {
  return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}

/** Chọn điểm đích ngẫu nhiên trong vùng bay, tránh các hình chữ nhật cần né. */
export function pickRoamTarget(bounds: Rect, avoid: Rect[], fig: Size, rand: () => number, tries = 30): Point {
  const maxX = Math.max(bounds.x, bounds.x + bounds.w - fig.w);
  const maxY = Math.max(bounds.y, bounds.y + bounds.h - fig.h);
  let fallback: Point = { x: bounds.x, y: bounds.y };
  for (let i = 0; i < tries; i++) {
    const p = {
      x: bounds.x + rand() * (maxX - bounds.x),
      y: bounds.y + rand() * (maxY - bounds.y),
    };
    if (i === 0) fallback = p;
    const box: Rect = { x: p.x, y: p.y, w: fig.w, h: fig.h };
    if (!avoid.some((r) => overlaps(box, r, 16))) return p;
  }
  return fallback;
}

/** Giữ Artes trong khung nhìn khi người dùng kéo. */
export function clampToViewport(p: Point, viewport: Size, fig: Size = FIG): Point {
  return {
    x: clamp(p.x, 0, Math.max(0, viewport.w - fig.w)),
    y: clamp(p.y, 0, Math.max(0, viewport.h - fig.h)),
  };
}
