import type { ConversationDTO } from './types';

export interface ConversationGroup {
  label: 'Đã ghim' | 'Hôm nay' | 'Hôm qua' | '7 ngày trước' | '30 ngày trước' | 'Cũ hơn';
  items: ConversationDTO[];
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Gom hội thoại theo nhóm như sidebar của Claude: đã ghim trước, rồi theo
 * ngày. `now` được truyền vào để test được và tránh lệch múi giờ giữa lúc
 * render và lúc tính.
 */
export function groupConversations(items: ConversationDTO[], now: Date = new Date()): ConversationGroup[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const buckets: Record<ConversationGroup['label'], ConversationDTO[]> = {
    'Đã ghim': [],
    'Hôm nay': [],
    'Hôm qua': [],
    '7 ngày trước': [],
    '30 ngày trước': [],
    'Cũ hơn': [],
  };

  for (const c of items) {
    if (c.isPinned) {
      buckets['Đã ghim'].push(c);
      continue;
    }
    const t = new Date(c.lastMessageAt ?? c.updatedAt).getTime();
    if (t >= startOfToday) buckets['Hôm nay'].push(c);
    else if (t >= startOfToday - DAY) buckets['Hôm qua'].push(c);
    else if (t >= startOfToday - 7 * DAY) buckets['7 ngày trước'].push(c);
    else if (t >= startOfToday - 30 * DAY) buckets['30 ngày trước'].push(c);
    else buckets['Cũ hơn'].push(c);
  }

  return (Object.keys(buckets) as ConversationGroup['label'][])
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}
