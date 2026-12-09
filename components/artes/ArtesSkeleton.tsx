'use client';

import React from 'react';
import styles from './artes.module.css';

/**
 * Khung xương 2D kiểu người que, tỉ lệ chibi: đầu to, thân và tay chân ngắn.
 * Đầy đủ đôi cánh, hai tay, hai chân. Đây là bản tạm để kiểm thử chuyển động,
 * bản vẽ anime thật sẽ thay vào cùng các điểm khớp.
 *
 * Hệ toạ độ: gốc (0,0) là điểm mông. Trục y âm đi lên. Đơn vị là pixel SVG.
 */

export type ArtesPhase = 'fly' | 'idle' | 'perch';

const GREEN = '#16A34A';
const GREEN_DEEP = '#14532D';
const RED = '#DC2626';
const WHITE = '#FFFFFF';

/** Góc khớp (độ). Dương là lệch ra ngoài cho tay trái và chân trái. */
interface Pose {
  armL: number;
  elbowL: number;
  armR: number;
  elbowR: number;
  legL: number;
  kneeL: number;
  legR: number;
  kneeR: number;
  head: number;
}

const POSES: Record<ArtesPhase, Pose> = {
  // Bay: tay giơ cao, chân co gọn
  fly: { armL: 125, elbowL: 30, armR: -125, elbowR: -30, legL: 28, kneeL: 70, legR: -18, kneeR: 45, head: 0 },
  // Lơ lửng nghỉ
  idle: { armL: 22, elbowL: 18, armR: -22, elbowR: -18, legL: 10, kneeL: 22, legR: -8, kneeR: 18, head: 0 },
  // Ngồi trên mép khung, tay đặt trước người, chân buông thõng
  perch: { armL: 58, elbowL: 40, armR: -58, elbowR: -40, legL: 6, kneeL: 12, legR: -4, kneeR: 14, head: -6 },
};

const WING_PATH = 'M0,0 C-14,-28 -46,-34 -58,-14 C-46,-12 -36,-6 -28,4 C-20,10 -8,10 0,6 Z';

/** Mắt nhìn theo biến --gx/--gy kế thừa từ khung nhân vật (widget cập nhật mỗi khung hình). */
export function ArtesSkeleton({ phase }: { phase: ArtesPhase }) {
  const p = POSES[phase];
  const limbStroke = { stroke: GREEN_DEEP, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };

  return (
    <svg viewBox="-60 -72 120 102" width={120} height={102} className={styles.svg} aria-hidden focusable="false">
      {/* Cánh (sau thân). Bên phải là bản đối xứng qua trục y */}
      <g transform="translate(0,-22)">
        <g className={styles.wing}>
          <path d={WING_PATH} fill={WHITE} stroke={GREEN} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M-14,-6 C-22,-14 -34,-14 -44,-10" fill="none" stroke={RED} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      </g>
      <g transform="translate(0,-22) scale(-1,1)">
        <g className={styles.wing}>
          <path d={WING_PATH} fill={WHITE} stroke={GREEN} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M-14,-6 C-22,-14 -34,-14 -44,-10" fill="none" stroke={RED} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      </g>

      {/* Thân: đoạn ngắn từ mông lên cổ */}
      <line x1={0} y1={0} x2={0} y2={-24} {...limbStroke} strokeWidth={5} />
      {/* Khăn đỏ ở cổ */}
      <path d="M-5,-25 L5,-25 L3,-20 L-3,-20 Z" fill={RED} stroke={GREEN_DEEP} strokeWidth={1} />

      {/* Tay trái: vai tại (0,-22) */}
      <g transform="translate(0,-22)">
        <g className={styles.limb} style={{ transform: `rotate(${p.armL}deg)` }}>
          <line x1={0} y1={0} x2={0} y2={12} {...limbStroke} />
          <g transform="translate(0,12)">
            <g className={styles.limb} style={{ transform: `rotate(${p.elbowL}deg)` }}>
              <line x1={0} y1={0} x2={0} y2={10} {...limbStroke} />
              <circle cx={0} cy={10} r={2.8} fill={WHITE} stroke={GREEN_DEEP} strokeWidth={1.5} />
            </g>
          </g>
        </g>
      </g>
      {/* Tay phải */}
      <g transform="translate(0,-22)">
        <g className={styles.limb} style={{ transform: `rotate(${p.armR}deg)` }}>
          <line x1={0} y1={0} x2={0} y2={12} {...limbStroke} />
          <g transform="translate(0,12)">
            <g className={styles.limb} style={{ transform: `rotate(${p.elbowR}deg)` }}>
              <line x1={0} y1={0} x2={0} y2={10} {...limbStroke} />
              <circle cx={0} cy={10} r={2.8} fill={WHITE} stroke={GREEN_DEEP} strokeWidth={1.5} />
            </g>
          </g>
        </g>
      </g>

      {/* Chân trái và phải: gốc tại mông, lệch nhẹ 3px để không chồng nhau */}
      <g transform="translate(3,0)">
        <g className={styles.legSwing}>
          <g className={styles.limb} style={{ transform: `rotate(${p.legL}deg)` }}>
            <line x1={0} y1={0} x2={0} y2={12} {...limbStroke} />
            <g transform="translate(0,12)">
              <g className={styles.limb} style={{ transform: `rotate(${p.kneeL}deg)` }}>
                <line x1={0} y1={0} x2={0} y2={11} {...limbStroke} />
                <line x1={-4} y1={11} x2={5} y2={11} {...limbStroke} strokeWidth={3.5} />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g transform="translate(-3,0)">
        <g className={styles.legSwing}>
          <g className={styles.limb} style={{ transform: `rotate(${p.legR}deg)` }}>
            <line x1={0} y1={0} x2={0} y2={12} {...limbStroke} />
            <g transform="translate(0,12)">
              <g className={styles.limb} style={{ transform: `rotate(${p.kneeR}deg)` }}>
                <line x1={0} y1={0} x2={0} y2={11} {...limbStroke} />
                <line x1={-5} y1={11} x2={4} y2={11} {...limbStroke} strokeWidth={3.5} />
              </g>
            </g>
          </g>
        </g>
      </g>

      {/* Đầu to kiểu chibi, xoay nhẹ khi ngồi */}
      <g transform="translate(0,-24)">
        <g className={styles.head} style={{ transform: `rotate(${p.head}deg)` }}>
          <circle cx={0} cy={-20} r={20} fill={WHITE} stroke={GREEN} strokeWidth={3} />
          {/* Tóc đỏ phủ nửa trên đầu */}
          <path d="M-20,-20 A20,20 0 0 1 20,-20 C12,-27 -12,-27 -20,-20 Z" fill={RED} stroke={GREEN_DEEP} strokeWidth={1.2} />
          {/* Mắt */}
          <g>
            <ellipse cx={-7} cy={-18} rx={2.6} ry={3.4} fill={GREEN_DEEP} className={styles.pupil} />
            <ellipse cx={7} cy={-18} rx={2.6} ry={3.4} fill={GREEN_DEEP} className={styles.pupil} />
          </g>
          {/* Miệng cười nhỏ */}
          <path d="M-3,-10 Q0,-7 3,-10" fill="none" stroke={GREEN_DEEP} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
