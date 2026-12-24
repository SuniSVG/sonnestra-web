/**
 * Tạo prompt cho ảnh nhân vật nền trung tính, biểu cảm bình thản (ảnh tham chiếu nhận diện).
 *
 * Học từ bộ desktop v4.13 (characterai.js, sheet.js, promptenhance.js):
 *  - Nền xám trơn, không cảnh, không sàn, không bóng đổ lên nền.
 *  - Biểu cảm bình thản, miệng khép hờ, mắt nhìn thẳng vào máy ảnh.
 *  - Ánh sáng đều, không bóng cứng, để giữ đúng màu da và chi tiết trang phục.
 *  - Khung cố định theo loại ảnh (chân dung / toàn thân / 3 góc), có tiêu cự và tỉ lệ đi kèm.
 *  - Mọi ràng buộc viết KHẲNG ĐỊNH, không dùng "no/not/without": nhiều model chặn từ phủ định
 *    và FLUX không có trường negative prompt trong API của web.
 *  - Mô tả nhân vật đặt đầu tiên, các ràng buộc đặt sau để chúng chi phối khi mô tả và ràng buộc xung đột.
 *  - Khoá nhận dạng: câu cuối yêu cầu cùng một nhân vật, cùng trang phục, cùng tỉ lệ cơ thể.
 *
 * Module này KHÔNG gọi mạng và KHÔNG import gì, để test được bằng node (strip types).
 */

export type CharacterFraming = 'portrait' | 'full' | 'sheet';
export type CharacterAspect = '1:1' | '9:16' | '16:9';

export const CHARACTER_FRAMINGS: Array<{
  value: CharacterFraming;
  label: string;
  labelEn: string;
  hint: string;
  hintEn: string;
  aspect: CharacterAspect;
}> = [
  {
    value: 'portrait',
    label: 'Chân dung',
    labelEn: 'Portrait',
    hint: 'Đầu và vai, khuôn mặt rõ',
    hintEn: 'Head and shoulders, face clear',
    aspect: '1:1',
  },
  {
    value: 'full',
    label: 'Toàn thân',
    labelEn: 'Full body',
    hint: 'Đứng thẳng từ đầu đến chân',
    hintEn: 'Standing, head to feet',
    aspect: '9:16',
  },
  {
    value: 'sheet',
    label: '3 góc',
    labelEn: '3 views',
    hint: 'Chính diện, nghiêng, sau lưng',
    hintEn: 'Front, side, back in one image',
    aspect: '16:9',
  },
];

/** Độ dài mô tả người dùng tối đa (ký tự). Phần ràng buộc được thêm sau nên tổng prompt vẫn trong giới hạn. */
export const MAX_DESCRIPTION = 400;
export const MIN_DESCRIPTION = 10;
/** Giới hạn prompt gửi lên API (createJobSchema.prompt max 2000). Để dư cho an toàn. */
export const MAX_FINAL_PROMPT = 1800;

/* ---- Khối ràng buộc dùng chung (viết khẳng định) ---- */

export const NEUTRAL_BACKDROP =
  'seamless plain neutral gray studio backdrop, the subject alone in an empty studio, no environment, no floor, no cast shadow on the backdrop';

export const NEUTRAL_EXPRESSION =
  'resting neutral face, mouth closed and relaxed, eyes open looking straight at the camera, calm and emotionally blank';

export const LIGHT =
  'soft even diffuse studio light wrapping the subject evenly, gentle fill on both sides of the subject, neutral white balance, soft shadows only';

export const ANATOMY =
  'relaxed hands with five distinct fingers in simple shapes, symmetrical eyes, natural facial proportions, a complete anatomically correct figure';

export const IDENTITY_LOCK =
  'consistent character design, the same face, hairstyle, outfit colours and proportions throughout, fully clothed, age-appropriate and non-sexual';

export const FINISH =
  'sharp focus, natural skin texture with pores, crisp fabric detail, high detail, clean character reference quality, no text, no labels, no logo, no watermark';

/* Khung cố định: câu mô tả khung + ống kính đi kèm, khớp với tỉ lệ đã chọn. */
const FRAMING_TEXT: Record<CharacterFraming, { shot: string; lens: string }> = {
  portrait: {
    shot: 'character reference portrait, head and shoulders, upper torso cropped at mid-chest, one straight front view, face fully visible and filling about 70% of the frame',
    lens: '85mm lens at f/8, eye level',
  },
  full: {
    shot: 'full body character reference, head to feet fully visible inside the frame with clear margin above the head and below the feet, neutral standing A-pose, arms relaxed at the sides, feet fully visible with weight evenly balanced',
    lens: '70mm lens at f/8, eye level, centered',
  },
  sheet: {
    shot: 'character design sheet on one image, three full body views of the same character side by side in one row: front view, side profile view and back view, each figure full height with equal spacing, identical outfit and proportions across the three views, neutral standing A-pose in each',
    lens: '50mm lens at f/8, eye level, all three figures at the same scale',
  },
};

