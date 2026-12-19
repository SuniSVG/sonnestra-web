/**
 * Danh sách giọng VieNeu-TTS v3 Turbo (25 giọng preset).
 * Dữ liệu nằm ở public/vieneu/voices.json, lấy từ voices_v3_turbo.json của SDK vieneu 3.8.3.
 * Mỗi giọng có speaker_emb (192 số) và codes (khung mã codec làm ngữ cảnh tham chiếu),
 * nên không cần speaker encoder để nhân bản giọng.
 */

import { VOICES_URL } from './constants';

export interface VoicePreset {
  description: string;
  featured?: number;
  gender: 'male' | 'female';
  region: string;
  style: string;
  speaker_emb: number[];
  /** (T, n_vq) mã codec của đoạn tham chiếu. */
  codes: number[][];
}

export interface VoiceCatalog {
  default_voice: string;
  presets: Record<string, VoicePreset>;
  meta?: { count?: number; note?: string };
}

/** Thông tin giọng đủ để hiển thị, không kèm dữ liệu nặng. */
export interface VoiceInfo {
  id: string;
  description: string;
  gender: 'male' | 'female';
  region: string;
  style: string;
  /** Thứ tự nổi bật do biên tập viên đặt (1..10), null nếu không nổi bật. */
  featured: number | null;
}

/** Tên cũ vẫn dùng được, theo ghi chú trong voices_v3_turbo.json. */
export const VOICE_ALIASES: Record<string, string> = {
  'Minh Quân': 'Hải Đăng',
  'Minh Quân Pro': 'Hải Đăng',
};

export const GENDER_LABEL: Record<VoiceInfo['gender'], string> = {
  male: 'Nam',
  female: 'Nữ',
};

export const STYLE_LABEL: Record<string, string> = {
  tu_nhien: 'Tự nhiên',
  doc_truyen: 'Kể chuyện',
  tin_tuc: 'Tin tức',
};

/** Nhãn tiếng Anh cho giao diện EN. Dữ liệu giọng gốc vẫn là tiếng Việt. */
export const GENDER_LABEL_EN: Record<VoiceInfo['gender'], string> = {
  male: 'Male',
  female: 'Female',
};

export const STYLE_LABEL_EN: Record<string, string> = {
  tu_nhien: 'Natural',
  doc_truyen: 'Storytelling',
  tin_tuc: 'News',
};

export function resolveVoiceId(id: string | null | undefined, catalog: VoiceCatalog): string {
  const wanted = (id ?? '').trim();
  if (wanted && catalog.presets[wanted]) return wanted;
  const alias = VOICE_ALIASES[wanted];
  if (alias && catalog.presets[alias]) return alias;
  if (catalog.presets[catalog.default_voice]) return catalog.default_voice;
  return Object.keys(catalog.presets)[0] ?? '';
}

/** Sắp xếp: giọng nổi bật trước (theo số thứ tự), còn lại theo tên tiếng Việt. */
export function listVoices(catalog: VoiceCatalog): VoiceInfo[] {
  const infos: VoiceInfo[] = Object.entries(catalog.presets).map(([id, p]) => ({
    id,
    description: p.description,
    gender: p.gender === 'female' ? 'female' : 'male',
    region: p.region,
    style: p.style,
    featured: typeof p.featured === 'number' ? p.featured : null,
  }));
  return infos.sort((a, b) => {
    if (a.featured !== null && b.featured !== null) return a.featured - b.featured;
    if (a.featured !== null) return -1;
    if (b.featured !== null) return 1;
    return a.id.localeCompare(b.id, 'vi');
  });
}

let catalogPromise: Promise<VoiceCatalog> | null = null;

/** Tải danh sách giọng một lần cho cả phiên. Lỗi mạng thì xoá cache để thử lại. */
export function loadVoiceCatalog(): Promise<VoiceCatalog> {
  if (!catalogPromise) {
    catalogPromise = fetch(VOICES_URL, { cache: 'force-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được danh sách giọng (${res.status})`);
        return res.json() as Promise<VoiceCatalog>;
      })
      .catch((err) => {
        catalogPromise = null;
        throw err;
      });
  }
  return catalogPromise;
}
