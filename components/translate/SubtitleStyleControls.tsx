import React, { type CSSProperties } from 'react';
import {
  REF_WIDTH,
  SUBTITLE_MODE_OPTIONS,
  type CueLine,
  type SubtitlePosition,
  type SubtitleStyle,
} from '@/lib/localsub/subtitle-style';

type T = (vi: string, en: string) => string;

const SELECT = 'rounded-lg border border-[#26324D] bg-[#0B1220] px-2 py-1';
const ROW = 'flex flex-wrap items-center gap-x-5 gap-y-3 text-sm';
const LABEL = 'inline-flex items-center gap-2';
const COLOR = 'h-7 w-10 cursor-pointer rounded border border-[#26324D] bg-transparent disabled:opacity-40';

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (n: number) => void;
}) {
  return (
    <label className={`${LABEL} ${disabled ? 'opacity-40' : ''}`}>
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-[#34D399]"
      />
      <span className="w-16 tabular-nums text-[#94A3B8]">
        {value}
        {unit}
      </span>
    </label>
  );
}

interface ControlsProps {
  style: SubtitleStyle;
  showOnVideo: boolean;
  onShowChange: (v: boolean) => void;
  onChange: (patch: Partial<SubtitleStyle>) => void;
  onReset: () => void;
  v: T;
}

export function SubtitleStyleControls({ style, showOnVideo, onShowChange, onChange, onReset, v }: ControlsProps) {
  const positions: { id: SubtitlePosition; vi: string; en: string }[] = [
    { id: 'bottom', vi: 'Dưới', en: 'Bottom' },
    { id: 'middle', vi: 'Giữa', en: 'Middle' },
    { id: 'top', vi: 'Trên', en: 'Top' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#E2E8F0]">{v('Điều chỉnh phụ đề', 'Subtitle settings')}</p>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-[#26324D] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-white/[0.05]"
        >
          {v('Khôi phục mặc định', 'Reset to default')}
        </button>
      </div>

      <div className={ROW}>
        <label className={LABEL}>
          <input type="checkbox" checked={showOnVideo} onChange={(e) => onShowChange(e.target.checked)} />
          {v('Hiện phụ đề trên video', 'Show subtitles on video')}
        </label>
        <label className={LABEL}>
          {v('Chế độ', 'Mode')}
          <select value={style.mode} onChange={(e) => onChange({ mode: e.target.value as SubtitleStyle['mode'] })} className={SELECT}>
            {SUBTITLE_MODE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {v(o.vi, o.en)}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL}>
          {v('Vị trí', 'Position')}
          <select value={style.position} onChange={(e) => onChange({ position: e.target.value as SubtitlePosition })} className={SELECT}>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {v(p.vi, p.en)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={ROW}>
        <Slider label={v('Cỡ chữ', 'Font size')} value={style.fontSize} min={16} max={96} onChange={(n) => onChange({ fontSize: n })} />
        <Slider label={v('Lề dọc', 'Vertical margin')} value={style.marginV} min={0} max={200} onChange={(n) => onChange({ marginV: n })} />
        <Slider
          label={v('Cỡ dòng gốc', 'Original line size')}
          value={style.secondaryScale}
          min={50}
          max={100}
          unit="%"
          disabled={style.mode !== 'bilingual-small'}
          onChange={(n) => onChange({ secondaryScale: n })}
        />
      </div>

      <div className={ROW}>
        <label className={LABEL}>
          <input type="checkbox" checked={style.bold} onChange={(e) => onChange({ bold: e.target.checked })} />
          {v('Đậm', 'Bold')}
        </label>
        <label className={LABEL}>
          <input type="checkbox" checked={style.italic} onChange={(e) => onChange({ italic: e.target.checked })} />
          {v('Nghiêng', 'Italic')}
        </label>
        <label className={LABEL}>
          {v('Màu chữ', 'Text color')}
          <input type="color" value={style.textColor} onChange={(e) => onChange({ textColor: e.target.value })} className={COLOR} />
        </label>
        <label className={LABEL}>
          {v('Màu viền', 'Outline color')}
          <input
            type="color"
            value={style.outlineColor}
            disabled={style.boxEnabled}
            onChange={(e) => onChange({ outlineColor: e.target.value })}
            className={COLOR}
          />
        </label>
        <Slider label={v('Độ dày viền', 'Outline width')} value={style.outlineWidth} min={0} max={6} disabled={style.boxEnabled} onChange={(n) => onChange({ outlineWidth: n })} />
      </div>

      <div className={ROW}>
        <label className={LABEL}>
          <input type="checkbox" checked={style.boxEnabled} onChange={(e) => onChange({ boxEnabled: e.target.checked })} />
          {v('Nền hộp (thay cho viền)', 'Background box (instead of outline)')}
        </label>
        <label className={LABEL}>
          {v('Màu nền', 'Box color')}
          <input type="color" value={style.boxColor} disabled={!style.boxEnabled} onChange={(e) => onChange({ boxColor: e.target.value })} className={COLOR} />
        </label>
        <Slider label={v('Độ đục nền', 'Box opacity')} value={style.boxOpacity} min={0} max={100} unit="%" disabled={!style.boxEnabled} onChange={(n) => onChange({ boxOpacity: n })} />
      </div>

      <div className={ROW}>
        <label className={LABEL}>
          <input type="checkbox" checked={style.autoFit} onChange={(e) => onChange({ autoFit: e.target.checked })} />
          {v('Tự co chữ dòng dài cho vừa khung', 'Auto-shrink long lines to fit')}
        </label>
        <Slider label={v('Độ rộng tối đa', 'Max width')} value={style.maxWidthPct} min={50} max={100} unit="%" disabled={!style.autoFit} onChange={(n) => onChange({ maxWidthPct: n })} />
        <label className={LABEL}>
          <input type="checkbox" checked={style.autoStretch} onChange={(e) => onChange({ autoStretch: e.target.checked })} />
          {v('Tự kéo dài câu quá ngắn (đủ thời gian đọc)', 'Auto-extend short lines (enough reading time)')}
        </label>
        <Slider label={v('Mờ dần', 'Fade')} value={style.fadeMs} min={0} max={1000} step={50} unit=" ms" onChange={(n) => onChange({ fadeMs: n })} />
      </div>
    </div>
  );
}

/**
 * Xem trước gần đúng. Đơn vị cqw (theo chiều rộng video) để khớp tỉ lệ với file ASS.
 * Co chữ và độ đậm/nghiêng dùng cùng layout như khi xuất.
 */
export function SubtitlePreviewOverlay({ lines, style }: { lines: CueLine[]; style: SubtitleStyle }) {
  const px = (value: number) => `${(value / REF_WIDTH) * 100}cqw`;
  // Dọc theo khung 16:9: 1px tham chiếu theo chiều cao = 9/16 * 100 / 720 cqw
  const marginCss = `${style.marginV * 0.078125}cqw`;

  const placement: CSSProperties =
    style.position === 'top'
      ? { top: marginCss }
      : style.position === 'middle'
        ? { top: '50%', transform: 'translateY(-50%)' }
        : { bottom: marginCss };

  const outlineShadow = style.boxEnabled
    ? 'none'
    : [
        [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1],
      ]
        .map(([x, y]) => `${px(x * style.outlineWidth)} ${px(y * style.outlineWidth)} 0 ${style.outlineColor}`)
        .join(', ');

  const boxCss: CSSProperties = style.boxEnabled
    ? {
        backgroundColor: hexToRgba(style.boxColor, style.boxOpacity / 100),
        padding: `${px(style.outlineWidth + 4)} ${px(12)}`,
        borderRadius: px(6),
      }
    : {};

  return (
    <div className="pointer-events-none absolute inset-0" style={{ containerType: 'inline-size' }}>
      <div
        className="absolute left-0 right-0 flex justify-center px-4"
        style={placement}
      >
        <div
          style={{
            maxWidth: `${style.maxWidthPct}%`,
            textAlign: 'center',
            color: style.textColor,
            fontFamily: '"Noto Sans", system-ui, sans-serif',
            fontWeight: style.bold ? 700 : 400,
            fontStyle: style.italic ? 'italic' : 'normal',
            lineHeight: 1.25,
            textShadow: outlineShadow,
            ...boxCss,
          }}
        >
          {lines.map((line, i) => (
            <div key={i} style={{ fontSize: px(line.size), whiteSpace: 'pre-wrap' }}>
              {line.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
