import type { SubtitleCue, SubtitleDisplayMode } from '@/lib/localsub/types';
import { cueLineParts } from '@/lib/localsub/subtitle-format';

/**
 * Kiểu phụ đề cá nhân hóa + sinh file ASS để đốt vào video bằng FFmpeg.
 * Mọi kích thước tính theo khung tham chiếu REF_WIDTH x REF_HEIGHT, libass tự co theo độ phân giải video.
 */

export const REF_WIDTH = 1280;
export const REF_HEIGHT = 720;

export type SubtitlePosition = 'bottom' | 'middle' | 'top';

export interface SubtitleStyle {
  mode: SubtitleDisplayMode;
  fontSize: number; // px trong khung 1280x720
  bold: boolean;
  italic: boolean;
  textColor: string; // #RRGGBB
  outlineColor: string; // #RRGGBB
  outlineWidth: number; // 0-6
  boxEnabled: boolean; // nền hộp thay cho viền
  boxColor: string; // #RRGGBB
  boxOpacity: number; // 0-100 (100 = đục hoàn toàn)
  secondaryScale: number; // 50-100 (% cỡ chữ của dòng gốc, chỉ dùng ở bilingual-small)
  position: SubtitlePosition;
  marginV: number; // 0-200
  autoFit: boolean; // co dòng dài cho vừa khung
  maxWidthPct: number; // 50-100 (% chiều rộng video)
  autoStretch: boolean; // kéo dài câu quá ngắn cho đủ thời gian đọc
  fadeMs: number; // 0-1000
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  mode: 'translated',
  fontSize: 36,
  bold: false,
  italic: false,
  textColor: '#FFFFFF',
  outlineColor: '#000000',
  outlineWidth: 2,
  boxEnabled: false,
  boxColor: '#000000',
  boxOpacity: 60,
  secondaryScale: 70,
  position: 'bottom',
  marginV: 40,
  autoFit: true,
  maxWidthPct: 90,
  autoStretch: true,
  fadeMs: 150,
};

export const SUBTITLE_MODE_OPTIONS: { id: SubtitleDisplayMode; vi: string; en: string }[] = [
  { id: 'translated', vi: 'Chỉ bản dịch', en: 'Translation only' },
  { id: 'original', vi: 'Chỉ bản gốc', en: 'Original only' },
  { id: 'bilingual', vi: 'Song ngữ: dịch trên, gốc dưới', en: 'Bilingual: translation on top' },
  { id: 'bilingual-reversed', vi: 'Song ngữ: gốc trên, dịch dưới', en: 'Bilingual: original on top' },
  { id: 'bilingual-small', vi: 'Song ngữ: dòng gốc nhỏ hơn', en: 'Bilingual: smaller original line' },
];

export const SUBTITLE_STYLE_STORAGE_KEY = 'sonnestra.subtitleStyle.v1';

// Noto Sans: ước lượng độ rộng trung bình một ký tự theo em (đủ chính xác để quyết định co chữ)
const CHAR_EM = 0.56;
const BOLD_FACTOR = 1.06;
const MIN_FIT_SCALE = 0.55;
// Tốc độ đọc thoải mái (ký tự/giây) và thời gian tối thiểu cho một câu
const READ_CHARS_PER_SEC = 17;
const MIN_CUE_SECONDS = 1.2;
const TAIL_GAP = 0.05;

