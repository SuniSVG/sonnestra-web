/**
 * Trần số frame hợp lý theo độ dài phoneme, bản dịch của max_expected_frames()
 * và syllable_count() trong vieneu_utils/core_utils.py. Chặn đoạn ngắn bị
 * "nói thêm" (babble) bằng cách giới hạn số frame sinh ra.
 */

const MAX_FRAMES_PER_PHONE = 2.0;
const FRAME_CAP_SLACK = 24;
const SINGLE_WORD_MAX_FRAMES = 13;
const SYLLABLE_CAP_PER_EXTRA = 5;
const SYLLABLE_CAP_MAX_SYL = 4;
const SINGLE_WORD_MAX_PHONES = 24;

const FRAME_MARKUP_RE = /<\|emotion_\d+\|>|<\/?en>/g;
const IPA_VOWELS = new Set([...'aeiouyæɐɑɒɔəɘɛɜɤɯɵøœʉʊʌɪɨɚɝᵻᵿ']);

/** Số code point, giống len() của Python với chuỗi. */
function codePointLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) i++;
    }
    n++;
  }
  return n;
}

function stripMarkup(phonemes: string): string {
  return phonemes.replace(FRAME_MARKUP_RE, '');
}

export function isCueOnly(phonemes: string): boolean {
  const ph = phonemes || '';
  if (!ph.includes('<|emotion_')) return false;
  return ![...stripMarkup(ph)].some((ch) => /\p{L}/u.test(ch));
}

/** Ước lượng số tiếng (âm tiết) từ chuỗi phoneme SEA-G2P. */
export function syllableCount(phonemes: string): number {
  const stripped = stripMarkup(phonemes || '');
  let total = 0;
  for (const tok of stripped.split(/\s+/).filter(Boolean)) {
    let groups = 0;
    let inVowel = false;
    let consonantSeen = true;
    for (const ch of tok) {
      if (IPA_VOWELS.has(ch)) {
        if (!inVowel && consonantSeen) groups += 1;
        inVowel = true;
        consonantSeen = false;
      } else if ('ːˈˌ'.includes(ch) || /\p{Nd}/u.test(ch)) {
        if ('ˈˌ'.includes(ch) && groups > 0) {
          inVowel = false;
          consonantSeen = true;
        } else {
          inVowel = false;
        }
      } else {
        inVowel = false;
        consonantSeen = true;
      }
    }
    if (/\p{L}/u.test(tok)) total += Math.max(1, groups);
  }
  return total;
}

export function maxExpectedFrames(phonemes: string): number {
  const text = phonemes || '';
  const effLen = codePointLength(stripMarkup(text));
  let cap = FRAME_CAP_SLACK + Math.ceil(MAX_FRAMES_PER_PHONE * effLen);
  if (isCueOnly(text)) return Math.min(cap, SINGLE_WORD_MAX_FRAMES);
  if (!text.includes('<|emotion_')) {
    const syl = Math.max(1, syllableCount(text));
    if (syl <= SYLLABLE_CAP_MAX_SYL && effLen <= SINGLE_WORD_MAX_PHONES * syl) {
      cap = Math.min(cap, SINGLE_WORD_MAX_FRAMES + SYLLABLE_CAP_PER_EXTRA * (syl - 1));
    }
  }
  return cap;
}
