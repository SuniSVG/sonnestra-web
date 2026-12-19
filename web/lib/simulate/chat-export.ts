'use client';

import {
  AVATAR_FALLBACKS,
  AVATAR_IMAGES,
  REACTION_META,
  sanitizeImageCaption,
  ZALO_STICKERS,
} from './zalo-assets';
import { encodeWavBlob } from './vieneu-browser-engine';
import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { createFreshFFmpeg } from '@/lib/localsub/ffmpeg-renderer';
import {
  getDefaultVoiceIdForName,
  getSenderVoiceKey,
  prepareSpeakableText,
  sortMessagesChronologically,
} from './vieneu-voices';
import {
  normalizeRecordDelay,
} from './zalo-types';
import type {
  AvatarKey,
  Conversation,
  PlatformMode,
  ZaloMessage,
  ZaloSettings,
} from './zalo-types';

export type VideoAspectRatio = '9:16' | '4:5' | '16:9';

/** Lưới khung hình: mọi mốc thời gian của tin nhắn được làm tròn theo lưới này để giọng và hình khớp nhau. */
export const VIDEO_FPS = 30;
const quantizeToFrame = (sec: number) => Math.round(sec * VIDEO_FPS) / VIDEO_FPS;

export interface ExportProgress {
  phase: 'synthesizing' | 'rendering' | 'encoding';
  current: number;
  total: number;
  percent: number;
  message: string;
}

export interface ExportResult {
  kind: 'audio' | 'video';
  url: string;
  filename: string;
  mimeType: string;
  durationSec: number;
}

interface TimelineStep {
  msg: ZaloMessage;
  speakText: string | null;
  audioBuffer: AudioBuffer | null;
  startSec: number;
  speakEndSec: number;
  endSec: number;
}

export function sanitizeFilename(raw: string): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'chat-vieneu';
}

export function triggerBrowserDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
  }, 150);
}

function resolveVoiceForMsg(
  msg: ZaloMessage,
  settings: ZaloSettings,
  speakerOrderMap: Map<string, number>
): string {
  if ((settings.vieneuVoiceMode ?? 'per_person') === 'single') {
    return settings.vieneuSingleVoiceId || 'Hải Đăng';
  }
  const key = getSenderVoiceKey(msg);
  const assigned = settings.vieneuSenderVoices?.[key];
  if (assigned) return assigned;
  const idx = speakerOrderMap.get(key) ?? 0;
  return getDefaultVoiceIdForName(msg.senderName, msg.isMe, idx);
}

async function decodeBlobUrlToAudioBuffer(
  blobUrl: string,
  audioCtx: BaseAudioContext
): Promise<AudioBuffer> {
  const res = await fetch(blobUrl);
  const arrBuf = await res.arrayBuffer();
  return audioCtx.decodeAudioData(arrBuf);
}

async function buildChronologicalAudioTimeline(params: {
  conversation: Conversation;
  settings: ZaloSettings;
  fetchAudioUrl: (text: string, voiceId: string) => Promise<string>;
  audioCtx: BaseAudioContext;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ steps: TimelineStep[]; totalDurationSec: number }> {
  const {
    conversation,
    settings,
    fetchAudioUrl,
    audioCtx,
    onProgress,
    signal,
  } = params;

  const sorted = sortMessagesChronologically(conversation.messages);
  if (sorted.length === 0) {
    throw new Error('Cuộc trò chuyện chưa có tin nhắn nào để xuất.');
  }

  const speakerOrderMap = new Map<string, number>();
  sorted.forEach((m) => {
    const k = getSenderVoiceKey(m);
    if (!speakerOrderMap.has(k)) {
      speakerOrderMap.set(k, speakerOrderMap.size);
    }
  });

  const includeSystem = Boolean(settings.vieneuReadSystem);
  const playbackRate = settings.vieneuPlaybackRate ?? 1.0;
  const delaySec = normalizeRecordDelay(settings.recordDelaySec);

  const decodedItems: Array<{
    msg: ZaloMessage;
    speakText: string | null;
    audioBuffer: AudioBuffer | null;
  }> = [];

  for (let i = 0; i < sorted.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Đã hủy xuất file', 'AbortError');
    }
    const msg = sorted[i];
    const speakText = prepareSpeakableText(msg, includeSystem);
    onProgress({
      phase: 'synthesizing',
      current: i + 1,
      total: sorted.length,
      percent: Math.round(((i + 1) / sorted.length) * 100),
      message: speakText
        ? `Đang tổng hợp giọng VieNeu (${i + 1}/${sorted.length})...`
        : `Đang chuẩn bị tin nhắn (${i + 1}/${sorted.length})...`,
    });

    let audioBuffer: AudioBuffer | null = null;
    if (speakText) {
      const voiceId = resolveVoiceForMsg(msg, settings, speakerOrderMap);
      const url = await fetchAudioUrl(speakText, voiceId);
      if (signal?.aborted) {
        throw new DOMException('Đã hủy xuất file', 'AbortError');
      }
      audioBuffer = await decodeBlobUrlToAudioBuffer(url, audioCtx);
    }

    decodedItems.push({ msg, speakText, audioBuffer });
  }

  let cursorSec = quantizeToFrame(0.35);
  const steps: TimelineStep[] = [];
  for (let i = 0; i < decodedItems.length; i++) {
    const item = decodedItems[i];
    const startSec = cursorSec;
    const audioDur = item.audioBuffer
      ? item.audioBuffer.duration / playbackRate
      : 0;
    // Khoảng chờ tính từ lúc bắt đầu tin: tin ngắn vẫn đợi đủ delay,
    // tin dài hơn delay thì đợi giọng đọc xong. Tin cuối giữ đuôi 0.75 s sau khi đọc.
    const speakEndSec = quantizeToFrame(startSec + audioDur);
    const endSec =
      i < decodedItems.length - 1
        ? quantizeToFrame(Math.max(speakEndSec, startSec + delaySec))
        : quantizeToFrame(speakEndSec + 0.75);
    steps.push({
      msg: item.msg,
      speakText: item.speakText,
      audioBuffer: item.audioBuffer,
      startSec,
      speakEndSec,
      endSec,
    });
    cursorSec = endSec;
  }

  return { steps, totalDurationSec: cursorSec };
}

