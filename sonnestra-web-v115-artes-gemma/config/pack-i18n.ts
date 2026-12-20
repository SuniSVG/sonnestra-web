import type { CreditPack } from '@/config/pricing';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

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


/** Bản tiếng Trung giản thể: tên, mô tả và đặc tính. Thiếu thì rơi về tiếng Anh. */
const PACK_ZH: Record<string, { name: string; description: string; features?: string[] }> = {
  pack_trial: {
    name: '试用包',
    description: '新用户首次体验，每个账户限购一次。',
    features: ['30 个 credit 用于生成视频', '足够生成 3 段 5 秒视频（720p）', '同时支持文生视频与图生视频', '每个账户限购一次', '系统错误时自动退还 credit'],
  },
  pack_topup: {
    name: '快速充值',
    description: '按需灵活加购，适合少量快速充值。',
    features: ['60 个 credit 立即可用', '可生成 6 段 5 秒视频或 3 个 10 秒视频（720p）', '完整支持 16:9、9:16、1:1', '视频存储在高速 VPS 服务器上', 'credit 永不过期'],
  },
  pack_boost: {
    name: '强力充值',
    description: '充值更多，每分钟成本更低，适合经常使用的用户。',
    features: ['120 个 credit 立即可用', '可生成 12 段 5 秒视频或 6 个 10 秒视频（720p）', '完整支持 16:9、9:16、1:1', '视频存储在高速 VPS 服务器上', 'credit 永不过期'],
  },
  member_starter: { name: '入门会员', description: '注册赠送 80 个主 token，每天恢复 20 个 token。' },
  member_creator: { name: '创作会员', description: '注册赠送 200 个主 token，每天恢复 40 个 token。' },
  member_agency: { name: '企业会员', description: '注册赠送 500 个主 token，每天恢复 80 个 token。' },
  member_bulk: { name: '生产会员', description: '注册赠送 1,333 个主 token，每天恢复 150 个 token。' },
};

/** Thứ tự dự phòng: bản của ngôn ngữ đang dùng → tiếng Anh → tiếng Việt. */
export function packName(pack: CreditPack, locale: Locale): string {
  return pick(locale, { vi: pack.name, en: PACK_EN[pack.id]?.name ?? pack.name, zh: PACK_ZH[pack.id]?.name ?? PACK_EN[pack.id]?.name ?? pack.name });
}

export function packDescription(pack: CreditPack, locale: Locale): string {
  return pick(locale, { vi: pack.description, en: PACK_EN[pack.id]?.description ?? pack.description, zh: PACK_ZH[pack.id]?.description ?? PACK_EN[pack.id]?.description ?? pack.description });
}

export function packFeatures(pack: CreditPack, locale: Locale): string[] {
  return pick(locale, { vi: pack.features, en: PACK_EN[pack.id]?.features ?? pack.features, zh: PACK_ZH[pack.id]?.features ?? PACK_EN[pack.id]?.features ?? pack.features });
}
