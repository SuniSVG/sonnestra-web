import type { VideoJob } from '@/lib/types';
import { parseMinimalResult, type MinimalAspect, type MinimalTemplate, type MinimalAdsOptions } from './contract';

/** Một shot trong thư viện tổng, kèm thông tin của video đã tạo ra nó. */
export interface LibraryShot {
  key: string;
  jobId: string;
  index: number;
  duration: number;
  line: string;
  kind: 'text' | 'chart';
  prompt: string;
  createdAt: string;
  /** Tên giọng, hoặc nhãn cho job cũ / mặc định. */
  voice: string;
  template: MinimalTemplate;
  aspectRatio: MinimalAspect;
  hasCombined: boolean;
}

export interface LibraryFilter {
  query?: string;
  voice?: string;
  template?: MinimalTemplate | '';
  aspectRatio?: MinimalAspect | '';
}

export const DEFAULT_VOICE_LABEL = 'Mặc định';

/** Tên giọng hiển thị. Job cũ chỉ có gender thì ghi rõ là giọng cũ. */
export function voiceLabelOf(ma: MinimalAdsOptions | undefined): string {
  if (ma?.voice) return ma.voice;
  if (ma?.gender === 'nu') return 'Nữ (cũ)';
  if (ma?.gender === 'nam') return 'Nam (cũ)';
  return DEFAULT_VOICE_LABEL;
}

/** Gom mọi shot của các video Minimal Ads đã xong thành một danh sách phẳng, mới nhất trước. */
export function buildShotLibrary(jobs: VideoJob[]): LibraryShot[] {
  const out: LibraryShot[] = [];
  for (const job of jobs) {
    if (job.kind !== 'minimal_ads' || job.status !== 'done') continue;
    const result = parseMinimalResult(job.result_text);
    if (!result) continue;
    const ma = job.options?.minimalAds;
    const timeline = new Map(result.timeline.map((t) => [t.index, t]));
    for (const shot of result.shots) {
      const t = timeline.get(shot.index);
      out.push({
        key: `${job.id}:${shot.index}`,
        jobId: job.id,
        index: shot.index,
        duration: shot.duration,
        line: t?.line ?? '',
        kind: t?.kind === 'chart' ? 'chart' : 'text',
        prompt: job.prompt,
        createdAt: job.created_at,
        voice: voiceLabelOf(ma),
        template: ma?.template ?? 'minimal',
        aspectRatio: ma?.aspectRatio ?? job.options?.aspectRatio ?? '9:16',
        hasCombined: !!job.output_key,
      });
    }
  }
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.index - b.index));
}

/** Lọc thư viện. Tìm theo nội dung câu và prompt, không phân biệt hoa thường. */
export function filterShotLibrary(shots: LibraryShot[], f: LibraryFilter): LibraryShot[] {
  const q = (f.query ?? '').trim().toLowerCase();
  return shots.filter((s) => {
    if (f.voice && s.voice !== f.voice) return false;
    if (f.template && s.template !== f.template) return false;
    if (f.aspectRatio && s.aspectRatio !== f.aspectRatio) return false;
    if (q && !s.line.toLowerCase().includes(q) && !s.prompt.toLowerCase().includes(q)) return false;
    return true;
  });
}
