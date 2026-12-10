import type { ZaloMessage } from './zalo-types';

export interface VieNeuVoicePreset {
  id: string;
  vieneuName: string;
  label: string;
  gender: 'male' | 'female';
  region: 'Bắc' | 'Trung' | 'Nam';
  description: string;
  featured?: boolean;
}

export const DEFAULT_VIENEU_VOICE_ID = 'Hải Đăng';

/**
 * 25 giọng đọc dựng sẵn chính thức của VieNeu-TTS v3 Turbo (GitHub: pnnbao97/VieNeu-TTS)
 */
export const VIENEU_VOICES: VieNeuVoicePreset[] = [
  {
    id: 'Hải Đăng',
    vieneuName: 'Hải Đăng',
    label: 'Hải Đăng (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tự nhiên',
    featured: true,
  },
  {
    id: 'Ngọc Huyền',
    vieneuName: 'Ngọc Huyền',
    label: 'Ngọc Huyền (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Giọng đọc tự nhiên',
    featured: true,
  },
  {
    id: 'Thùy Dung',
    vieneuName: 'Thùy Dung',
    label: 'Thùy Dung (Nữ · Nam)',
    gender: 'female',
    region: 'Nam',
    description: 'Nữ · Nam · Phong cách tin tức',
    featured: true,
  },
  {
    id: 'Quang Sơn',
    vieneuName: 'Quang Sơn',
    label: 'Quang Sơn (Nam · Trung)',
    gender: 'male',
    region: 'Trung',
    description: 'Nam · Trung · Phong cách tự nhiên',
    featured: true,
  },
  {
    id: 'Ngọc Trân',
    vieneuName: 'Ngọc Trân',
    label: 'Ngọc Trân (Nữ · Trung)',
    gender: 'female',
    region: 'Trung',
    description: 'Nữ · Trung · Phong cách tự nhiên',
    featured: true,
  },
  {
    id: 'Thiện Minh',
    vieneuName: 'Thiện Minh',
    label: 'Thiện Minh (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách kể chuyện',
    featured: true,
  },
  {
    id: 'Trúc Ly',
    vieneuName: 'Trúc Ly',
    label: 'Trúc Ly (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Phong cách tự nhiên',
    featured: true,
  },
  {
    id: 'Mai Anh',
    vieneuName: 'Mai Anh',
    label: 'Mai Anh (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Phong cách tin tức',
    featured: true,
  },
  {
    id: 'Thiền Tâm Đức',
    vieneuName: 'Thiền Tâm Đức',
    label: 'Thiền Tâm Đức (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách kể chuyện',
    featured: true,
  },
  {
    id: 'Adam bựa',
    vieneuName: 'Adam bựa',
    label: 'Adam bựa (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tự nhiên',
    featured: true,
  },
  {
    id: 'Minh Đức',
    vieneuName: 'Minh Đức',
    label: 'Minh Đức (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tin tức',
  },
  {
    id: 'Phạm Tuyên',
    vieneuName: 'Phạm Tuyên',
    label: 'Phạm Tuyên (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tự nhiên',
  },
  {
    id: 'Thái Sơn',
    vieneuName: 'Thái Sơn',
    label: 'Thái Sơn (Nam · Nam)',
    gender: 'male',
    region: 'Nam',
    description: 'Nam · Nam · Phong cách kể chuyện',
  },
  {
    id: 'Xuân Vĩnh',
    vieneuName: 'Xuân Vĩnh',
    label: 'Xuân Vĩnh (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tự nhiên',
  },
  {
    id: 'Thanh Bình',
    vieneuName: 'Thanh Bình',
    label: 'Thanh Bình (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách kể chuyện',
  },
  {
    id: 'Ngọc Linh',
    vieneuName: 'Ngọc Linh',
    label: 'Ngọc Linh (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Phong cách kể chuyện',
  },
  {
    id: 'Đoan Trang',
    vieneuName: 'Đoan Trang',
    label: 'Đoan Trang (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Phong cách tự nhiên',
  },
  {
    id: 'Thục Đoan',
    vieneuName: 'Thục Đoan',
    label: 'Thục Đoan (Nữ · Nam)',
    gender: 'female',
    region: 'Nam',
    description: 'Nữ · Nam · Phong cách kể chuyện',
  },
  {
    id: 'Minh Triết',
    vieneuName: 'Minh Triết',
    label: 'Minh Triết (Nam · Nam)',
    gender: 'male',
    region: 'Nam',
    description: 'Nam · Nam · Phong cách tin tức',
  },
  {
    id: 'Mỹ Duyên',
    vieneuName: 'Mỹ Duyên',
    label: 'Mỹ Duyên (Nữ · Nam)',
    gender: 'female',
    region: 'Nam',
    description: 'Nữ · Nam · Phong cách đọc truyện',
  },
  {
    id: 'Quỳnh Anh',
    vieneuName: 'Quỳnh Anh',
    label: 'Quỳnh Anh (Nữ · Bắc)',
    gender: 'female',
    region: 'Bắc',
    description: 'Nữ · Bắc · Phong cách đọc truyện',
  },
  {
    id: 'Đức Trí',
    vieneuName: 'Đức Trí',
    label: 'Đức Trí (Nam · Nam)',
    gender: 'male',
    region: 'Nam',
    description: 'Nam · Nam · Phong cách đọc truyện',
  },
  {
    id: 'Kim Thanh',
    vieneuName: 'Kim Thanh',
    label: 'Kim Thanh (Nữ · Nam)',
    gender: 'female',
    region: 'Nam',
    description: 'Nữ · Nam · Phong cách đọc truyện',
  },
  {
    id: 'Adam',
    vieneuName: 'Adam',
    label: 'Adam (Nam · Nam)',
    gender: 'male',
    region: 'Nam',
    description: 'Nam · Nam · Giọng đọc tự nhiên',
  },
  {
    id: 'Quốc Tuấn',
    vieneuName: 'Quốc Tuấn',
    label: 'Quốc Tuấn (Nam · Bắc)',
    gender: 'male',
    region: 'Bắc',
    description: 'Nam · Bắc · Phong cách tự nhiên',
  },
];

