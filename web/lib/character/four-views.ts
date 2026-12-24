/**
 * Bốn góc toàn thân của nhân vật: chính diện, nghiêng trái, sau lưng, nghiêng phải.
 * Mỗi góc là một ảnh FLUX riêng, dùng cùng khối ràng buộc nền xám và biểu cảm trung tính của
 * neutral-prompt.ts. Không gọi mạng, không import UI, nên test được bằng Node.
 *
 * Nhất quán nhân vật: không có seed cho job ảnh, nên các góc còn lại dùng ảnh chính diện làm
 * tham chiếu (REFERENCE_LOCK). Khi có tham chiếu, prompt nhấn mạnh phải giữ đúng khuôn mặt và trang phục.
 */
import {
  ANATOMY,
  BLOCK_RE,
  cleanDescription,
  FINISH,
  IDENTITY_LOCK,
  LIGHT,
  MAX_DESCRIPTION,
  MAX_ENRICHED,
  MAX_FINAL_PROMPT,
  MIN_DESCRIPTION,
  NEUTRAL_BACKDROP,
  NEUTRAL_EXPRESSION,
  wordRe,
  type Bilingual,
} from './neutral-prompt';

export const VIEWS = ['front', 'left', 'back', 'right'] as const;
export type ViewId = (typeof VIEWS)[number];

export const VIEW_INFO: Record<ViewId, { label: Bilingual; hint: Bilingual }> = {
  front: {
    label: { vi: 'Chính diện', en: 'Front' },
    hint: { vi: 'Nhìn thẳng máy ảnh', en: 'Facing the camera' },
  },
  left: {
    label: { vi: 'Nghiêng trái', en: 'Left profile' },
    hint: { vi: 'Quay 90° sang trái khung', en: 'Turned 90° to the left' },
  },
  back: {
    label: { vi: 'Sau lưng', en: 'Back' },
    hint: { vi: 'Nhìn từ phía sau', en: 'Seen from behind' },
  },
  right: {
    label: { vi: 'Nghiêng phải', en: 'Right profile' },
    hint: { vi: 'Quay 90° sang phải khung', en: 'Turned 90° to the right' },
  },
};

/** Thứ tự ưu tiên: góc chính diện được tạo trước làm tham chiếu cho các góc khác. */
export const PRIMARY_VIEW: ViewId = 'front';

/** Mọi góc là toàn thân, đứng thẳng, tỉ lệ 9:16 như khung "Toàn thân" hiện có. */
export const VIEW_ASPECT = '9:16' as const;

const SHOT: Record<ViewId, string> = {
  front:
    'full body character turnaround, front view facing the camera directly, head to feet fully visible inside the frame with clear margin, neutral standing A-pose, arms relaxed at the sides',
  left:
    'full body character turnaround, left side profile view, body turned exactly 90 degrees so the character faces the left edge of the frame, head to feet fully visible, neutral standing pose, arms relaxed at the sides',
  back:
    'full body character turnaround, back view, the character facing away from the camera, showing the back of the outfit and the hairstyle, head to feet fully visible, neutral standing pose, arms relaxed at the sides',
  right:
    'full body character turnaround, right side profile view, body turned exactly 90 degrees so the character faces the right edge of the frame, head to feet fully visible, neutral standing pose, arms relaxed at the sides',
};

/** Biểu cảm theo góc. Góc sau lưng không thấy mặt nên ghi rõ mặt bị khuất, không mô tả biểu cảm. */
const FACE: Record<ViewId, string> = {
  front: NEUTRAL_EXPRESSION,
  left: 'resting neutral face in profile, mouth closed and relaxed, calm and emotionally blank',
  back: 'face hidden from the camera, head turned away, no facial expression visible',
  right: 'resting neutral face in profile, mouth closed and relaxed, calm and emotionally blank',
};

const LENS = '70mm lens at f/8, eye level, centered, the same scale in every view';

