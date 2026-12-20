/**
 * Lập kế hoạch Affiliate Ads (chạy trên web, không gọi máy chủ ngoài).
 * Mỗi đoạn tối đa 5 giây, chia kịch bản theo dấu phẩy và ước lượng số âm tiết mỗi giây.
 * Không tự tăng tốc giọng: nói quá dài thì báo lỗi (ok: false).
 * Bản chia theo giọng đọc chính xác cần VieNeu, sẽ tính khi tạo video.
 */
import {
  FM_MAX_SCRIPT_CHARS,
  FM_SEG_SEC,
  FM_SYLLABLES_PER_SEC,
  affiliateTokenCost,
} from '@/config/affiliate';

export interface AffiliateSegment {
  text: string;
  /** Thoại gửi cho Pika, dạng "S1: [Vietnamese] ...". */
  dialogue: string;
  seconds: number;
}

export interface AffiliatePlan {
  ok: boolean;
  segments: AffiliateSegment[];
  /** Tổng thời lượng video (giây). */
  seconds: number;
  warnings: string[];
}

export function estimateSpeech(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.round((words / FM_SYLLABLES_PER_SEC) * 100) / 100;
}

export function splitClauses(script: string): string[] {
  return (script.match(/[^,;.?!]+[,;.?!]*/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

export function planCommaSplit(script: string, requestedSec: number): AffiliatePlan {
  const warnings: string[] = [];
  const text = script.trim();
  if (!text) return { ok: false, segments: [], seconds: requestedSec, warnings: ['Kịch bản trống.'] };
  if (text.length > FM_MAX_SCRIPT_CHARS) {
    return { ok: false, segments: [], seconds: requestedSec, warnings: [`Kịch bản vượt ${FM_MAX_SCRIPT_CHARS} ký tự.`] };
  }

  const slots = requestedSec / FM_SEG_SEC;
  const groups: string[][] = [];
  let cur: string[] = [];
  let curSec = 0;
  for (const clause of splitClauses(text)) {
    const sec = estimateSpeech(clause);
    if (sec > FM_SEG_SEC) {
      // Một mệnh đề không thể cắt giữa chừng (Pika sẽ lệch môi), nên báo lỗi để người dùng rút ngắn.
      return {
        ok: false,
        segments: [],
        seconds: requestedSec,
        warnings: [...warnings, `Một cụm "${clause.slice(0, 40)}…" dài hơn ${FM_SEG_SEC} giây, hãy rút ngắn hoặc tách thành các câu ngắn hơn.`],
      };
    }
    if (cur.length > 0 && curSec + sec > FM_SEG_SEC) {
      groups.push(cur);
      cur = [];
      curSec = 0;
    }
    cur.push(clause);
    curSec += sec;
  }
  if (cur.length > 0) groups.push(cur);

  if (groups.length > slots) {
    return {
      ok: false,
      segments: [],
      seconds: requestedSec,
      warnings: [
        ...warnings,
        `Kịch bản cần khoảng ${groups.length} đoạn nhưng video ${requestedSec} giây chỉ có ${slots}. Hãy rút ngắn kịch bản hoặc tăng thời lượng.`,
      ],
    };
  }

  const segments: AffiliateSegment[] = groups.map((g) => {
    const t = g.join(' ');
    // Mỗi đoạn là một lần gọi Pika riêng, nên thoại luôn là S1 (khớp VPS engine/affiliate.ts).
    return { text: t, dialogue: `S1: [Vietnamese] ${t}`, seconds: FM_SEG_SEC };
  });
  const finalSec = segments.length * FM_SEG_SEC;
  if (finalSec < requestedSec) {
    warnings.push(`Kịch bản chỉ đủ ${segments.length} đoạn, video được rút còn ${finalSec} giây (đã chọn ${requestedSec} giây).`);
  }
  return { ok: true, segments, seconds: finalSec, warnings };
}

export function estimateCost(seconds: number): number {
  return affiliateTokenCost(seconds);
}
