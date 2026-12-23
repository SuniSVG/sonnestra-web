/**
 * Quy tắc thuần cho giọng nói Artes (dùng được cả trên server và trong test).
 * Giới hạn phải khớp với VPS (lib/artes-chat/voice.ts bên VPS).
 */

/** Content-Type âm thanh hợp lệ (phần trước dấu ;), hoặc null. */
export function parseAudioType(header: string | null | undefined): string | null {
  const base = (header ?? '').split(';')[0].trim().toLowerCase();
  return base.startsWith('audio/') ? base : null;
}

/** Ngôn ngữ nhận dạng gửi cho VPS. Mọi giá trị khác thì để Whisper tự nhận. */
export function voiceLang(q: string | null | undefined): 'vi' | 'en' | '' {
  return q === 'vi' || q === 'en' ? q : '';
}

/** Mã ngôn ngữ của trình duyệt -> ngôn ngữ nhận dạng. Tiếng Việt là mặc định của Artes. */
export function voiceLangFromLocale(locale: string | null | undefined): 'vi' | 'en' {
  return (locale ?? '').toLowerCase().startsWith('en') ? 'en' : 'vi';
}
