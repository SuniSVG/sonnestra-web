import type { CreditPack } from '@/config/pricing';

/**
 * Bản dịch tiếng Anh của tên, mô tả và đặc tính từng gói.
 * Dữ liệu gốc trong config/pricing.ts là tiếng Việt; tiếng Việt luôn lấy từ đó.
 */
const PACK_EN: Record<string, { name: string; description: string; features?: string[] }> = {
  pack_trial: {
    name: 'Trial',
    description: 'A first-time try-out for new users. Each account can buy it once.',
    features: [
      '30 credits for video generation',
      'Enough for 3 five-second segments (720p)',
      'Supports both Text-to-Video & Image-to-Video',
      'One purchase per account',
      'Automatic credit refund on system errors',
    ],
  },
  pack_topup: {
    name: 'Quick Top-up',
    description: 'Flexible top-up when you only need a few more credits.',
    features: [
      '60 credits, usable immediately',
      '6 five-second segments or 3 ten-second videos (720p)',
      'Full support for 16:9, 9:16 and 1:1',
      'Videos stored on high-speed VPS servers',
      'Credits never expire',
    ],
  },
  pack_boost: {
    name: 'Power Top-up',
    description: 'More credits at a lower price per minute for regular use.',
    features: [
      '120 credits, usable immediately',
      '12 five-second segments or 6 ten-second videos (720p)',
      'Full support for 16:9, 9:16 and 1:1',
      'Videos stored on high-speed VPS servers',
      'Credits never expire',
    ],
  },
  member_starter: {
    name: 'Starter Plan',
    description: '80 main tokens at sign-up, plus 20 tokens regenerated daily.',
  },
  member_creator: {
    name: 'Creator Plan',
    description: '200 main tokens at sign-up, plus 40 tokens regenerated daily.',
  },
  member_agency: {
    name: 'Business Plan',
    description: '500 main tokens at sign-up, plus 80 tokens regenerated daily.',
  },
  member_bulk: {
    name: 'Production Plan',
    description: '1,333 main tokens at sign-up, plus 150 tokens regenerated daily.',
  },
};

export function packName(pack: CreditPack, en: boolean): string {
  return en ? PACK_EN[pack.id]?.name ?? pack.name : pack.name;
}

export function packDescription(pack: CreditPack, en: boolean): string {
  return en ? PACK_EN[pack.id]?.description ?? pack.description : pack.description;
}

export function packFeatures(pack: CreditPack, en: boolean): string[] {
  return en ? PACK_EN[pack.id]?.features ?? pack.features : pack.features;
}