export async function exportCombinedAudioWav(params: {
  conversation: Conversation;
  settings: ZaloSettings;
  fetchAudioUrl: (text: string, voiceId: string) => Promise<string>;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const { conversation, settings, fetchAudioUrl, onProgress, signal } = params;
  const sampleRate = 48000;
  const probeCtx = new OfflineAudioContext(1, sampleRate, sampleRate);

  const { steps, totalDurationSec } = await buildChronologicalAudioTimeline({
    conversation,
    settings,
    fetchAudioUrl,
    audioCtx: probeCtx,
    onProgress,
    signal,
  });

  const hasAnyAudio = steps.some((s) => s.audioBuffer !== null);
  if (!hasAnyAudio) {
    throw new Error(
      'Không có nội dung văn bản nào để tạo file ghi âm VieNeu.'
    );
  }

  if (signal?.aborted) {
    throw new DOMException('Đã hủy xuất file', 'AbortError');
  }

  onProgress({
    phase: 'encoding',
    current: steps.length,
    total: steps.length,
    percent: 95,
    message: 'Đang ghép nối thành 1 file ghi âm WAV...',
  });

  const playbackRate = settings.vieneuPlaybackRate ?? 1.0;
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * sampleRate));
  const offline = new OfflineAudioContext(1, totalFrames, sampleRate);

  for (const step of steps) {
    if (!step.audioBuffer) continue;
    const src = offline.createBufferSource();
    src.buffer = step.audioBuffer;
    src.playbackRate.value = playbackRate;
    src.connect(offline.destination);
    src.start(step.startSec);
  }

  const rendered = await offline.startRendering();
  const mono = rendered.getChannelData(0);
  const wavBlob = encodeWavBlob(mono, sampleRate);
  const url = URL.createObjectURL(wavBlob);
  const filename = `${sanitizeFilename(conversation.name)}-vieneu-ghi-am.wav`;

  onProgress({
    phase: 'encoding',
    current: steps.length,
    total: steps.length,
    percent: 100,
    message: 'Đã xuất xong file ghi âm tổng hợp!',
  });

  return {
    kind: 'audio',
    url,
    filename,
    mimeType: 'audio/wav',
    durationSec: totalDurationSec,
  };
}

// ---------------------------------------------------------------------------
// Canvas 2D Chat Renderer + MediaRecorder Video Export
// ---------------------------------------------------------------------------

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function preloadConversationImages(
  conversation: Conversation
): Promise<Map<string, HTMLImageElement>> {
  const urls = new Set<string>();
  const roomSrc =
    conversation.customAvatarUrl || AVATAR_IMAGES[conversation.avatarKey]?.src;
  if (roomSrc) urls.add(roomSrc);
  if (conversation.chatBackgroundImage) {
    urls.add(conversation.chatBackgroundImage);
  }
  for (const m of conversation.messages) {
    const avSrc = m.customAvatarUrl || AVATAR_IMAGES[m.senderAvatar]?.src;
    if (avSrc) urls.add(avSrc);
    if (m.imageUrl) urls.add(m.imageUrl);
  }

  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(urls).map(async (u) => {
      const img = await loadImg(u);
      if (img) map.set(u, img);
    })
  );
  return map;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        // Break ultra-long unspaced tokens
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

const AVATAR_GRADIENT_COLORS: Record<AvatarKey, [string, string]> = {
  cho_dev: ['#0068ff', '#00b4d8'],
  cat_meme: ['#334155', '#1e293b'],
  duck_meme: ['#16a34a', '#15803d'],
  minh_tuan: ['#0284c7', '#0369a1'],
  ngoc_linh: ['#db2777', '#be185d'],
  me: ['#0068ff', '#004ec4'],
  cloud: ['#0ea5e9', '#0284c7'],
  frontend_group: ['#4f46e5', '#4338ca'],
  nextjs_community: ['#0f172a', '#334155'],
  football_group: ['#059669', '#047857'],
  duc_qtv: ['#d97706', '#b45309'],
  khanh_vy: ['#9333ea', '#7e22ce'],
  hoang_nam: ['#0d9488', '#0f766e'],
};

function drawAvatarCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  avatarKey: AvatarKey,
  customUrl: string | undefined,
  name: string,
  images: Map<string, HTMLImageElement>
) {
  const src = customUrl || AVATAR_IMAGES[avatarKey]?.src;
  const img = src ? images.get(src) : undefined;
  const r = size / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    const scale = Math.max(size / img.width, size / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
  } else {
    const [c1, c2] = AVATAR_GRADIENT_COLORS[avatarKey] ?? ['#0068ff', '#0284c7'];
    const grad = ctx.createLinearGradient(x, y, x + size, y + size);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, size, size);

    const fallback = AVATAR_FALLBACKS[avatarKey];
    const initials =
      fallback?.initials ||
      name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((s) => s[0]?.toUpperCase() ?? '')
        .join('') ||
      'Z';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(size * 0.38)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, x + r, y + r + 1);
  }
  ctx.restore();
}

interface MeasuredCard {
  msg: ZaloMessage;
  height: number;
  bubbleWidth: number;
  lines: string[];
  replyLines: string[];
  captionLines: string[];
  imageDrawW: number;
  imageDrawH: number;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
}