const MODE_IDS = SUBTITLE_MODE_OPTIONS.map((o) => o.id);
const POSITIONS: SubtitlePosition[] = ['bottom', 'middle', 'top'];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function num(value: unknown, lo: number, hi: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function hex(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_RE.test(value) ? value : fallback;
}

/** Đọc cài đặt từ localStorage hoặc nguồn không tin cậy: giá trị sai được thay bằng mặc định. */
export function sanitizeSubtitleStyle(input: unknown): SubtitleStyle {
  const o: Record<string, unknown> = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const d = DEFAULT_SUBTITLE_STYLE;
  return {
    mode: MODE_IDS.includes(o.mode as SubtitleDisplayMode) ? (o.mode as SubtitleDisplayMode) : d.mode,
    fontSize: num(o.fontSize, 16, 96, d.fontSize),
    bold: bool(o.bold, d.bold),
    italic: bool(o.italic, d.italic),
    textColor: hex(o.textColor, d.textColor),
    outlineColor: hex(o.outlineColor, d.outlineColor),
    outlineWidth: num(o.outlineWidth, 0, 6, d.outlineWidth),
    boxEnabled: bool(o.boxEnabled, d.boxEnabled),
    boxColor: hex(o.boxColor, d.boxColor),
    boxOpacity: num(o.boxOpacity, 0, 100, d.boxOpacity),
    secondaryScale: num(o.secondaryScale, 50, 100, d.secondaryScale),
    position: POSITIONS.includes(o.position as SubtitlePosition) ? (o.position as SubtitlePosition) : d.position,
    marginV: num(o.marginV, 0, 200, d.marginV),
    autoFit: bool(o.autoFit, d.autoFit),
    maxWidthPct: num(o.maxWidthPct, 50, 100, d.maxWidthPct),
    autoStretch: bool(o.autoStretch, d.autoStretch),
    fadeMs: num(o.fadeMs, 0, 1000, d.fadeMs),
  };
}

export interface CueLine {
  text: string;
  size: number; // px trong khung 1280x720, đã co nếu cần
}

export function estimateLineWidth(text: string, size: number, bold: boolean): number {
  return Array.from(text).length * size * CHAR_EM * (bold ? BOLD_FACTOR : 1);
}

/** Tính cỡ chữ cuối cùng của từng dòng. Khi autoFit bật, cả câu được co cùng một tỉ lệ để giữ đồng đều. */
export function layoutCueLines(lines: string[], style: SubtitleStyle): CueLine[] {
  const base = lines.map((text, i) => ({
    text,
    size: i === 1 && style.mode === 'bilingual-small' ? (style.fontSize * style.secondaryScale) / 100 : style.fontSize,
  }));
  let k = 1;
  if (style.autoFit && base.length > 0) {
    const maxW = (REF_WIDTH * style.maxWidthPct) / 100;
    const widest = Math.max(0, ...base.map((l) => estimateLineWidth(l.text, l.size, style.bold)));
    if (widest > maxW) k = Math.max(MIN_FIT_SCALE, maxW / widest);
  }
  return base.map((l) => ({ text: l.text, size: Math.round(l.size * k) }));
}

/** Kéo dài end của câu quá ngắn để kịp đọc, nhưng không chồng lên câu kế tiếp. */
export function stretchCueTimings(cues: SubtitleCue[], enabled: boolean): SubtitleCue[] {
  if (!enabled) return cues;
  return cues.map((cue, i) => {
    const text = cue.translatedText?.trim() || cue.text.trim();
    const need = Math.max(MIN_CUE_SECONDS, Array.from(text).length / READ_CHARS_PER_SEC);
    const next = cues[i + 1];
    const cap = next ? next.start - TAIL_GAP : Infinity;
    const wanted = Math.max(cue.end, cue.start + need);
    return { ...cue, end: Math.max(cue.end, Math.min(wanted, cap)) };
  });
}

function toAssColor(hexColor: string, alpha: number): string {
  const r = hexColor.slice(1, 3);
  const g = hexColor.slice(3, 5);
  const b = hexColor.slice(5, 7);
  const a = Math.min(255, Math.max(0, Math.round(alpha))).toString(16).padStart(2, '0');
  // ASS dùng thứ tự &HAABBGGRR, alpha 00 = đục, FF = trong suốt
  return `&H${a}${b}${g}${r}`.toUpperCase();
}

function opacityToAlpha(opacity: number): number {
  return (1 - opacity / 100) * 255;
}

function assTime(sec: number): string {
  const total = Math.max(0, Math.round(Math.max(0, sec) * 100));
  const cs = total % 100;
  const s = Math.floor(total / 100) % 60;
  const m = Math.floor(total / 6000) % 60;
  const h = Math.floor(total / 360000);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(s: string): string {
  // Ký tự { } và \ có nghĩa trong ASS nên bỏ, xuống dòng đổi thành \N
  return s.replace(/[{}]/g, '').replace(/\\/g, '/').replace(/\r?\n/g, '\\N');
}

export function buildAssFile(cues: SubtitleCue[], style: SubtitleStyle): string {
  const align = style.position === 'top' ? 8 : style.position === 'middle' ? 5 : 2;
  const boxed = style.boxEnabled;
  // Với BorderStyle=3, libass vẽ hộp bằng OutlineColour và dùng Outline làm phần đệm quanh chữ
  const outlineColour = boxed
    ? toAssColor(style.boxColor, opacityToAlpha(style.boxOpacity))
    : toAssColor(style.outlineColor, 0);
  const outline = boxed ? Math.max(4, style.outlineWidth + 4) : style.outlineWidth;

  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${REF_WIDTH}`,
    `PlayResY: ${REF_HEIGHT}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,Noto Sans,${style.fontSize},${toAssColor(style.textColor, 0)},&H000000FF,${outlineColour},&H00000000,${style.bold ? -1 : 0},${style.italic ? -1 : 0},0,0,100,100,0,0,${boxed ? 3 : 1},${outline},0,${align},40,40,${style.marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const fade = style.fadeMs > 0 ? `\\fad(${style.fadeMs},${style.fadeMs})` : '';
  const events: string[] = [];
  for (const cue of stretchCueTimings(cues, style.autoStretch)) {
    const lines = cueLineParts(cue, style.mode);
    if (lines.length === 0) continue;
    const body = layoutCueLines(lines, style)
      .map((l, i) => `{${i === 0 ? fade : ''}\\fs${l.size}}${escapeAssText(l.text)}`)
      .join('\\N');
    const end = Math.max(cue.end, cue.start + 0.1);
    events.push(`Dialogue: 0,${assTime(cue.start)},${assTime(end)},Default,,0,0,0,,${body}`);
  }

  return [...header, ...events].join('\n') + '\n';
}
