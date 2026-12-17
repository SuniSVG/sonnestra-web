export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  plan_id?: string | null;
  plan_expires_at?: string | null;
  created_at: string;
}

export type OrderStatus = 'pending' | 'paid' | 'expired' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  user_id: string;
  pack_id: string;
  amount_vnd: number;
  credits: number;
  code: string;
  status: OrderStatus;
  created_at: string;
  paid_at?: string | null;
  expires_at: string;
}

export interface Payment {
  id: string;
  sepay_transaction_id: string;
  order_id?: string | null;
  amount_vnd: number;
  raw: Record<string, unknown>;
  received_at: string;
}

export interface CreditLedgerEntry {
  id: string;
  user_id: string;
  delta: number;
  balance_after: number;
  reason: string;
  ref_type?: string | null;
  ref_id?: string | null;
  created_at: string;
}

export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'refunded';

import type { MinimalAdsOptions } from '@/lib/minimal-ads/contract';

export interface JobOptions {
  duration: '5s' | '10s' | '15s' | '20s' | '25s' | '30s';
  aspectRatio: '16:9' | '9:16' | '1:1';
  resolution: '720p' | '1080p';
  style: string;
  pipeline?: string;
  referenceImages?: string[];
  lookbook?: { outfits?: string[]; graph?: import('@/lib/lookbook-graph').LookGraphInput; faces: string[]; aspectRatio?: '16:9' | '9:16' | '1:1'; seed?: number };
  service?: 'pika' | 'wan' | 'ltx';
  scriptOptions?: { parts: number; aspect: '9:16' | '16:9' | '1:1'; lang: 'vi' | 'en'; secondsPerPart: number };
  imageService?: 'flux' | 'qwen' | 'minimax';
  /** Model dựng khung đầu cho video có ảnh tham chiếu. */
  keyframeService?: 'flux' | 'minimax';
  /** Nâng cấp prompt bằng Qwen3.5-Omni (1 token). Chỉ true khi đã trừ token. */
  /** Tải nguồn bằng yt-dlp (kind source). */
  source?: { url: string; quality: '720p' | '1080p' | 'audio' };
  /** Tuỳ chọn pixel hóa (kind pixel). */
  pixel?: {
    mode: 'generate' | 'upload' | 'reprocess';
    cellSize: 16 | 24 | 32 | 48 | 64 | 128;
    colors: number;
    removeBg?: boolean;
    cleanup?: boolean;
    layout?: 'single' | 'directions8' | 'animation';
    frames?: number;
    view?: 'side' | 'front' | 'three_quarter';
    imageService?: 'flux' | 'minimax';
    sourceJobId?: string;
  };
  /** Tuỳ chọn giọng đọc VieNeu (kind voice). */
  voice?: { text: string; voice?: string; gender?: 'nu' | 'nam'; speed?: number };
  /** Tuỳ chọn tạo nhạc (Artes 1.0 Music). */
  music?: {
    mode: 'simple' | 'studio';
    title?: string;
    description?: string;
    lyrics?: string;
    instrumental: boolean;
    globalMeta?: string;
    vocals?: string;
    arrangement?: string;
    duration: number;
    seed?: number;
    randomizeSeed: boolean;
    headroom: number;
    steps: number;
    guidance: number;
  };
  /** 'hd': ảnh FLUX ~1 megapixel thay vì 4K (ảnh trung gian). */
  imageSize?: 'hd';
  voiceover?: { text: string; voice?: string; gender?: 'nu' | 'nam'; speed?: number };
  /** Tuỳ chọn Minimal Ads (kind minimal_ads). */
  minimalAds?: MinimalAdsOptions;
  /** Affiliate Ads (kind affiliate_ads): người trong ảnh nói kịch bản qua Pika H3 Flex. */
  affiliate?: { script: string; durationSec: number; aspect: '9:16' | '16:9' | '1:1'; image: string };
  /** Dịch phụ đề video (kind video_translate, chỉ admin). */
  translate?: { inputKey: string; publish?: boolean; originalName?: string };
  /** Chế độ hành động: có bản video tăng tốc x1.25 (fast_output_key). */
  actionMode?: boolean;
}

export interface VideoJob {
  id: string;
  user_id: string;
  status: JobStatus;
  /** 'video' (job cũ) hoặc 'image'. */
  kind?: 'video' | 'image' | 'script' | 'minimal_ads' | 'music' | 'video_translate' | 'affiliate_ads' | 'voice' | 'pixel' | 'source';
  result_text?: string | null;
  prompt: string;
  options: JobOptions;
  credit_cost: number;
  provider: string;
  attempts: number;
  error?: string | null;
  output_key?: string | null;
  /** Bản video tăng tốc x1.25 (chỉ khi bật chế độ hành động). */
  fast_output_key?: string | null;
  created_at: string;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface ProviderKey {
  id: string;
  provider: string;
  label: string;
  key_encrypted: string;
  enabled: boolean;
  max_concurrent: number;
  in_flight: number;
  cooldown_until?: string | null;
  cooldown_reason?: string | null;
  last_error?: string | null;
  ok_count?: number | null;
  quota_hits?: number | null;
  last_used_at?: string | null;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: Record<string, unknown>;
  created_at: string;
}