function getPlatformPalette(mode: PlatformMode, dark: boolean) {
  if (mode === 'messenger') {
    return dark
      ? {
          bg: '#18191a',
          headerBg: '#242526',
          headerBorder: '#3a3b3c',
          text: '#e4e6eb',
          muted: '#b0b3b8',
          inBubble: '#3e4042',
          inBorder: '#3e4042',
          outBubble: '#0084ff',
          outBorder: '#0084ff',
          outText: '#ffffff',
          accent: '#0084ff',
          pillBg: '#242526',
        }
      : {
          bg: '#ffffff',
          headerBg: '#ffffff',
          headerBorder: '#e5e7eb',
          text: '#050505',
          muted: '#65676b',
          inBubble: '#f0f0f0',
          inBorder: '#e5e7eb',
          outBubble: '#0084ff',
          outBorder: '#0084ff',
          outText: '#ffffff',
          accent: '#0084ff',
          pillBg: '#ffffff',
        };
  }
  if (mode === 'discord') {
    return dark
      ? {
          bg: '#313338',
          headerBg: '#2b2d31',
          headerBorder: '#1e1f22',
          text: '#dbdee1',
          muted: '#949ba4',
          inBubble: '#2b2d31',
          inBorder: '#1e1f22',
          outBubble: '#2b2d31',
          outBorder: '#5865f2',
          outText: '#dbdee1',
          accent: '#5865f2',
          pillBg: '#2b2d31',
        }
      : {
          bg: '#ffffff',
          headerBg: '#f2f3f5',
          headerBorder: '#e3e5e8',
          text: '#060607',
          muted: '#5c5e66',
          inBubble: '#f2f3f5',
          inBorder: '#e3e5e8',
          outBubble: '#eef0ff',
          outBorder: '#5865f2',
          outText: '#060607',
          accent: '#5865f2',
          pillBg: '#f2f3f5',
        };
  }
  if (mode === 'threads') {
    return dark
      ? {
          bg: '#101010',
          headerBg: '#101010',
          headerBorder: '#262626',
          text: '#f3f5f7',
          muted: '#777777',
          inBubble: '#181818',
          inBorder: '#262626',
          outBubble: '#181818',
          outBorder: '#262626',
          outText: '#f3f5f7',
          accent: '#38bdf8',
          pillBg: '#1e1e1e',
        }
      : {
          bg: '#ffffff',
          headerBg: '#ffffff',
          headerBorder: '#e5e5e5',
          text: '#0f172a',
          muted: '#737373',
          inBubble: '#fafafa',
          inBorder: '#e5e5e5',
          outBubble: '#fafafa',
          outBorder: '#e5e5e5',
          outText: '#0f172a',
          accent: '#0068ff',
          pillBg: '#f4f4f5',
        };
  }
  // Zalo default
  return dark
    ? {
        bg: '#0f172a',
        headerBg: '#0f172a',
        headerBorder: '#1e293b',
        text: '#f1f5f9',
        muted: '#94a3b8',
        inBubble: '#1e293b',
        inBorder: '#334155',
        outBubble: '#1e3a5f',
        outBorder: '#1d4ed8',
        outText: '#f1f5f9',
        accent: '#38bdf8',
        pillBg: '#1e293b',
      }
    : {
        bg: '#eef0f5',
        headerBg: '#ffffff',
        headerBorder: '#e5e7eb',
        text: '#081c36',
        muted: '#7589a3',
        inBubble: '#ffffff',
        inBorder: '#e2e8f0',
        outBubble: '#e5efff',
        outBorder: '#c7ddff',
        outText: '#081c36',
        accent: '#0068ff',
        pillBg: '#ffffff',
      };
}

function pickSupportedVideoMimeType(): { mimeType: string; ext: string } {
  const candidates: Array<{ mimeType: string; ext: string }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported(c.mimeType)
    ) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

interface ChatSceneParams {
  conversation: Conversation;
  platformMode: PlatformMode;
  settings: ZaloSettings;
  aspectRatio: VideoAspectRatio;
  images: Map<string, HTMLImageElement>;
  steps: TimelineStep[];
  totalDurationSec: number;
}

/**
 * Dựng khung chat cho video: đo tin nhắn và trả về hàm vẽ khung tại một thời điểm.
 * Dùng chung cho cả đường xuất bằng FFmpeg và đường ghi trực tiếp dự phòng.
 */