export const REFERENCE_LOCK =
  'the same character as the reference image, matching its face, hairstyle, outfit colours and body proportions exactly';

/* Từ biểu cảm người dùng hay thêm vào mô tả. Mô tả chứa chúng sẽ bị cảnh báo, không bị chặn. */
export const EXPRESSION_RE = wordRe([
  'smil\\w*', 'grin\\w*', 'laugh\\w*', 'angry', 'anger', 'rage', 'cry\\w*', 'sad\\w*', 'scream\\w*',
  'smirk\\w*', 'frown\\w*', 'wink\\w*', 'happy', 'joy\\w*', 'excited', 'pout\\w*', 'shout\\w*', 'tears?',
  'surpris\\w*', 'furious', 'worried', 'scared',
  'cười\\w*', 'mỉm cười', 'giận', 'tức', 'khóc', 'buồn', 'vui', 'nhăn mặt', 'nháy mắt', 'mếu', 'hét',
  'sợ', 'ngạc nhiên', 'lo lắng', 'nhăn nhó', 'bực',
]);

export function expressionWarning(description: string): Bilingual | null {
  if (!EXPRESSION_RE.test(cleanDescription(description))) return null;
  return {
    vi: 'Mô tả có biểu cảm. Chế độ nhân vật luôn giữ mặt bình thản, nên biểu cảm này sẽ không xuất hiện. Hãy bỏ nó khỏi mô tả.',
    en: 'The description contains an expression. Character mode always keeps a calm face, so it will not appear. Remove it from the description.',
  };
}

export type ViewBuildResult = { ok: true; prompt: string; aspectRatio: typeof VIEW_ASPECT } | { ok: false; reason: Bilingual };

/**
 * Dựng prompt cho một góc. `hasReference` là true khi có ảnh tham chiếu để khoá nhận dạng.
 * Thứ tự: mô tả nhân vật, khung góc, biểu cảm, nền, ánh sáng, ống kính, giải phẫu, khoá, [tham chiếu], hoàn thiện.
 */
export function buildViewPrompt(input: { description: string; view: ViewId; hasReference: boolean; enriched?: boolean }): ViewBuildResult {
  if (!SHOT[input.view]) return { ok: false, reason: { vi: 'Góc nhân vật không hợp lệ.', en: 'Invalid character view.' } };
  const description = cleanDescription(input.description);
  if (description.length < MIN_DESCRIPTION) {
    return { ok: false, reason: { vi: `Mô tả nhân vật cần ít nhất ${MIN_DESCRIPTION} ký tự.`, en: `The character description needs at least ${MIN_DESCRIPTION} characters.` } };
  }
  const maxLen = input.enriched ? MAX_ENRICHED : MAX_DESCRIPTION;
  if (description.length > maxLen) {
    return { ok: false, reason: { vi: `Mô tả nhân vật không được vượt quá ${maxLen} ký tự.`, en: `The character description must not exceed ${maxLen} characters.` } };
  }
  if (BLOCK_RE.test(description)) {
    return { ok: false, reason: { vi: 'Mô tả có nội dung tình dục hoá hoặc không phù hợp. Nhân vật tham chiếu chỉ mặc đồ, không gợi dục.', en: 'The description contains sexualised or unsuitable content. Reference characters are fully clothed and non-sexual.' } };
  }
  const parts = [
    description,
    SHOT[input.view],
    FACE[input.view],
    NEUTRAL_BACKDROP,
    LIGHT,
    LENS,
    ANATOMY,
    IDENTITY_LOCK,
    ...(input.hasReference ? [REFERENCE_LOCK] : []),
    FINISH,
  ];
  const prompt = parts.join(', ');
  if (prompt.length > MAX_FINAL_PROMPT) {
    return { ok: false, reason: { vi: 'Mô tả quá dài sau khi tối ưu. Hãy rút gọn bớt chi tiết.', en: 'The description is too long after optimisation. Please shorten it.' } };
  }
  return { ok: true, prompt, aspectRatio: VIEW_ASPECT };
}

