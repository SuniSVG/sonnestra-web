'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { musicCreditCost, MUSIC_MIN_SECONDS, MUSIC_MAX_SECONDS } from '@/config/pricing';
import { pick } from '@/lib/i18n/pick';

type Mode = 'simple' | 'studio';

/** Thẻ đoạn của Space. Thẻ chỉ đứng một dòng riêng, lời hát viết ở các dòng khác. */
const SECTION_TAGS = ['intro', 'verse', 'pre-chorus', 'chorus', 'post-chorus', 'bridge', 'instrumental', 'solo', 'outro'];

export default function MusicPage() {
  const locale = useLocale();
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{pick(locale, { en: 'Loading...', vi: 'Đang tải...' })}</div>}>
          <AuthGate
            next="/music"
            title={pick(locale, { en: 'Sign in to create music', vi: 'Đăng nhập để tạo nhạc' })}
            description={
              pick(locale, { en: 'Songs are created with Artes 1.0 Music and tokens are deducted from your account. Sign in to start.', vi: 'Bài nhạc được tạo bằng Artes 1.0 Music và trừ token trên tài khoản của bạn. Đăng nhập để bắt đầu.' })
            }
          >
            <MusicContent />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

function MusicContent() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const router = useRouter();
  const searchParams = useSearchParams();
  // Nhận mô tả từ màn Studio (/music?prompt=...)
  const initialPrompt = searchParams.get('prompt') ?? '';
  const [mode, setMode] = useState<Mode>('simple');
  const [title, setTitle] = useState('');
  // Simple
  const [description, setDescription] = useState(initialPrompt);
  const [instrumental, setInstrumental] = useState(false);
  // Lời (dùng chung cho cả hai chế độ)
  const [lyrics, setLyrics] = useState('');
  // Studio
  const [globalMeta, setGlobalMeta] = useState('');
  const [vocals, setVocals] = useState('');
  const [arrangement, setArrangement] = useState('');
  // Chung
  const [duration, setDuration] = useState(60);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [randomizeSeed, setRandomizeSeed] = useState(true);
  const [seed, setSeed] = useState(0);
  const [headroom, setHeadroom] = useState(0);
  const [steps, setSteps] = useState(30);
  const [guidance, setGuidance] = useState(1.7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cost = musicCreditCost(duration);
  const field = 'w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none';
  const label = 'text-xs font-bold uppercase tracking-wider text-[#F8FAFC]';
  const hint = 'text-[11px] text-[#64748B] leading-relaxed';
  const numberField = `${field} p-2.5 py-2`;

  const insertTag = (tag: string) => {
    setLyrics((cur) => (cur.trim() ? `${cur.replace(/\s+$/, '')}\n\n[${tag}]\n` : `[${tag}]\n`));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const desc = description.trim();
    const music = mode === 'simple'
      ? {
          mode,
          ...(title.trim() ? { title: title.trim() } : {}),
          description: desc,
          ...(lyrics.trim() && !instrumental ? { lyrics: lyrics.trim() } : {}),
          instrumental,
        }
      : {
          mode,
          ...(title.trim() ? { title: title.trim() } : {}),
          description: desc,
          ...(lyrics.trim() ? { lyrics: lyrics.trim() } : {}),
          ...(globalMeta.trim() ? { globalMeta: globalMeta.trim() } : {}),
          ...(vocals.trim() ? { vocals: vocals.trim() } : {}),
          ...(arrangement.trim() ? { arrangement: arrangement.trim() } : {}),
          instrumental: false,
        };
    const promptText = desc;
    if (promptText.length < 10) {
      setError(v('Mô tả bài hát phải có ít nhất 10 ký tự.', 'The song description must be at least 10 characters.'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          kind: 'music',
          music: {
            ...music,
            duration,
            randomizeSeed,
            ...(randomizeSeed ? {} : { seed }),
            headroom,
            steps,
            guidance,
          },
          duration: '5s',
          aspectRatio: '16:9',
          resolution: '720p',
          style: 'cinematic',
          pipeline: 'text_to_video',
          service: 'pika',
          referenceImages: [],
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.job?.id) {
        setError(data?.error?.message ?? v('Không tạo được bài nhạc.', 'Could not create the song.'));
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setError(v('Lỗi mạng. Vui lòng thử lại.', 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{v('Tạo nhạc', 'Create music')}</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            {mode === 'simple'
              ? v('Mô tả không khí, thể loại và nhịp. Thêm lời nếu muốn hát.', 'Describe the mood, genre and tempo. Add lyrics if you want vocals.')
              : v('Kiểm soát đầy đủ: lời theo đoạn, thông số âm nhạc, giọng hát và phối khí.', 'Full control: lyrics by section, musical metadata, vocals and arrangement.')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-[#111A2E] p-1 rounded-xl border border-[#26324D] w-48">
          {(['simple', 'studio'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${mode === m ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
            >
              {m === 'simple' ? 'Simple' : 'Studio'}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <label className="block space-y-1.5">
          <span className={label}>{v('Tiêu đề (tùy chọn)', 'Title (optional)')}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className={field} />
        </label>

        <label className="block space-y-1.5">
          <span className={label}>{v('Mô tả bài hát (bắt buộc)', 'Song description (required)')}</span>
          <textarea
            rows={4}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={v('Ví dụ: synth-pop êm, nhịp 120, không khí đêm lái xe trên phố neon', 'e.g. soft synth-pop, 120 BPM, a night drive through neon streets')}
            className={field}
          />
          <span className={hint}>{v('Mô tả chung cho bài hát, dùng ở cả hai chế độ. Tối thiểu 10 ký tự.', 'General song description, used in both modes. At least 10 characters.')}</span>
        </label>

        {mode === 'simple' && (
          <>
            <label className="flex items-center justify-between gap-4 rounded-xl border border-[#26324D] bg-[#111A2E] p-3.5 cursor-pointer">
              <span>
                <span className="block text-sm font-bold">{v('Nhạc không lời', 'Instrumental')}</span>
                <span className={hint}>{v('Bật thì không có giọng hát.', 'When on, the track has no vocals.')}</span>
              </span>
              <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} className="h-4 w-4 accent-[#FF9F1C]" />
            </label>
          </>
        )}

        {(mode === 'studio' || !instrumental) && (
          <div className="space-y-2">
            <span className={label}>{v('Lời', 'Lyrics')} {mode === 'simple' && <span className="text-[#64748B] normal-case font-normal">({v('tùy chọn', 'optional')})</span>}</span>
            {mode === 'studio' && (
              <div className="flex flex-wrap gap-1.5">
                {SECTION_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => insertTag(t)}
                    className="px-2.5 py-1 rounded-lg border border-[#26324D] bg-[#111A2E] text-[11px] font-mono text-[#FF9F1C] hover:border-[#FF9F1C]"
                  >
                    [{t}]
                  </button>
                ))}
              </div>
            )}
            <textarea
              rows={8}
              maxLength={3000}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder={'[verse]\n...\n[chorus]\n...'}
              className={`${field} font-mono text-xs`}
            />
            <span className={hint}>
              {v('Thẻ đoạn nằm riêng một dòng. Chỉ viết lời ở đây; nhịp, nhạc cụ và cảm xúc đặt ở các ô bên dưới.',
                 'Section tags sit alone on their own line. Write only words here; tempo, instruments and mood go in the fields below.')}
            </span>
          </div>
        )}

        {mode === 'studio' && (
          <>
            <label className="block space-y-1.5">
              <span className={label}>{v('Thông số chung', 'Global metadata')}</span>
              <textarea rows={5} maxLength={3000} value={globalMeta} onChange={(e) => setGlobalMeta(e.target.value)}
                placeholder={v('Thể loại, BPM, hợp âm, diễn biến cảm xúc, bối cảnh, cách mix', 'Genre, BPM, key and scale, emotional arc, scenario, production')} className={field} />
            </label>
            <label className="block space-y-1.5">
              <span className={label}>{v('Chi tiết giọng hát', 'Vocal details')}</span>
              <textarea rows={3} maxLength={3000} value={vocals} onChange={(e) => setVocals(e.target.value)}
                placeholder={v('Giới tính, âm sắc, cách hát từng đoạn, hòa giọng, hiệu ứng', 'Gender, timbre, style per section, harmonies, effects')} className={field} />
            </label>
            <label className="block space-y-1.5">
              <span className={label}>{v('Phối khí', 'Arrangement')}</span>
              <textarea rows={5} maxLength={3000} value={arrangement} onChange={(e) => setArrangement(e.target.value)}
                placeholder={v('Nhạc cụ theo đoạn, groove, bass, lớp âm, hiệu ứng không gian', 'Instruments per section, groove, bass, textures, spatial effects')} className={field} />
            </label>
          </>
        )}

        <label className="block space-y-2">
          <span className="flex justify-between text-xs font-bold uppercase tracking-wider">
            <span>{v('Thời lượng tối đa', 'Maximum song duration')}</span>
            <span className="font-mono text-[#FF9F1C]">{duration}s</span>
          </span>
          <input
            type="range"
            min={MUSIC_MIN_SECONDS}
            max={MUSIC_MAX_SECONDS}
            step={5}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full accent-[#FF9F1C]"
          />
        </label>

        <div className="rounded-xl border border-[#26324D] bg-[#111A2E]">
          <button type="button" onClick={() => setShowAdvanced((x) => !x)} className="w-full flex justify-between items-center px-4 py-3 text-xs font-bold uppercase tracking-wider">
            <span>{v('Nâng cao', 'Advanced')}</span>
            <span className="text-[#94A3B8]">{showAdvanced ? '▲' : '▼'}</span>
          </button>
          {showAdvanced && (
            <div className="px-4 pb-4 grid sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 sm:col-span-2 flex items-center gap-3 text-sm">
                <input type="checkbox" checked={randomizeSeed} onChange={(e) => setRandomizeSeed(e.target.checked)} className="h-4 w-4 accent-[#FF9F1C]" />
                <span>{v('Seed ngẫu nhiên', 'Randomize seed')}</span>
              </label>
              {!randomizeSeed && (
                <label className="space-y-1.5">
                  <span className={label}>Seed</span>
                  <input type="number" min={0} value={seed} onChange={(e) => setSeed(Number(e.target.value))} className={numberField} />
                </label>
              )}
              <label className="space-y-1.5">
                <span className={label}>{v('Đệm đầu ra (giây)', 'Playback headroom (s)')}</span>
                <input type="number" min={0} max={10} step={0.5} value={headroom} onChange={(e) => setHeadroom(Number(e.target.value))} className={numberField} />
              </label>
              <label className="space-y-1.5">
                <span className={label}>{v('Số bước flow-matching mỗi đoạn', 'Flow-matching steps per chunk')}</span>
                <input type="number" min={1} max={100} value={steps} onChange={(e) => setSteps(Number(e.target.value))} className={numberField} />
              </label>
              <label className="space-y-1.5">
                <span className={label}>{v('Hệ số guidance', 'Guidance scale')}</span>
                <input type="number" min={0} max={10} step={0.1} value={guidance} onChange={(e) => setGuidance(Number(e.target.value))} className={numberField} />
              </label>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-[#F87171]">{error}</p>}

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-[#94A3B8]">{v(`Chi phí: ${cost} token`, `Cost: ${cost} tokens`)}</span>
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-3 px-6 rounded-xl font-bold text-sm disabled:opacity-50"
          >
            {submitting ? v('Đang gửi...', 'Sending...') : v('Tạo nhạc', 'Generate')}
          </button>
        </div>
      </form>
    </div>
  );
}
