'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

/**
 * Trình soạn prompt theo định dạng Pika H3 Flex (integrated_multimodal_description):
 * shot theo thứ tự phát, thoại gắn với shot, âm thanh nền và nhạc. Chế độ Builder điền từng ô,
 * chế độ Write sửa thẳng văn bản. Worker đọc lại đúng định dạng này để tách đoạn 5 giây.
 */

export interface PikaShot { at: string; text: string }
export interface PikaLine { shot: number; lang: 'English' | 'Vietnamese'; text: string }
export interface PikaBuilderState { shots: PikaShot[]; lines: PikaLine[]; soundscape: string; music: string }

export const PIKA_HEADER = 'integrated_multimodal_description:';
export const PIKA_MAX_SHOTS = 6;
export const PIKA_MAX_PROMPT = 2000;

/** Giây -> mm:ss.mmm (mốc cắt của Pika). */
export function pikaMmss(sec: number): string {
  const ms = Math.round(sec * 1000);
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(m)}:${p(s)}.${p(r, 3)}`;
}

export function isPikaStructured(text: string): boolean {
  return /integrated_multimodal_description\s*:/i.test(text);
}

export function buildPikaPrompt(st: PikaBuilderState): string {
  const shotLines = st.shots
    .map((sh, i) => ({ sh, i }))
    .filter(({ sh }) => sh.text.trim())
    .map(({ sh, i }) => {
      const body = sh.text.trim().replace(/\s+/g, ' ');
      if (i === 0) return `[Shot 1] ${body}`;
      const t = Number(sh.at);
      const at = sh.at.trim() !== '' && Number.isFinite(t) && t >= 0 ? `At ${pikaMmss(t)}, ` : '';
      return `[Shot ${i + 1}] ${at}${at ? body.charAt(0).toLowerCase() + body.slice(1) : body}`;
    });
  const dialogue = st.lines
    .filter((l) => l.text.trim())
    .map((l) => `(S${l.shot}), <d>[${l.lang}] ${l.text.trim().replace(/\s+/g, ' ')}</d>`);
  return [
    PIKA_HEADER,
    [...shotLines, ...dialogue].join('\n'),
    '',
    'overall_soundscape:',
    st.soundscape.trim() || 'N/A',
    '',
    'non_diegetic_music:',
    st.music.trim() || 'N/A',
  ].join('\n');
}

/** Văn bản thường (không có khung định dạng) lấy làm Shot 1 khi mở Builder. */
export function initialPikaState(value: string): PikaBuilderState {
  return {
    shots: [{ at: '', text: isPikaStructured(value) ? '' : value }],
    lines: [],
    soundscape: '',
    music: '',
  };
}

/** Bỏ khung định dạng và mốc thời gian, còn mô tả cảnh (dùng khi đổi sang dịch vụ khác Pika). */
export function plainFromPikaPrompt(text: string): string {
  if (!isPikaStructured(text)) return text;
  const out: string[] = [];
  let section: 'desc' | 'other' = 'desc';
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) continue;
    if (/^integrated_multimodal_description\s*:/i.test(l)) { section = 'desc'; continue; }
    if (/^(overall_soundscape|non_diegetic_music)\s*:/i.test(l)) { section = 'other'; continue; }
    if (section !== 'desc' || /^\(S\d+\)/i.test(l)) continue;
    out.push(l.replace(/^\[Shot\s*\d+\]\s*(At\s+\d+:\d+(?:\.\d+)?\s*,\s*)?/i, ''));
  }
  return out.join(' ');
}

/** Các lỗi khiến Pika dựng sai hoặc không chạy. Trả về thông báo ngắn, hiển thị ngay trong Builder. */
const VI_LETTERS = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;

export function validatePikaBuilder(st: PikaBuilderState): string[] {
  const out: string[] = [];
  // Cảnh báo (không chặn): Pika bám mô tả tiếng Anh tốt hơn tiếng Việt
  st.shots.forEach((sh, i) => {
    if (VI_LETTERS.test(sh.text)) out.push(`Shot ${i + 1}: nên viết mô tả cảnh bằng tiếng Anh để Pika bám sát hơn.`);
  });
  if (!st.shots[0]?.text.trim()) out.push('Shot 1 cần có mô tả.');
  let last = -1;
  st.shots.forEach((sh, i) => {
    if (i === 0 || sh.at.trim() === '') return;
    const t = Number(sh.at);
    if (!Number.isFinite(t) || t < 0) {
      out.push(`Shot ${i + 1}: mốc giây không hợp lệ.`);
      return;
    }
    if (t <= last) out.push(`Shot ${i + 1}: mốc phải lớn hơn shot trước.`);
    last = t;
  });
  st.lines.forEach((l, i) => {
    if (l.text.trim() && (l.shot < 1 || l.shot > st.shots.length)) {
      out.push(`Lời thoại ${i + 1}: shot ${l.shot} không tồn tại.`);
    }
  });
  return out;
}

interface Props {
  value: string;
  onChange: (next: string) => void;
  locale: Locale;
}

export default function PikaPromptBuilder({ value, onChange, locale }: Props) {
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [mode, setMode] = useState<'builder' | 'write'>('builder');
  const [st, setSt] = useState<PikaBuilderState>(() => initialPikaState(value));
  // Giá trị lần cuối builder hoặc ô Write đã gửi lên cha. Khác giá trị này nghĩa là prompt bị đổi từ ngoài (preset).
  const emitted = useRef(value);

  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    if (!isPikaStructured(value)) setSt(initialPikaState(value));
  }, [value]);

  const update = (next: PikaBuilderState) => {
    setSt(next);
    const out = buildPikaPrompt(next);
    emitted.current = out;
    onChange(out);
  };

  const writeChange = (text: string) => {
    emitted.current = text;
    onChange(text);
  };

  const issues = validatePikaBuilder(st);
  const structured = isPikaStructured(value);
  const writeOk = structured && /\[Shot 1\]/.test(value);

  const setShot = (i: number, patch: Partial<PikaShot>) =>
    update({ ...st, shots: st.shots.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const addShot = () => {
    if (st.shots.length >= PIKA_MAX_SHOTS) return;
    update({ ...st, shots: [...st.shots, { at: '', text: '' }] });
  };
  const removeShot = (i: number) => {
    if (i === 0) return;
    update({
      ...st,
      shots: st.shots.filter((_, k) => k !== i),
      lines: st.lines
        .filter((l) => l.shot !== i + 1)
        .map((l) => (l.shot > i + 1 ? { ...l, shot: l.shot - 1 } : l)),
    });
  };
  const addLine = () => update({ ...st, lines: [...st.lines, { shot: 1, lang: 'English', text: '' }] });
  const setLine = (i: number, patch: Partial<PikaLine>) =>
    update({ ...st, lines: st.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  const removeLine = (i: number) => update({ ...st, lines: st.lines.filter((_, k) => k !== i) });

  const field = 'w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors leading-relaxed';
  const label = 'text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
          {v('Kịch bản (Pika H3 Flex)', 'Script (Pika H3 Flex)')}
        </span>
        <span className="text-[11px] font-mono text-[#94A3B8]">{value.length} / {PIKA_MAX_PROMPT}</span>
      </div>

      <div className="rounded-2xl border border-[#26324D] bg-[#111A2E] p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1 bg-[#0B1220] p-1 rounded-xl border border-[#26324D] w-56">
            {(['builder', 'write'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${mode === m ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
              >
                {m === 'builder' ? 'Builder' : 'Write'}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#64748B]">{v('Mô tả cảnh nên viết tiếng Anh', 'Write scene descriptions in English')}</span>
        </div>

        {mode === 'builder' ? (
          <>
            <div className="space-y-3">
              <span className={label}>{v('Shot theo thứ tự phát', 'Shots in playback order')}</span>
              {st.shots.map((sh, i) => (
                <div key={i} className="grid grid-cols-[64px_1fr] gap-3 items-start">
                  <div className="pt-2 text-xs font-bold text-[#F8FAFC]">Shot {i + 1}</div>
                  <div className="space-y-2">
                    <div className="flex gap-2 items-start">
                      <textarea
                        rows={2}
                        value={sh.text}
                        onChange={(e) => setShot(i, { text: e.target.value })}
                        placeholder={i === 0
                          ? v('Mô tả cảnh bằng tiếng Anh: chủ thể, hành động, ánh sáng, máy quay', 'Describe the scene: subject, action, light, camera')
                          : v('Mô tả shot tiếp theo', 'Describe the next shot')}
                        className={`${field} flex-1`}
                      />
                      {i > 0 && (
                        <button type="button" onClick={() => removeShot(i)} className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F87171]" aria-label={v('Xóa shot', 'Remove shot')}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {i > 0 && (
                      <label className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                        {v('Bắt đầu lúc', 'Starts at')}
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={sh.at}
                          onChange={(e) => setShot(i, { at: e.target.value })}
                          placeholder={v('bỏ trống = tự chia đều', 'blank = auto')}
                          className="w-48 bg-[#0B1220] border border-[#26324D] rounded-lg px-2 py-1 text-xs text-[#F8FAFC] focus:border-[#FF9F1C] outline-none"
                        />
                        {v('giây', 'seconds')}
                      </label>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addShot}
                disabled={st.shots.length >= PIKA_MAX_SHOTS}
                className="text-xs font-bold text-[#FF9F1C] disabled:opacity-40 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> {v('Thêm shot', 'Add a shot')}
              </button>
            </div>

            <div className="space-y-2">
              <span className={label}>{v('Lời thoại (giữ nguyên ngôn ngữ bạn muốn)', 'Dialogue (keep its own language)')}</span>
              {st.lines.map((l, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select value={l.shot} onChange={(e) => setLine(i, { shot: Number(e.target.value) })} className="bg-[#0B1220] border border-[#26324D] rounded-lg px-2 py-2 text-xs text-[#F8FAFC]">
                    {st.shots.map((_, k) => <option key={k} value={k + 1}>Shot {k + 1}</option>)}
                  </select>
                  <select value={l.lang} onChange={(e) => setLine(i, { lang: e.target.value as PikaLine['lang'] })} className="bg-[#0B1220] border border-[#26324D] rounded-lg px-2 py-2 text-xs text-[#F8FAFC]">
                    <option value="English">English</option>
                    <option value="Vietnamese">Tiếng Việt</option>
                  </select>
                  <input value={l.text} onChange={(e) => setLine(i, { text: e.target.value })} placeholder={v('Nội dung lời thoại', 'Dialogue text')} className={`${field} flex-1 py-2`} />
                  <button type="button" onClick={() => removeLine(i)} className="p-2 text-[#94A3B8] hover:text-[#F87171]" aria-label={v('Xóa lời thoại', 'Remove line')}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={addLine} className="text-xs font-bold text-[#FF9F1C] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> {v('Thêm lời thoại', 'Add a line of dialogue')}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className={label}>{v('Âm thanh nền', 'Soundscape')}</span>
                <textarea rows={2} value={st.soundscape} onChange={(e) => update({ ...st, soundscape: e.target.value })} placeholder={v('Ví dụ: gió nhẹ qua cửa sổ, tiếng chim xa', 'e.g. gentle wind through the window')} className={field} />
              </label>
              <label className="space-y-1.5">
                <span className={label}>{v('Nhạc', 'Music')}</span>
                <textarea rows={2} value={st.music} onChange={(e) => update({ ...st, music: e.target.value })} placeholder="N/A" className={field} />
              </label>
            </div>

            {issues.length > 0 && (
              <ul className="text-[11px] text-[#FB923C] space-y-1">
                {issues.map((m) => <li key={m}>• {m}</li>)}
              </ul>
            )}
          </>
        ) : (
          <>
            <textarea
              rows={14}
              value={value}
              maxLength={PIKA_MAX_PROMPT}
              onChange={(e) => writeChange(e.target.value)}
              className={`${field} font-mono text-xs`}
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => update(st)}
                className="text-xs font-bold text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {v('Đặt lại từ Builder', 'Reset from builder')}
              </button>
              <span className={`text-[11px] ${writeOk || !value.trim() ? 'text-[#4ADE80]' : 'text-[#FB923C]'}`}>
                {!value.trim()
                  ? v('Chưa có nội dung', 'Nothing written yet')
                  : writeOk
                    ? v('Định dạng đúng', 'Looks well-formed')
                    : v('Thiếu khung Pika hoặc [Shot 1]: sẽ được dựng thành một shot', 'Missing Pika frame or [Shot 1]: it will run as one shot')}
              </span>
            </div>
          </>
        )}
      </div>
      <p className="text-[11px] text-[#64748B] leading-relaxed">
        {v(
          'Video dài hơn 5 giây được chia đoạn theo mốc shot. Ảnh tham chiếu (nếu có) được dựng thành khung đầu trước khi Pika làm chuyển động.',
          'Videos longer than 5 seconds are split into segments by shot timing. Reference images (if any) become the first frame before Pika animates.'
        )}
      </p>
    </div>
  );
}