/* Từ/cụm trong mô tả người dùng mâu thuẫn với chế độ trung tính (nền màu, cảnh, biểu cảm mạnh). */
/* \b của JS không nhận chữ có dấu tiếng Việt, nên dùng khoảng ký tự chữ Latin + Việt (À-ỹ gồm cả đ). */
export const LETTER = 'A-Za-zÀ-ỹ';
export const wordRe = (words: string[]) =>
  new RegExp(`(^|[^${LETTER}])(${words.join('|')})(?![${LETTER}])`, 'i');

/* Từ/cụm trong mô tả người dùng mâu thuẫn với chế độ trung tính (nền màu, cảnh, biểu cảm mạnh). */
const CONFLICT_RE = wordRe([
  'smil\\w*', 'grin\\w*', 'laugh\\w*', 'angry', 'rage', 'cry\\w*', 'sad', 'scream\\w*', 'smirk\\w*', 'dramatic',
  'background', 'scenery', 'forest', 'street', 'city', 'room', 'beach', 'castle', 'sunset',
  'cảnh', 'nền', 'cười', 'giận', 'khóc', 'buồn', 'rừng', 'phố', 'biển', 'lâu đài', 'hoàng hôn',
]);

/* Nội dung tình dục hoá: chặn, không đưa vào prompt. */
export const BLOCK_RE = wordRe([
  'nude', 'nudity', 'naked', 'nsfw', 'sexy', 'sensual', 'seductive', 'erotic', 'provocative', 'suggestive',
  'breasts?', 'boobs?', 'nipples?', 'crotch', 'groin', 'buttocks?', 'butt', 'thighs?', 'lingerie', 'underwear',
  'topless', 'cleavage', 'hips',
  'gợi cảm', 'khêu gợi', 'khỏa thân', 'ngực', 'mông', 'đùi', 'háng', 'nội y',
]);

export type Bilingual = { vi: string; en: string };

export type BuildResult =
  | {
      ok: true;
      prompt: string;
      aspectRatio: CharacterAspect;
      framing: CharacterFraming;
      warnings: Bilingual[];
    }
  | { ok: false; reason: Bilingual };

