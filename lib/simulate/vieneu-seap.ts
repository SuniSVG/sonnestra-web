'use client';

/**
 * Client-side implementation of sea-g2p SEAP v2 dictionary lookup,
 * Vietnamese text normalization, mixed Vi/En G2P, and HuggingFace ByteLevel BPE tokenizer
 * matching pnnbao97/VieNeu-TTS v3 Turbo.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

function compareUtf8Bytes(
  buf: Uint8Array,
  start: number,
  end: number,
  target: Uint8Array
): number {
  const lenA = end - start;
  const lenB = target.length;
  const minLen = Math.min(lenA, lenB);
  for (let i = 0; i < minLen; i++) {
    const diff = buf[start + i] - target[i];
    if (diff !== 0) return diff;
  }
  return lenA - lenB;
}

export class SeapPhonemeDict {
  private bytes: Uint8Array;
  private view: DataView;
  private stringCount: number;
  private mergedCount: number;
  private commonCount: number;
  private stringOffsetsPos: number;
  private mergedPos: number;
  private commonPos: number;
  private stringBase: number;
  private stringCache = new Map<number, string>();

  constructor(buffer: ArrayBuffer) {
    this.bytes = new Uint8Array(buffer);
    this.view = new DataView(buffer);

    if (
      this.bytes.length < 32 ||
      this.bytes[0] !== 0x53 ||
      this.bytes[1] !== 0x45 ||
      this.bytes[2] !== 0x41 ||
      this.bytes[3] !== 0x50
    ) {
      throw new Error('Tệp từ điển sea_g2p.bin không hợp lệ.');
    }

    const version = this.view.getUint32(4, true);
    this.stringCount = this.view.getUint32(8, true);
    this.mergedCount = this.view.getUint32(12, true);
    this.commonCount = this.view.getUint32(16, true);
    this.stringOffsetsPos = this.view.getUint32(20, true);
    this.mergedPos = this.view.getUint32(24, true);
    this.commonPos = this.view.getUint32(28, true);
    this.stringBase = version >= 2 ? 48 : 32;
  }

  private getStringSpan(id: number): [number, number] {
    if (id >= this.stringCount) return [0, 0];
    const offPtr = this.stringOffsetsPos + id * 4;
    const offset = this.view.getUint32(offPtr, true);
    const start = this.stringBase + offset;
    let end = start;
    while (end < this.bytes.length && this.bytes[end] !== 0) {
      end++;
    }
    return [start, end];
  }

  private getString(id: number): string {
    const cached = this.stringCache.get(id);
    if (cached !== undefined) return cached;
    const [start, end] = this.getStringSpan(id);
    if (end <= start) return '';
    const str = textDecoder.decode(this.bytes.subarray(start, end));
    if (this.stringCache.size < 20000) {
      this.stringCache.set(id, str);
    }
    return str;
  }

  lookupMerged(word: string): string | null {
    const target = textEncoder.encode(word);
    let low = 0;
    let high = this.mergedCount - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const ptr = this.mergedPos + mid * 8;
      const wId = this.view.getUint32(ptr, true);
      const [start, end] = this.getStringSpan(wId);
      const cmp = compareUtf8Bytes(this.bytes, start, end, target);
      if (cmp === 0) {
        const pId = this.view.getUint32(ptr + 4, true);
        return this.getString(pId);
      }
      if (cmp < 0) low = mid + 1;
      else high = mid - 1;
    }
    return null;
  }

  lookupCommon(word: string): [string, string] | null {
    const target = textEncoder.encode(word);
    let low = 0;
    let high = this.commonCount - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const ptr = this.commonPos + mid * 12;
      const wId = this.view.getUint32(ptr, true);
      const [start, end] = this.getStringSpan(wId);
      const cmp = compareUtf8Bytes(this.bytes, start, end, target);
      if (cmp === 0) {
        const viId = this.view.getUint32(ptr + 4, true);
        const enId = this.view.getUint32(ptr + 8, true);
        return [this.getString(viId), this.getString(enId)];
      }
      if (cmp < 0) low = mid + 1;
      else high = mid - 1;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// Vietnamese Number-to-Words (ported from sea-g2p/src/lang/vi/num2vi.rs)
// ---------------------------------------------------------------------------

const UNITS_MAP: Record<string, string> = {
  '0': 'không',
  '1': 'một',
  '2': 'hai',
  '3': 'ba',
  '4': 'bốn',
  '5': 'năm',
  '6': 'sáu',
  '7': 'bảy',
  '8': 'tám',
  '9': 'chín',
};

function n2wHundreds(numbers: string): string {
  if (!numbers || numbers === '000') return '';
  const n = numbers.padStart(3, '0');
  const h = n[0];
  const t = n[1];
  const u = n[2];
  const res: string[] = [];

  if (h !== '0') {
    res.push(`${UNITS_MAP[h]} trăm`);
  } else if (numbers.length === 3) {
    res.push('không trăm');
  }

  if (t === '0') {
    if (u !== '0' && (h !== '0' || numbers.length === 3)) {
      res.push('lẻ');
    }
  } else if (t === '1') {
    res.push('mười');
  } else {
    res.push(`${UNITS_MAP[t]} mươi`);
  }

  if (u !== '0') {
    if (u === '1' && t !== '0' && t !== '1') {
      res.push('mốt');
    } else if (u === '5' && t !== '0') {
      res.push('lăm');
    } else {
      res.push(UNITS_MAP[u]);
    }
  }
  return res.join(' ');
}

function n2wLarge(numbers: string): string {
  const trimmed = numbers.replace(/^0+/, '');
  if (!trimmed) return UNITS_MAP['0'];

  const groups: string[] = [];
  for (let i = trimmed.length; i > 0; i -= 3) {
    groups.push(trimmed.slice(Math.max(0, i - 3), i));
  }

  const suffixes = ['', ' nghìn', ' triệu', ' tỷ'];
  const parts: string[] = [];
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    if (group === '000') continue;
    const word = n2wHundreds(group);
    if (!word) continue;
    const suffixIdx = i % 3;
    const mainSuffix = suffixIdx < suffixes.length ? suffixes[suffixIdx] : '';
    const tyCount = Math.floor(i / 3);
    let combined = `${word}${mainSuffix}`;
    for (let k = 0; k < tyCount; k++) {
      combined += ' tỷ';
    }
    parts.push(combined);
  }
  if (parts.length === 0) return UNITS_MAP['0'];
  return parts.reverse().join(' ').trim();
}

export function n2w(raw: string): string {
  const clean = raw.replace(/\D/g, '');
  if (!clean) return raw;
  if (clean.length === 2 && clean.startsWith('0')) {
    return `không ${UNITS_MAP[clean[1]]}`;
  }
  return n2wLarge(clean);
}

function n2wSingle(raw: string): string {
  const normalized = raw.startsWith('+84') ? `0${raw.slice(3)}` : raw;
  const digits = normalized.replace(/\D/g, '');
  if (!digits) return raw;
  return Array.from(digits)
    .map((d) => UNITS_MAP[d] ?? '')
    .filter(Boolean)
    .join(' ');
}

function n2wDecimal(raw: string): string {
  const clean = raw.replace(/\D/g, '');
  if (!clean) return raw;
  const res: string[] = [];
  for (let i = 0; i < clean.length; i++) {
    const d = clean[i];
    if (d === '5' && i === clean.length - 1 && i > 0 && clean[i - 1] !== '0') {
      res.push('lăm');
    } else if (UNITS_MAP[d]) {
      res.push(UNITS_MAP[d]);
    }
  }
  return res.join(' ');
}

// ---------------------------------------------------------------------------
// Vietnamese Text Normalization
// ---------------------------------------------------------------------------

const UNIT_REPLACEMENTS: [RegExp, string][] = [
  [/\b(\d+(?:[.,]\d+)?)\s*%/g, '$1 phần trăm'],
  [/\b(\d+(?:[.,]\d+)?)\s*°C\b/gi, '$1 độ xê'],
  [/\b(\d+(?:[.,]\d+)?)\s*km\/h\b/gi, '$1 ki lô mét trên giờ'],
  [/\b(\d+(?:[.,]\d+)?)\s*km\b/gi, '$1 ki lô mét'],
  [/\b(\d+(?:[.,]\d+)?)\s*cm\b/gi, '$1 xen ti mét'],
  [/\b(\d+(?:[.,]\d+)?)\s*mm\b/gi, '$1 mi li mét'],
  [/\b(\d+(?:[.,]\d+)?)\s*kg\b/gi, '$1 ki lô gam'],
  [/\b(\d+(?:[.,]\d+)?)\s*k\b/gi, '$1 ca'],
  [/\b(\d+(?:[.,]\d+)?)\s*h\b/gi, '$1 giờ'],
  [/\b(\d+(?:[.,]\d+)?)\s*s\b/gi, '$1 giây'],
  [/\b(\d+(?:[.,]\d+)?)\s*gb\b/gi, '$1 ghi ga bai'],
  [/\b(\d+(?:[.,]\d+)?)\s*mb\b/gi, '$1 mê ga bai'],
];

const ABBREV_MAP: [RegExp, string][] = [
  [/\bko\b/gi, 'không'],
  [/\bkhum\b/gi, 'không'],
  [/\bđc\b/gi, 'được'],
  [/\bdc\b/gi, 'được'],
  [/\bae\b/gi, 'anh em'],
  [/\bmn\b/gi, 'mọi người'],
  [/\bmng\b/gi, 'mọi người'],
  [/\bvs\b/gi, 'với'],
  [/\bntn\b/gi, 'như thế nào'],
  [/\bbnh\b/gi, 'bao nhiêu'],
  [/\btks\b/gi, 'cảm ơn'],
  [/\bcf\b/gi, 'cà phê'],
  [/\bui\b/gi, 'u ai'],
  [/\bpr\b/gi, 'pê rờ'],
  [/\bdev\b/gi, 'đép'],
  [/\bqtv\b/gi, 'quản trị viên'],
];

export function normalizeVietnameseText(input: string, puncNorm = true): string {
  let text = input.normalize('NFC').trim();
  if (!text) return '';

  // Clock times e.g. 10:39, 14:05
  text = text.replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => {
    const mm = Number(m);
    if (mm === 0) return `${n2w(h)} giờ`;
    return `${n2w(h)} giờ ${n2w(m)} phút`;
  });

  // Dates e.g. 06/12 or 06/12/2026
  text = text.replace(
    /\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/g,
    (_, d, m, y) => {
      const day = n2w(d);
      const month = Number(m) === 4 ? 'tư' : n2w(m);
      return y ? `ngày ${day} tháng ${month} năm ${n2w(y)}` : `ngày ${day} tháng ${month}`;
    }
  );

  // Units & currency suffixes
  for (const [re, rep] of UNIT_REPLACEMENTS) {
    text = text.replace(re, rep);
  }

  // Phone-like 9-11 digit runs
  text = text.replace(/(?:\+84|0)\d{8,10}\b/g, (m) => n2wSingle(m));

  // Decimals like 0.5 or 1,5
  text = text.replace(/\b(\d+)[.,](\d+)\b/g, (_, a, b) => {
    return `${n2w(a)} phẩy ${n2wDecimal(b)}`;
  });

  // Remaining integers
  text = text.replace(/\b\d+\b/g, (m) => n2w(m));

  // Common Vietnamese chat abbreviations
  for (const [re, rep] of ABBREV_MAP) {
    text = text.replace(re, rep);
  }

  // Punctuation normalization matching sea-g2p punc_norm=True
  text = text
    .replace(/[;:\u2026]/g, ',')
    .replace(/[""''«»()\[\]{}–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (puncNorm && text && !/[.,!?]$/.test(text)) {
    text = `${text}.`;
  }

  return text;
}

// ---------------------------------------------------------------------------
// G2P Conversion (sea-g2p compatible)
// ---------------------------------------------------------------------------

const EMOTION_TAG_TO_K: Record<string, number> = {
  chuckle: 1,
  cười: 1,
  cuoi: 1,
  sigh: 2,
  'thở dài': 2,
  'tho dai': 2,
  'clear throat': 3,
  'hắng giọng': 3,
  'hang giong': 3,
};

const VI_ACCENTS =
  'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ';

const VI_LETTER_NAMES: Record<string, string> = {
  a: 'a',
  b: 'bê',
  c: 'xê',
  d: 'dê',
  đ: 'đê',
  e: 'e',
  f: 'ép',
  g: 'gờ',
  h: 'hát',
  i: 'i',
  j: 'gi',
  k: 'ca',
  l: 'e lờ',
  m: 'em mờ',
  n: 'en nờ',
  o: 'o',
  p: 'pê',
  q: 'quy',
  r: 'e rờ',
  s: 'ét xì',
  t: 'tê',
  u: 'u',
  v: 'vê',
  w: 'vê đúp',
  x: 'ích xì',
  y: 'i dài',
  z: 'dét',
};

function hasVietnameseAccent(word: string): boolean {
  const lw = word.toLowerCase();
  for (const ch of lw) {
    if (VI_ACCENTS.includes(ch)) return true;
  }
  return false;
}

function mapPunct(c: string): string | null {
  if (c === ',' || c === '.' || c === '!' || c === '?') return c;
  if (c === ';' || c === ':') return ',';
  if (c === '\u2026' || c === '\u2025' || c === '\u2024') return '.';
  return null;
}

function cleanPhoneStr(s: string): string {
  return s.replace(/<en>/g, '').trim();
}

interface G2pToken {
  lang: 'vi' | 'en' | 'ambig' | 'punct';
  content: string;
  phone: string | null;
}

function phonemizePlainChunk(dict: SeapPhonemeDict, text: string): string {
  const normalized = normalizeVietnameseText(text, true);
  if (!normalized) return '';

  const tokenRe = /(\p{L}+(?:['’]\p{L}+)*)|([^\s\p{L}])/gu;
  const tokens: G2pToken[] = [];
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(normalized)) !== null) {
    if (match[1]) {
      const word = match[1].toLowerCase();
      const merged = dict.lookupMerged(word);
      if (merged !== null) {
        const isEn = merged.startsWith('<en>');
        tokens.push({
          lang: isEn && !hasVietnameseAccent(word) ? 'en' : 'vi',
          content: word,
          phone: cleanPhoneStr(merged),
        });
        continue;
      }

      const common = dict.lookupCommon(word);
      if (common !== null) {
        const [viPhone, enPhone] = common;
        if (hasVietnameseAccent(word) && viPhone) {
          tokens.push({ lang: 'vi', content: word, phone: viPhone.trim() });
        } else if (viPhone && enPhone) {
          tokens.push({ lang: 'ambig', content: word, phone: null });
        } else {
          tokens.push({
            lang: viPhone ? 'vi' : 'en',
            content: word,
            phone: cleanPhoneStr(viPhone || enPhone),
          });
        }
        continue;
      }

      // OOV fallback: try spelling Vietnamese letters or splitting
      const spelled = Array.from(word)
        .map((ch) => dict.lookupMerged(VI_LETTER_NAMES[ch] ?? ch) ?? '')
        .map(cleanPhoneStr)
        .filter(Boolean)
        .join(' ');
      tokens.push({
        lang: hasVietnameseAccent(word) ? 'vi' : 'en',
        content: word,
        phone: spelled || null,
      });
    } else if (match[2]) {
      const p = mapPunct(match[2]);
      if (p) {
        tokens.push({ lang: 'punct', content: p, phone: p });
      }
    }
  }

  // Propagate language for ambiguous tokens (nearest unambiguous anchor)
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].lang !== 'ambig') continue;
    let leftLang: 'vi' | 'en' | null = null;
    let leftDist = 999;
    for (let l = i - 1, d = 0; l >= 0; l--) {
      if (tokens[l].lang === 'punct') {
        if ('.!?;:'.includes(tokens[l].content)) break;
        continue;
      }
      d++;
      if (tokens[l].lang === 'vi' || tokens[l].lang === 'en') {
        leftLang = tokens[l].lang as 'vi' | 'en';
        leftDist = d;
        break;
      }
    }

    let rightLang: 'vi' | 'en' | null = null;
    let rightDist = 999;
    for (let r = i + 1, d = 0; r < tokens.length; r++) {
      if (tokens[r].lang === 'punct') {
        if ('.!?;:'.includes(tokens[r].content)) break;
        continue;
      }
      d++;
      if (tokens[r].lang === 'vi' || tokens[r].lang === 'en') {
        rightLang = tokens[r].lang as 'vi' | 'en';
        rightDist = d;
        break;
      }
    }

    const picked: 'vi' | 'en' =
      leftLang && rightLang
        ? rightDist < leftDist
          ? rightLang
          : leftDist < rightDist
          ? leftLang
          : 'vi'
        : leftLang ?? rightLang ?? 'vi';

    const common = dict.lookupCommon(tokens[i].content);
    if (common) {
      const [viPhone, enPhone] = common;
      tokens[i].lang = picked;
      tokens[i].phone = cleanPhoneStr(
        picked === 'en' && enPhone ? enPhone : viPhone || enPhone
      );
    }
  }

  let out = '';
  for (const tok of tokens) {
    if (!tok.phone) continue;
    if (tok.lang === 'punct') {
      out += tok.phone;
    } else {
      out += out && !out.endsWith(' ') ? ` ${tok.phone}` : tok.phone;
    }
  }
  return out.trim();
}

export function phonemizeTextWithEmotions(
  dict: SeapPhonemeDict,
  text: string
): string {
  const splitRe = /(\[[^\]]+\]|<\|emotion_\d+\|>)/g;
  const parts = text.split(splitRe);
  const outParts: string[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('<|emotion_') && part.endsWith('|>')) {
      outParts.push(part);
      continue;
    }
    if (part.startsWith('[') && part.endsWith(']')) {
      const inner = part.slice(1, -1).trim().toLowerCase();
      const k = EMOTION_TAG_TO_K[inner];
      if (k !== undefined) {
        outParts.push(`<|emotion_${k}|>`);
        continue;
      }
    }
    const ph = phonemizePlainChunk(dict, part);
    if (ph) outParts.push(ph);
  }

  return outParts
    .join(' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// HuggingFace ByteLevel BPE Tokenizer (matching tokenizer.json)
// ---------------------------------------------------------------------------

function buildBytesToUnicode(): Map<number, string> {
  const bs: number[] = [];
  for (let i = 33; i <= 126; i++) bs.push(i);
  for (let i = 161; i <= 172; i++) bs.push(i);
  for (let i = 174; i <= 255; i++) bs.push(i);
  const cs = [...bs];
  let n = 0;
  for (let b = 0; b < 256; b++) {
    if (!bs.includes(b)) {
      bs.push(b);
      cs.push(256 + n);
      n++;
    }
  }
  const map = new Map<number, string>();
  for (let i = 0; i < bs.length; i++) {
    map.set(bs[i], String.fromCharCode(cs[i]));
  }
  return map;
}

const BYTES_TO_UNICODE = buildBytesToUnicode();

interface HfTokenizerJson {
  added_tokens?: Array<{ id: number; content: string; special?: boolean }>;
  model?: {
    vocab?: Record<string, number>;
    merges?: Array<string | [string, string]>;
  };
}

export class VieNeuTokenizer {
  private vocab: Map<string, number>;
  private specialTokens: Map<string, number>;
  private specialSplitRe: RegExp | null = null;
  private bpeRanks: Map<string, number>;
  private preSplitRe =
    /(?:'s|'t|'re|'ve|'m|'ll|'d)|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/giu;
  private unkId: number;

  constructor(raw: HfTokenizerJson, unkId = 43) {
    this.vocab = new Map(Object.entries(raw.model?.vocab ?? {}));
    this.specialTokens = new Map();
    this.unkId = unkId;

    const specialList: string[] = [];
    for (const tok of raw.added_tokens ?? []) {
      this.specialTokens.set(tok.content, tok.id);
      if (tok.special) {
        specialList.push(tok.content.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      }
    }
    if (specialList.length > 0) {
      specialList.sort((a, b) => b.length - a.length);
      this.specialSplitRe = new RegExp(`(${specialList.join('|')})`, 'g');
    }

    this.bpeRanks = new Map();
    const merges = raw.model?.merges ?? [];
    merges.forEach((m, idx) => {
      const pair = Array.isArray(m) ? `${m[0]}\u0000${m[1]}` : m.replace(' ', '\u0000');
      this.bpeRanks.set(pair, idx);
    });
  }

  private bpe(token: string): string[] {
    let word = Array.from(token);
    if (word.length <= 1) return word;

    while (true) {
      let bestPair: [string, string] | null = null;
      let bestRank = Infinity;
      for (let i = 0; i < word.length - 1; i++) {
        const rank = this.bpeRanks.get(`${word[i]}\u0000${word[i + 1]}`);
        if (rank !== undefined && rank < bestRank) {
          bestRank = rank;
          bestPair = [word[i], word[i + 1]];
        }
      }
      if (!bestPair) break;

      const [first, second] = bestPair;
      const nextWord: string[] = [];
      let i = 0;
      while (i < word.length) {
        if (i < word.length - 1 && word[i] === first && word[i + 1] === second) {
          nextWord.push(first + second);
          i += 2;
        } else {
          nextWord.push(word[i]);
          i += 1;
        }
      }
      word = nextWord;
      if (word.length === 1) break;
    }
    return word;
  }

  encode(input: string): number[] {
    const nfc = input.normalize('NFC');
    const chunks = this.specialSplitRe ? nfc.split(this.specialSplitRe) : [nfc];
    const ids: number[] = [];

    for (const chunk of chunks) {
      if (!chunk) continue;
      const specialId = this.specialTokens.get(chunk);
      if (specialId !== undefined) {
        ids.push(specialId);
        continue;
      }

      const preTokens = chunk.match(this.preSplitRe) ?? [chunk];
      for (const pre of preTokens) {
        const bytes = textEncoder.encode(pre);
        let byteLevel = '';
        for (let i = 0; i < bytes.length; i++) {
          byteLevel += BYTES_TO_UNICODE.get(bytes[i]) ?? '';
        }
        const bpePieces = this.bpe(byteLevel);
        for (const piece of bpePieces) {
          ids.push(this.vocab.get(piece) ?? this.unkId);
        }
      }
    }

    return ids;
  }
}

export function maxExpectedFrames(phonemes: string): number {
  const stripped = phonemes.replace(/<\|[^|>]+\|>/g, '').trim();
  const effLen = stripped.length;
  const cap = 16 + Math.ceil(1.65 * effLen);
  if (!stripped && phonemes.includes('<|emotion_')) {
    return Math.min(cap, 24);
  }
  return Math.max(12, Math.min(300, cap));
}