const LEGACY_VOICE_ALIAS: Record<string, string> = {
  minh_quan_pro: 'Hải Đăng',
  hai_dang: 'Hải Đăng',
  thien_minh: 'Thiện Minh',
  ngoc_lan: 'Ngọc Linh',
  ngoc_huyen: 'Ngọc Huyền',
  thuy_dung: 'Thùy Dung',
  quang_son: 'Quang Sơn',
  ngoc_tran: 'Ngọc Trân',
  adam_bua: 'Adam bựa',
  thai_son: 'Thái Sơn',
  truc_ly: 'Trúc Ly',
  my_duyen: 'Mỹ Duyên',
};

export function getVieNeuVoiceById(voiceId?: string): VieNeuVoicePreset {
  if (!voiceId) return VIENEU_VOICES[0];
  const mappedId = LEGACY_VOICE_ALIAS[voiceId] ?? voiceId;
  return (
    VIENEU_VOICES.find((v) => v.id === mappedId || v.vieneuName === mappedId) ||
    VIENEU_VOICES[0]
  );
}

export function getSenderVoiceKey(msg: {
  isMe: boolean;
  senderName: string;
}): string {
  return msg.isMe ? 'me' : `other:${msg.senderName.trim().toLowerCase()}`;
}

export function getDefaultVoiceIdForName(
  name: string,
  isMe: boolean,
  fallbackIndex = 0
): string {
  if (isMe) return DEFAULT_VIENEU_VOICE_ID;
  const lower = name.toLowerCase();
  if (
    lower.includes('linh') ||
    lower.includes('vy') ||
    lower.includes('huyền') ||
    lower.includes('dung') ||
    lower.includes('ngọc') ||
    lower.includes('anh') ||
    lower.includes('trang') ||
    lower.includes('nữ') ||
    lower.includes('trân') ||
    lower.includes('ly') ||
    lower.includes('duyên') ||
    lower.includes('đoan') ||
    lower.includes('thanh')
  ) {
    const females = VIENEU_VOICES.filter((v) => v.gender === 'female');
    return females[fallbackIndex % females.length].id;
  }
  return VIENEU_VOICES[fallbackIndex % VIENEU_VOICES.length].id;
}

/**
 * Parse "HH:MM" timestamp into minutes since midnight for chronological ordering.
 * Returns null if timestamp is non-clock (e.g. "Hôm qua").
 */
export function parseClockMinutes(ts: string | undefined): number | null {
  if (!ts) return null;
  const m = ts.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

/**
 * Sort messages chronologically so Record and VieNeu playback always follow time order.
 */
export function sortMessagesChronologically(
  messages: ZaloMessage[]
): ZaloMessage[] {
  return messages
    .map((msg, idx) => ({ msg, idx }))
    .sort((a, b) => {
      const ma = parseClockMinutes(a.msg.timestamp);
      const mb = parseClockMinutes(b.msg.timestamp);
      if (ma !== null && mb !== null && ma !== mb) {
        return ma - mb;
      }
      if (a.msg.createdAt !== b.msg.createdAt) {
        return a.msg.createdAt - b.msg.createdAt;
      }
      return a.idx - b.idx;
    })
    .map((item) => item.msg);
}

/**
 * Convert a ZaloMessage into concise speakable Vietnamese text.
 */
export function prepareSpeakableText(
  msg: ZaloMessage,
  includeSystem: boolean
): string | null {
  if (msg.recalled) return 'Tin nhắn đã được thu hồi';
  if (msg.kind === 'system') {
    if (!includeSystem) return null;
    return msg.text?.trim() || null;
  }

  let raw = (msg.text || '').trim();
  if (!raw) {
    if (msg.kind === 'image') {
      raw = msg.imageCaption?.trim()
        ? `Gửi một hình ảnh: ${msg.imageCaption.trim()}`
        : 'Đã gửi một hình ảnh';
    } else if (msg.kind === 'file' && msg.file) {
      raw = `Đã gửi tệp ${msg.file.name}`;
    } else if (msg.kind === 'sticker') {
      raw = 'Đã gửi một nhãn dán';
    } else if (msg.kind === 'poll' && msg.poll) {
      raw = `Bình chọn: ${msg.poll.question}`;
    } else if (msg.kind === 'contact' && msg.contactCard) {
      raw = `Danh thiếp ${msg.contactCard.name}`;
    }
  }

  if (!raw) return null;

  // Replace common emoticons/kaomoji with natural short readings or strip URLs
  const cleaned = raw
    .replace(/https?:\/\/\S+/g, 'liên kết')
    .replace(/:+\)+/g, ' cười ')
    .replace(/:\(+/g, ' buồn ')
    .replace(/<3/g, ' thả tim ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned || null;
}