export function cleanDescription(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/["“”‘’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Dựng prompt tối ưu từ mô tả người dùng.
 * Trả về ok:false khi mô tả quá ngắn, chứa nội dung bị chặn, hoặc prompt vượt giới hạn.
 */
export function buildCharacterPrompt(input: { description: string; framing: CharacterFraming }): BuildResult {
  const description = cleanDescription(input.description);
  const framing = input.framing;

  if (!FRAMING_TEXT[framing]) {
    return { ok: false, reason: { vi: 'Kiểu khung nhân vật không hợp lệ.', en: 'Invalid character framing.' } };
  }
  if (description.length < MIN_DESCRIPTION) {
    return {
      ok: false,
      reason: {
        vi: `Mô tả nhân vật cần ít nhất ${MIN_DESCRIPTION} ký tự.`,
        en: `The character description needs at least ${MIN_DESCRIPTION} characters.`,
      },
    };
  }
  if (description.length > MAX_DESCRIPTION) {
    return {
      ok: false,
      reason: {
        vi: `Mô tả nhân vật không được vượt quá ${MAX_DESCRIPTION} ký tự.`,
        en: `The character description must not exceed ${MAX_DESCRIPTION} characters.`,
      },
    };
  }
  if (BLOCK_RE.test(description)) {
    return {
      ok: false,
      reason: {
        vi: 'Mô tả có nội dung tình dục hoá hoặc không phù hợp. Nhân vật tham chiếu chỉ mặc đồ, không gợi dục.',
        en: 'The description contains sexualised or unsuitable content. Reference characters are fully clothed and non-sexual.',
      },
    };
  }

  const warnings: Bilingual[] = [];
  if (CONFLICT_RE.test(description)) {
    warnings.push({
      vi: 'Mô tả có nền hoặc biểu cảm khác. Chế độ trung tính ưu tiên nền xám và mặt bình thản, nên phần đó có thể không xuất hiện.',
      en: 'The description asks for a background or expression that neutral mode overrides, so it may not appear.',
    });
  }

  const composed = composePrompt(description, framing);
  if (!composed.ok) return composed;
  return { ok: true, prompt: composed.prompt, aspectRatio: composed.aspectRatio, framing, warnings };
}

/** Ghép prompt cuối: mô tả + khung + ràng buộc cố định. Không kiểm tra độ dài mô tả (người gọi lo). */
function composePrompt(description: string, framing: CharacterFraming): { ok: true; prompt: string; aspectRatio: CharacterAspect } | { ok: false; reason: Bilingual } {
  const { shot, lens } = FRAMING_TEXT[framing];
  const aspectRatio = CHARACTER_FRAMINGS.find((f) => f.value === framing)!.aspect;
  // Thứ tự: nhân vật -> khung -> biểu cảm và nền -> ánh sáng, ống kính -> giải phẫu -> khoá nhận dạng -> hoàn thiện.
  const prompt = [
    description,
    shot,
    NEUTRAL_EXPRESSION,
    NEUTRAL_BACKDROP,
    LIGHT,
    lens,
    ANATOMY,
    IDENTITY_LOCK,
    FINISH,
  ].join(', ');
  if (prompt.length > MAX_FINAL_PROMPT) {
    return {
      ok: false,
      reason: {
        vi: 'Mô tả quá dài sau khi tối ưu. Hãy rút gọn bớt chi tiết.',
        en: 'The description is too long after optimisation. Please shorten it.',
      },
    };
  }
  return { ok: true, prompt, aspectRatio };
}

/**
 * Dựng prompt từ mô tả ĐÃ LÀM GIÀU (Gemini). Giới hạn mô tả là MAX_ENRICHED (dài hơn mô tả người dùng),
 * vẫn chặn nội dung gợi dục và giữ giới hạn prompt cuối.
 */
export function buildEnrichedPrompt(input: { description: string; framing: CharacterFraming }): BuildResult {
  const description = cleanDescription(input.description);
  if (!FRAMING_TEXT[input.framing]) return { ok: false, reason: { vi: 'Kiểu khung nhân vật không hợp lệ.', en: 'Invalid character framing.' } };
  if (description.length < MIN_DESCRIPTION || description.length > MAX_ENRICHED) {
    return { ok: false, reason: { vi: 'Mô tả đã làm giàu không hợp lệ.', en: 'The enriched description is invalid.' } };
  }
  if (BLOCK_RE.test(description)) {
    return { ok: false, reason: { vi: 'Mô tả có nội dung không phù hợp.', en: 'The description contains unsuitable content.' } };
  }
  const composed = composePrompt(description, input.framing);
  if (!composed.ok) return composed;
  return { ok: true, prompt: composed.prompt, aspectRatio: composed.aspectRatio, framing: input.framing, warnings: [] };
}

/** Mô tả đã làm giàu (do Gemini viết) tối đa bao nhiêu ký tự. Dư chỗ để prompt cuối vẫn dưới MAX_FINAL_PROMPT. */
export const MAX_ENRICHED = 520;

/** Chữ cái Latin và tiếng Việt (À-ỹ gồm cả đ). */
const HAS_VI_RE = /[À-ỹ]/;

/**
 * Kiểm tra mô tả do model viết trước khi đưa vào prompt. Trả về null nếu không đạt
 * (khi đó người gọi dùng mô tả gốc của người dùng). Quy tắc:
 *  - độ dài hợp lý, không có nội dung gợi dục, không mô tả nền / cảnh / biểu cảm (các phần này do ràng buộc cố định lo);
 *  - không có phủ định (FLUX không xử lý phủ định);
 *  - với mô tả gốc không dấu, phải giữ lại đa số từ chi tiết của người dùng (không để model thay nhân vật).
 */
export function sanitizeEnrichedDescription(raw: unknown, original: string): string | null {
  let t = cleanDescription(raw).replace(/^(description|mô tả|prompt)\s*:\s*/i, '');
  if (t.length < 30 || t.length > MAX_ENRICHED) return null;
  if (BLOCK_RE.test(t) || CONFLICT_RE.test(t)) return null;
  if (/\b(not|without|avoid|never|no)\b/i.test(t)) return null;
  if (!HAS_VI_RE.test(original)) {
    const words = original.toLowerCase().match(/[a-z]{4,}/g) ?? [];
    if (words.length > 0) {
      const lower = t.toLowerCase();
      const kept = words.filter((w) => lower.includes(w)).length;
      if (kept / words.length < 0.5) return null;
    }
  }
  return t;
}

/** Gợi ý mô tả nhân vật cho nút gợi ý nhanh (tiếng Anh vì FLUX cho kết quả tốt hơn). */
export const CHARACTER_IDEAS: Array<{ vi: string; en: string }> = [
  {
    vi: 'Nữ kiếm khách trẻ, tóc đen buộc cao, áo choàng xanh đậm, găng tay da',
    en: 'Young female swordswoman, black hair tied high, deep blue hooded robe, leather gloves',
  },
  {
    vi: 'Nam thám tử trung niên, áo khoác trench coat màu be, kính gọng tròn, râu mỏng',
    en: 'Middle-aged male detective, beige trench coat, round wire-frame glasses, thin beard',
  },
  {
    vi: 'Cô gái Việt Nam, áo dài trắng, tóc dài thẳng, đeo khuyên tai bạc nhỏ',
    en: 'Vietnamese young woman, white ao dai, long straight hair, small silver earrings',
  },
];