function createChatScene(params: ChatSceneParams) {
  const {
    conversation,
    platformMode,
    settings,
    aspectRatio,
    images,
    steps,
    totalDurationSec,
  } = params;
  const dims =
    aspectRatio === '9:16'
      ? { width: 720, height: 1280 }
      : aspectRatio === '4:5'
      ? { width: 720, height: 900 }
      : { width: 1280, height: 720 };

  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas để dựng video.');
  }

  const scale = dims.width >= 1000 ? 1.05 : 1.0;
  const padX = Math.round(24 * scale);
  const headerH = Math.round(88 * scale);
  const footerH = Math.round(52 * scale);
  const viewTop = headerH;
  const viewBottom = dims.height - footerH;
  const viewHeight = viewBottom - viewTop;

  const palette = getPlatformPalette(platformMode, Boolean(settings.darkMode));
  const showTimestamps = settings.showTimestamps !== false;
  const showSenderNames = settings.showSenderNames !== false;
  const showReadReceipt = settings.showReadReceipt !== false;
  const isFeedStyle = platformMode === 'discord' || platformMode === 'threads';

  const fontFamily = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const textFontSize = Math.round(21 * scale);
  const lineH = Math.round(30 * scale);
  const smallFontSize = Math.round(15 * scale);
  const avatarSize = isFeedStyle
    ? Math.round(44 * scale)
    : Math.round(40 * scale);

  // Pre-measure every chronological message card
  const maxBubbleW = isFeedStyle
    ? dims.width - padX * 2 - avatarSize - 18
    : Math.min(Math.round(dims.width * 0.72), 680);

  const measuredCards: MeasuredCard[] = steps.map((step, idx) => {
    const msg = step.msg;
    const prev = steps[idx - 1]?.msg;
    const next = steps[idx + 1]?.msg;
    const isFirstInGroup =
      !prev ||
      prev.kind === 'system' ||
      prev.isMe !== msg.isMe ||
      prev.senderName !== msg.senderName;
    const isLastInGroup =
      !next ||
      next.kind === 'system' ||
      next.isMe !== msg.isMe ||
      next.senderName !== msg.senderName;

    if (msg.kind === 'system') {
      ctx.font = `500 ${smallFontSize}px ${fontFamily}`;
      const sysLines = wrapTextLines(ctx, msg.text || '', dims.width - 120);
      return {
        msg,
        height: Math.max(46, sysLines.length * 22 + 24),
        bubbleWidth: dims.width - 100,
        lines: sysLines,
        replyLines: [],
        captionLines: [],
        imageDrawW: 0,
        imageDrawH: 0,
        isFirstInGroup: true,
        isLastInGroup: true,
      };
    }

    const displayText = msg.recalled
      ? 'Tin nhắn đã được thu hồi'
      : msg.kind === 'sticker'
      ? (() => {
          const st = ZALO_STICKERS.find((s) => s.id === msg.stickerId);
          return st ? `${st.emoji} ${st.caption}` : 'Nhãn dán';
        })()
      : msg.kind === 'file' && msg.file
      ? `📄 ${msg.file.name} (${msg.file.size})`
      : msg.kind === 'poll' && msg.poll
      ? `📊 Bình chọn: ${msg.poll.question}`
      : msg.kind === 'contact' && msg.contactCard
      ? `👤 Danh thiếp: ${msg.contactCard.name} · ${msg.contactCard.phone}`
      : msg.text || '';

    const innerMaxW = maxBubbleW - 32;
    ctx.font = `400 ${textFontSize}px ${fontFamily}`;
    const lines = wrapTextLines(ctx, displayText, innerMaxW);

    let replyLines: string[] = [];
    if (msg.replyTo && !msg.recalled) {
      ctx.font = `400 ${smallFontSize}px ${fontFamily}`;
      replyLines = wrapTextLines(
        ctx,
        `${msg.replyTo.senderName}: ${msg.replyTo.snippet}`,
        innerMaxW - 18
      ).slice(0, 2);
    }

    let imageDrawW = 0;
    let imageDrawH = 0;
    let captionLines: string[] = [];
    if (msg.kind === 'image' && msg.imageUrl && !msg.recalled) {
      const img = images.get(msg.imageUrl);
      const maxImgW = Math.min(innerMaxW, 340);
      const maxImgH = 260;
      if (img && img.width > 0 && img.height > 0) {
        const r = Math.min(maxImgW / img.width, maxImgH / img.height, 1);
        imageDrawW = Math.round(img.width * r);
        imageDrawH = Math.round(img.height * r);
      } else {
        imageDrawW = 240;
        imageDrawH = 160;
      }
      const cleanCap = sanitizeImageCaption(msg.imageCaption);
      if (cleanCap) {
        ctx.font = `400 ${smallFontSize}px ${fontFamily}`;
        captionLines = wrapTextLines(ctx, cleanCap, innerMaxW);
      }
    }

    // Compute natural bubble width
    ctx.font = `400 ${textFontSize}px ${fontFamily}`;
    let maxLinePx = 90;
    for (const l of lines) {
      maxLinePx = Math.max(maxLinePx, ctx.measureText(l).width);
    }
    if (showSenderNames && isFirstInGroup && !isFeedStyle) {
      ctx.font = `600 ${smallFontSize}px ${fontFamily}`;
      maxLinePx = Math.max(
        maxLinePx,
        ctx.measureText(msg.senderName).width + (msg.verified ? 26 : 0)
      );
    }
    if (imageDrawW > 0) maxLinePx = Math.max(maxLinePx, imageDrawW);
    if (replyLines.length > 0) maxLinePx = Math.max(maxLinePx, 220);

    const bubbleWidth = isFeedStyle
      ? maxBubbleW
      : Math.min(maxBubbleW, Math.max(120, Math.ceil(maxLinePx + 36)));

    let h = 24; // top + bottom bubble padding
    if (
      showSenderNames &&
      (isFeedStyle || (!msg.isMe && isFirstInGroup && conversation.type !== 'direct'))
    ) {
      h += 24;
    }
    if (replyLines.length > 0) h += replyLines.length * 20 + 18;
    if (lines.length > 0) h += lines.length * lineH;
    if (imageDrawH > 0) h += imageDrawH + (lines.length > 0 ? 10 : 0);
    if (captionLines.length > 0) h += captionLines.length * 20 + 6;
    if (showTimestamps && !isFeedStyle) h += 20;
    if (msg.reactions.length > 0) h += 26;
    if (platformMode === 'threads') h += 28;
    if (!isFeedStyle && showReadReceipt && msg.isMe && isLastInGroup) h += 22;

    return {
      msg,
      height: h + (isFirstInGroup ? 16 : 6),
      bubbleWidth,
      lines,
      replyLines,
      captionLines,
      imageDrawW,
      imageDrawH,
      isFirstInGroup,
      isLastInGroup,
    };
  });

  let lastFrameKey: string | null = null;
  const renderFrameAtTime = (
    elapsedSec: number,
    scrollState: { y: number },
    force = true
  ): { key: string; drawn: boolean } => {
    // Determine how many messages are revealed and which one is speaking
    let visibleCount = 0;
    let speakingMsgId: string | null = null;
    for (let i = 0; i < steps.length; i++) {
      if (elapsedSec >= steps[i].startSec) {
        visibleCount = i + 1;
        if (
          steps[i].audioBuffer &&
          elapsedSec >= steps[i].startSec &&
          elapsedSec <= steps[i].speakEndSec
        ) {
          speakingMsgId = steps[i].msg.id;
        }
      }
    }

    // 2. Compute scroll position so visible messages sit naturally in viewport
    let contentHeight = 20;
    for (let i = 0; i < visibleCount; i++) {
      contentHeight += measuredCards[i].height;
    }
    const targetScroll = Math.max(0, contentHeight - viewHeight + 28);
    scrollState.y += (targetScroll - scrollState.y) * 0.22;

    // Khóa khung: nếu cảnh không đổi (không chuyển động, không đổi tin đang đọc) thì không vẽ lại
    const settled = Math.abs(targetScroll - scrollState.y) < 0.5;
    const animating =
      visibleCount > 0 && elapsedSec - steps[visibleCount - 1].startSec < 0.2;
    const frameKey =
      animating || !settled
        ? `t${elapsedSec.toFixed(5)}`
        : `${visibleCount}|${speakingMsgId ?? ''}|${Math.round(scrollState.y)}`;
    if (!force && frameKey === lastFrameKey) {
      return { key: frameKey, drawn: false };
    }
    lastFrameKey = frameKey;

    // 1. Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, dims.width, dims.height);

    if (platformMode === 'zalo' && conversation.chatBackgroundImage) {
      const bgImg = images.get(conversation.chatBackgroundImage);
      if (bgImg) {
        const s = Math.max(dims.width / bgImg.width, dims.height / bgImg.height);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.drawImage(
          bgImg,
          (dims.width - bgImg.width * s) / 2,
          (dims.height - bgImg.height * s) / 2,
          bgImg.width * s,
          bgImg.height * s
        );
        ctx.restore();
      }
    }


    // 3. Draw Messages Region (clipped between header and footer)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, viewTop, dims.width, viewHeight);
    ctx.clip();

    let cursorY = viewTop + 16 - scrollState.y;
    for (let i = 0; i < visibleCount; i++) {
      const card = measuredCards[i];
      const step = steps[i];
      const msg = card.msg;
      const ageSec = Math.max(0, elapsedSec - step.startSec);
      const popProgress = Math.min(1, ageSec / 0.2);
      const topGap = card.isFirstInGroup ? 14 : 5;
      const y = cursorY + topGap + (1 - popProgress) * 14;
      cursorY += card.height;

      if (y + card.height < viewTop - 60 || y > viewBottom + 60) {
        continue;
      }

      ctx.save();
      ctx.globalAlpha = popProgress;

      // System message
      if (msg.kind === 'system') {
        ctx.font = `500 ${smallFontSize}px ${fontFamily}`;
        const textStr = msg.text || '';
        const w = Math.min(dims.width - 80, ctx.measureText(textStr).width + 32);
        const pillX = (dims.width - w) / 2;
        ctx.fillStyle = settings.darkMode
          ? 'rgba(30, 41, 59, 0.85)'
          : 'rgba(255, 255, 255, 0.85)';
        drawRoundedRect(ctx, pillX, y + 4, w, 32, 16);
        ctx.fill();
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(textStr, dims.width / 2, y + 20);
        ctx.restore();
        continue;
      }

      const isSpeaking = msg.id === speakingMsgId;

      if (isFeedStyle) {
        // Discord / Threads layout: avatar on left, content on right
        const avX = padX;
        const contentX = avX + avatarSize + 14;
        drawAvatarCircle(
          ctx,
          avX,
          y + 2,
          avatarSize,
          msg.senderAvatar,
          msg.customAvatarUrl,
          msg.senderName,
          images
        );

        if (platformMode === 'threads' && !card.isLastInGroup) {
          ctx.strokeStyle = palette.headerBorder;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(avX + avatarSize / 2, y + avatarSize + 8);
          ctx.lineTo(avX + avatarSize / 2, y + card.height - 6);
          ctx.stroke();
        }

        if (isSpeaking) {
          ctx.fillStyle = settings.darkMode
            ? 'rgba(56, 189, 248, 0.12)'
            : 'rgba(0, 104, 255, 0.08)';
          drawRoundedRect(
            ctx,
            contentX - 10,
            y - 4,
            card.bubbleWidth + 16,
            card.height - topGap,
            12
          );
          ctx.fill();
        }

        let innerY = y + 6;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `700 ${smallFontSize + 2}px ${fontFamily}`;
        ctx.fillStyle = palette.text;
        ctx.fillText(msg.senderName, contentX, innerY);
        const nameW = ctx.measureText(msg.senderName).width;
        if (showTimestamps) {
          ctx.font = `400 ${smallFontSize - 1}px ${fontFamily}`;
          ctx.fillStyle = palette.muted;
          ctx.fillText(msg.timestamp, contentX + nameW + 10, innerY + 2);
        }
        if (isSpeaking) {
          ctx.fillStyle = palette.accent;
          ctx.font = `700 ${smallFontSize - 2}px ${fontFamily}`;
          ctx.fillText(
            '🔊 Đang đọc',
            contentX + card.bubbleWidth - 95,
            innerY + 2
          );
        }
        innerY += 26;

        ctx.font = `400 ${textFontSize}px ${fontFamily}`;
        ctx.fillStyle = palette.text;
        for (const line of card.lines) {
          ctx.fillText(line, contentX, innerY);
          innerY += lineH;
        }

        if (card.imageDrawW > 0 && msg.imageUrl) {
          const img = images.get(msg.imageUrl);
          if (img) {
            ctx.save();
            drawRoundedRect(
              ctx,
              contentX,
              innerY + 4,
              card.imageDrawW,
              card.imageDrawH,
              12
            );
            ctx.clip();
            ctx.drawImage(
              img,
              contentX,
              innerY + 4,
              card.imageDrawW,
              card.imageDrawH
            );
            ctx.restore();
          }
          innerY += card.imageDrawH + 10;
        }

        if (msg.reactions.length > 0) {
          let rx = contentX;
          ctx.font = `500 ${smallFontSize - 1}px ${fontFamily}`;
          for (const r of msg.reactions) {
            const label = `${REACTION_META[r.key].emoji} ${r.count}`;
            const pw = ctx.measureText(label).width + 16;
            ctx.fillStyle = palette.pillBg;
            ctx.strokeStyle = palette.headerBorder;
            ctx.lineWidth = 1;
            drawRoundedRect(ctx, rx, innerY + 4, pw, 24, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = palette.text;
            ctx.fillText(label, rx + 8, innerY + 8);
            rx += pw + 6;
          }
          innerY += 30;
        }

        if (platformMode === 'threads') {
          const loveCount =
            msg.reactions.find((r) => r.key === 'love')?.count ?? 0;
          const cCount = msg.commentCount ?? 0;
          const rCount = msg.repostCount ?? 0;
          const sCount = msg.shareCount ?? 0;
          ctx.font = `500 ${smallFontSize - 1}px ${fontFamily}`;
          ctx.fillStyle = palette.muted;
          ctx.fillText(
            `♡ ${loveCount}   💬 ${cCount}   🔁 ${rCount}   ✈ ${sCount}`,
            contentX,
            innerY + 4
          );
        }

        ctx.restore();
        continue;
      }

      // Bubble layout (Zalo / Messenger)
      const showIncomingAv = !msg.isMe && conversation.type !== 'cloud';
      const bubbleX = msg.isMe
        ? dims.width - padX - card.bubbleWidth
        : padX + (showIncomingAv ? avatarSize + 10 : 0);

      if (showIncomingAv && card.isFirstInGroup) {
        drawAvatarCircle(
          ctx,
          padX,
          y,
          avatarSize,
          msg.senderAvatar,
          msg.customAvatarUrl,
          msg.senderName,
          images
        );
      }

      const bubbleH =
        card.height -
        (card.isFirstInGroup ? 16 : 6) -
        (msg.reactions.length > 0 ? 14 : 0) -
        (showReadReceipt && msg.isMe && card.isLastInGroup ? 20 : 0);

      ctx.fillStyle = msg.isMe ? palette.outBubble : palette.inBubble;
      ctx.strokeStyle = isSpeaking
        ? palette.accent
        : msg.isMe
        ? palette.outBorder
        : palette.inBorder;
      ctx.lineWidth = isSpeaking ? 3 : 1.2;
      drawRoundedRect(
        ctx,
        bubbleX,
        y,
        card.bubbleWidth,
        bubbleH,
        platformMode === 'messenger' ? 20 : 12
      );
      ctx.fill();
      ctx.stroke();

      let innerY = y + 12;
      const innerX = bubbleX + 16;

      if (
        showSenderNames &&
        !msg.isMe &&
        card.isFirstInGroup &&
        conversation.type !== 'direct'
      ) {
        ctx.font = `600 ${smallFontSize}px ${fontFamily}`;
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(msg.senderName, innerX, innerY);
        innerY += 24;
      }

      if (card.replyLines.length > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        drawRoundedRect(
          ctx,
          innerX,
          innerY,
          card.bubbleWidth - 32,
          card.replyLines.length * 20 + 10,
          6
        );
        ctx.fill();
        ctx.font = `400 ${smallFontSize - 1}px ${fontFamily}`;
        ctx.fillStyle = msg.isMe && platformMode === 'messenger' ? '#e0f2fe' : palette.muted;
        for (const rl of card.replyLines) {
          ctx.fillText(rl, innerX + 8, innerY + 5);
          innerY += 20;
        }
        innerY += 12;
      }

      const bubbleTextColor = msg.isMe ? palette.outText : palette.text;
      ctx.font = `400 ${textFontSize}px ${fontFamily}`;
      ctx.fillStyle = bubbleTextColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (const line of card.lines) {
        ctx.fillText(line, innerX, innerY);
        innerY += lineH;
      }

      if (card.imageDrawW > 0 && msg.imageUrl) {
        const img = images.get(msg.imageUrl);
        if (img) {
          ctx.save();
          drawRoundedRect(
            ctx,
            innerX,
            innerY + 4,
            card.imageDrawW,
            card.imageDrawH,
            10
          );
          ctx.clip();
          ctx.drawImage(
            img,
            innerX,
            innerY + 4,
            card.imageDrawW,
            card.imageDrawH
          );
          ctx.restore();
        }
        innerY += card.imageDrawH + 8;
      }

      if (card.captionLines.length > 0) {
        ctx.font = `400 ${smallFontSize}px ${fontFamily}`;
        ctx.fillStyle = bubbleTextColor;
        for (const cl of card.captionLines) {
          ctx.fillText(cl, innerX, innerY);
          innerY += 20;
        }
      }

      if (showTimestamps) {
        ctx.font = `400 ${smallFontSize - 2}px ${fontFamily}`;
        ctx.fillStyle =
          msg.isMe && platformMode === 'messenger'
            ? 'rgba(255,255,255,0.8)'
            : palette.muted;
        ctx.fillText(msg.timestamp, innerX, y + bubbleH - 22);
      }

      if (isSpeaking) {
        const badgeW = 92;
        const badgeX = msg.isMe
          ? bubbleX - badgeW - 8
          : bubbleX + card.bubbleWidth + 8;
        ctx.fillStyle = palette.accent;
        drawRoundedRect(ctx, badgeX, y + 6, badgeW, 24, 12);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${smallFontSize - 2}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔊 Đang đọc', badgeX + badgeW / 2, y + 18);
      }

      // Reaction summary pill overlapping bottom edge
      if (msg.reactions.length > 0) {
        const totalReact = msg.reactions.reduce((s, r) => s + r.count, 0);
        const emojis = msg.reactions
          .slice(0, 3)
          .map((r) => REACTION_META[r.key].emoji)
          .join('');
        const label = `${emojis} ${totalReact}`;
        ctx.font = `600 ${smallFontSize - 2}px ${fontFamily}`;
        const pw = ctx.measureText(label).width + 16;
        const px = bubbleX + card.bubbleWidth - pw - 6;
        const py = y + bubbleH - 12;
        ctx.fillStyle = palette.pillBg;
        ctx.strokeStyle = palette.inBorder;
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, px, py, pw, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = palette.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px + pw / 2, py + 11);
      }

      if (showReadReceipt && msg.isMe && card.isLastInGroup) {
        const receiptLabel = msg.status === 'seen' ? '✓✓ Đã xem' : '✓ Đã gửi';
        ctx.font = `500 ${smallFontSize - 2}px ${fontFamily}`;
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(
          receiptLabel,
          bubbleX + card.bubbleWidth,
          y + bubbleH + (msg.reactions.length > 0 ? 12 : 4)
        );
      }

      ctx.restore();
    }
    ctx.restore();

    // 4. Top Header Bar
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(0, 0, dims.width, headerH);
    ctx.fillStyle = palette.headerBorder;
    ctx.fillRect(0, headerH - 1, dims.width, 1);

    drawAvatarCircle(
      ctx,
      padX,
      Math.round((headerH - 48) / 2),
      48,
      conversation.avatarKey,
      conversation.customAvatarUrl,
      conversation.name,
      images
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette.text;
    ctx.font = `700 ${Math.round(22 * scale)}px ${fontFamily}`;
    ctx.fillText(conversation.name, padX + 62, Math.round(headerH * 0.24));

    const subText =
      conversation.type === 'direct'
        ? 'Đang hoạt động'
        : `${conversation.memberCount ?? conversation.members.length} thành viên · ${
            platformMode === 'zalo'
              ? 'Zalo'
              : platformMode === 'messenger'
              ? 'Messenger'
              : platformMode === 'discord'
              ? 'Discord'
              : 'Threads'
          }`;
    ctx.fillStyle = palette.muted;
    ctx.font = `500 ${smallFontSize}px ${fontFamily}`;
    ctx.fillText(subText, padX + 62, Math.round(headerH * 0.57));

    // 5. Bottom Input Bar Mock (Clean UI)
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(0, viewBottom, dims.width, footerH);
    ctx.fillStyle = palette.headerBorder;
    ctx.fillRect(0, viewBottom, dims.width, 1);

    ctx.fillStyle = settings.darkMode ? '#1e293b' : '#f1f5f9';
    drawRoundedRect(ctx, padX, viewBottom + 10, dims.width - padX * 2, footerH - 20, 16);
    ctx.fill();

    ctx.fillStyle = palette.muted;
    ctx.font = `400 ${smallFontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `Nhập tin nhắn tới ${conversation.name}...`,
      padX + 16,
      viewBottom + footerH / 2
    );
    return { key: frameKey, drawn: true };
  };

  return { canvas, dims, renderFrameAtTime };
}

/** Dựng giọng đọc của cả đoạn chat thành một WAV mono 48 kHz, theo đúng mốc thời gian của timeline. */
async function renderSpeechWav(
  steps: TimelineStep[],
  totalDurationSec: number,
  playbackRate: number
): Promise<Uint8Array> {
  const sampleRate = 48000;
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * sampleRate));
  const offline = new OfflineAudioContext(1, totalFrames, sampleRate);
  for (const step of steps) {
    if (!step.audioBuffer) continue;
    const src = offline.createBufferSource();
    src.buffer = step.audioBuffer;
    src.playbackRate.value = playbackRate;
    src.connect(offline.destination);
    src.start(step.startSec);
  }
  const rendered = await offline.startRendering();
  const wav = encodeWavBlob(rendered.getChannelData(0), sampleRate);
  return new Uint8Array(await wav.arrayBuffer());
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Không mã hóa được khung hình video.')),
      'image/jpeg',
      0.92
    );
  });
}

/**
 * Xuất video: dựng từng khung hình theo lưới VIDEO_FPS, dựng giọng đọc từ cùng timeline,
 * rồi dùng FFmpeg (libx264 + AAC) ghép hai luồng thành MP4. Hai luồng đi chung một mốc thời gian nên không lệch.
 * Nếu không tải được FFmpeg thì dùng đường ghi trực tiếp (MediaRecorder) làm dự phòng.
 */
export async function exportConversationVideo(params: {
  conversation: Conversation;
  platformMode: PlatformMode;
  settings: ZaloSettings;
  aspectRatio: VideoAspectRatio;
  fetchAudioUrl: (text: string, voiceId: string) => Promise<string>;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const {
    conversation,
    platformMode,
    settings,
    aspectRatio,
    fetchAudioUrl,
    onProgress,
    signal,
  } = params;

  if (signal?.aborted) {
    throw new DOMException('Đã hủy xuất video', 'AbortError');
  }

  // Nạp FFmpeg trước, dùng cùng cấu hình core với module phụ đề của Sonnestra
  let ffmpeg: FFmpeg;
  try {
    ffmpeg = await createFreshFFmpeg((pct, message) =>
      onProgress({
        phase: 'synthesizing',
        current: 0,
        total: conversation.messages.length,
        percent: pct,
        message,
      })
    );
  } catch {
    onProgress({
      phase: 'synthesizing',
      current: 0,
      total: conversation.messages.length,
      percent: 0,
      message: 'Không tải được FFmpeg, chuyển sang ghi video trực tiếp...',
    });
    return exportConversationVideoRecorder(params);
  }

  try {
    const probeCtx = new OfflineAudioContext(1, 48000, 48000);
    const [images, timeline] = await Promise.all([
      preloadConversationImages(conversation),
      buildChronologicalAudioTimeline({
        conversation,
        settings,
        fetchAudioUrl,
        audioCtx: probeCtx,
        onProgress,
        signal,
      }),
    ]);
    if (signal?.aborted) {
      throw new DOMException('Đã hủy xuất video', 'AbortError');
    }

    const { steps, totalDurationSec } = timeline;
    const playbackRate = settings.vieneuPlaybackRate ?? 1.0;
    const scene = createChatScene({
      conversation,
      platformMode,
      settings,
      aspectRatio,
      images,
      steps,
      totalDurationSec,
    });

    const speechWav = await renderSpeechWav(steps, totalDurationSec, playbackRate);

    // Dựng khung hình. Khung giống nhau liên tiếp chỉ mã hóa một lần, phần còn lại tăng thời lượng.
    const totalFrames = Math.max(1, Math.ceil(totalDurationSec * VIDEO_FPS));
    const scrollState = { y: 0 };
    const frameEntries: Array<{ name: string; frames: number }> = [];
    for (let n = 0; n < totalFrames; n++) {
      if (signal?.aborted) {
        throw new DOMException('Đã hủy xuất video', 'AbortError');
      }
      const t = n / VIDEO_FPS;
      const { drawn } = scene.renderFrameAtTime(t, scrollState, n === 0);
      if (drawn || frameEntries.length === 0) {
        const jpeg = await canvasToJpeg(scene.canvas);
        const name = `f${String(frameEntries.length).padStart(6, '0')}.jpg`;
        await ffmpeg.writeFile(name, new Uint8Array(await jpeg.arrayBuffer()));
        frameEntries.push({ name, frames: 1 });
      } else {
        frameEntries[frameEntries.length - 1].frames++;
      }
      if (n % 15 === 0 || n === totalFrames - 1) {
        let curStep = 1;
        for (let i = 0; i < steps.length; i++) {
          if (t >= steps[i].startSec) curStep = i + 1;
        }
        onProgress({
          phase: 'rendering',
          current: curStep,
          total: steps.length,
          percent: Math.min(99, Math.round(((n + 1) / totalFrames) * 100)),
          message: `Đang dựng khung hình (${t.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)...`,
        });
      }
    }

    const concatLines: string[] = [];
    for (const e of frameEntries) {
      concatLines.push(`file '${e.name}'`, `duration ${(e.frames / VIDEO_FPS).toFixed(6)}`);
    }
    // concat demuxer bỏ qua duration của file cuối, nên liệt kê lại file cuối không kèm duration
    concatLines.push(`file '${frameEntries[frameEntries.length - 1].name}'`);
    await ffmpeg.writeFile('frames.txt', new TextEncoder().encode(concatLines.join('\n') + '\n'));
    await ffmpeg.writeFile('speech.wav', speechWav);

    const onEncodeProgress = ({ progress }: { progress: number }) =>
      onProgress({
        phase: 'encoding',
        current: steps.length,
        total: steps.length,
        percent: Math.min(99, Math.round(progress * 100)),
        message: 'Đang ghép hình và giọng bằng FFmpeg...',
      });
    onProgress({
      phase: 'encoding',
      current: steps.length,
      total: steps.length,
      percent: 0,
      message: 'Đang ghép hình và giọng bằng FFmpeg...',
    });

    ffmpeg.on('progress', onEncodeProgress);
    let exitCode: number;
    try {
      exitCode = await ffmpeg.exec([
        '-f', 'concat', '-safe', '0', '-i', 'frames.txt',
        '-i', 'speech.wav',
        '-map', '0:v:0', '-map', '1:a:0',
        '-r', String(VIDEO_FPS),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
        '-shortest',
        '-movflags', '+faststart',
        'output.mp4',
      ]);
    } finally {
      ffmpeg.off('progress', onEncodeProgress);
    }
    if (exitCode !== 0) {
      throw new Error(`FFmpeg ghép video thất bại (mã ${exitCode}).`);
    }

    const out = (await ffmpeg.readFile('output.mp4')) as Uint8Array;
    const bytes = new Uint8Array(out.byteLength);
    bytes.set(out);
    const url = URL.createObjectURL(new Blob([bytes.buffer], { type: 'video/mp4' }));
    const filename = `${sanitizeFilename(conversation.name)}-vieneu-video.mp4`;

    onProgress({
      phase: 'encoding',
      current: steps.length,
      total: steps.length,
      percent: 100,
      message: 'Đã xuất xong video đầy đủ!',
    });

    return {
      kind: 'video',
      url,
      filename,
      mimeType: 'video/mp4',
      durationSec: totalDurationSec,
    };
  } finally {
    // Hủy worker để trả lại bộ nhớ WASM (đã chứa toàn bộ khung hình)
    try {
      ffmpeg.terminate();
    } catch {
      // đã dừng rồi
    }
  }
}

async function exportConversationVideoRecorder(params: {
  conversation: Conversation;
  platformMode: PlatformMode;
  settings: ZaloSettings;
  aspectRatio: VideoAspectRatio;
  fetchAudioUrl: (text: string, voiceId: string) => Promise<string>;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const {
    conversation,
    platformMode,
    settings,
    aspectRatio,
    fetchAudioUrl,
    onProgress,
    signal,
  } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt hiện tại chưa hỗ trợ MediaRecorder để xuất video.');
  }

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtxCtor();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  try {
    const [images, timeline] = await Promise.all([
      preloadConversationImages(conversation),
      buildChronologicalAudioTimeline({
        conversation,
        settings,
        fetchAudioUrl,
        audioCtx,
        onProgress,
        signal,
      }),
    ]);

    if (signal?.aborted) {
      throw new DOMException('Đã hủy xuất video', 'AbortError');
    }

    const { steps, totalDurationSec } = timeline;
    const scene = createChatScene({
      conversation,
      platformMode,
      settings,
      aspectRatio,
      images,
      steps,
      totalDurationSec,
    });
    const { canvas, renderFrameAtTime } = scene;

    // 6. Set up AudioContext + MediaStreamDestination + MediaRecorder
    const audioDest = audioCtx.createMediaStreamDestination();
    const playbackRate = settings.vieneuPlaybackRate ?? 1.0;

    // Silent keep-alive node so browser audio clock runs steadily during recording
    const silenceGain = audioCtx.createGain();
    silenceGain.gain.value = 0;
    const osc = audioCtx.createOscillator();
    osc.connect(silenceGain);
    silenceGain.connect(audioCtx.destination);
    silenceGain.connect(audioDest);
    osc.start();

    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioDest.stream.getAudioTracks(),
    ]);

    const { mimeType, ext } = pickSupportedVideoMimeType();
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 3_200_000,
      audioBitsPerSecond: 128_000,
    });

    const recordedChunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        recordedChunks.push(e.data);
      }
    };

    const scrollState = { y: 0 };
    renderFrameAtTime(0, scrollState);

    const audioStartCtxTime = audioCtx.currentTime + 0.08;
    const activeSources: AudioBufferSourceNode[] = [];
    for (const step of steps) {
      if (!step.audioBuffer) continue;
      const src = audioCtx.createBufferSource();
      src.buffer = step.audioBuffer;
      src.playbackRate.value = playbackRate;
      src.connect(audioDest);
      src.start(audioStartCtxTime + step.startSec);
      activeSources.push(src);
    }

    const videoBlob = await new Promise<Blob>((resolve, reject) => {
      let rafId = 0;
      let finished = false;

      const cleanup = () => {
        if (rafId) cancelAnimationFrame(rafId);
        for (const s of activeSources) {
          try {
            s.stop();
          } catch {
            // ignore
          }
        }
        try {
          osc.stop();
        } catch {
          // ignore
        }
        canvasStream.getTracks().forEach((t) => t.stop());
        audioDest.stream.getTracks().forEach((t) => t.stop());
      };

      const onAbort = () => {
        if (finished) return;
        finished = true;
        cleanup();
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        reject(new DOMException('Đã hủy xuất video', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      recorder.onstop = () => {
        signal?.removeEventListener('abort', onAbort);
        if (finished) return;
        finished = true;
        cleanup();
        resolve(new Blob(recordedChunks, { type: mimeType }));
      };

      recorder.onerror = () => {
        signal?.removeEventListener('abort', onAbort);
        if (finished) return;
        finished = true;
        cleanup();
        reject(new Error('Lỗi MediaRecorder khi quay video.'));
      };

      recorder.start(250);

      const tick = () => {
        if (finished || signal?.aborted) return;
        const elapsed = Math.max(0, audioCtx.currentTime - audioStartCtxTime);
        renderFrameAtTime(elapsed, scrollState);

        const pct = Math.min(99, Math.round((elapsed / totalDurationSec) * 100));
        let curStep = 1;
        for (let i = 0; i < steps.length; i++) {
          if (elapsed >= steps[i].startSec) curStep = i + 1;
        }
        onProgress({
          phase: 'rendering',
          current: curStep,
          total: steps.length,
          percent: pct,
          message: `Đang ghi video & đồng bộ âm thanh (${elapsed.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)...`,
        });

        if (elapsed >= totalDurationSec) {
          renderFrameAtTime(totalDurationSec, scrollState);
          setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 120);
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    });

    const url = URL.createObjectURL(videoBlob);
    const filename = `${sanitizeFilename(conversation.name)}-vieneu-video.${ext}`;

    onProgress({
      phase: 'encoding',
      current: steps.length,
      total: steps.length,
      percent: 100,
      message: 'Đã xuất xong video đầy đủ!',
    });

    return {
      kind: 'video',
      url,
      filename,
      mimeType,
      durationSec: totalDurationSec,
    };
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
