'use client';

import {
  Disc,
  Download,
  FileAudio,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Shuffle,
  Square,
  Trash2,
  UserCheck,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ExportProgress,
  ExportResult,
  VideoAspectRatio,
} from '@/lib/simulate/chat-export';
import { triggerBrowserDownload } from '@/lib/simulate/chat-export';
import {
  RECORD_DELAY_MAX_SEC,
  RECORD_DELAY_MIN_SEC,
  normalizeRecordDelay,
} from '@/lib/simulate/zalo-types';
import type { VieNeuEngineProgress } from '@/lib/simulate/vieneu-browser-engine';
import {
  DEFAULT_VIENEU_VOICE_ID,
  getDefaultVoiceIdForName,
  getSenderVoiceKey,
  VIENEU_VOICES,
} from '@/lib/simulate/vieneu-voices';
import type {
  AvatarKey,
  Conversation,
  VoiceMode,
  ZaloSettings,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

export interface SpeakerVoiceEntry {
  key: string;
  name: string;
  avatarKey: AvatarKey;
  customAvatarUrl?: string;
  isMe: boolean;
  resolvedVoiceId: string;
}

interface RecordAndVoiceTabProps {
  conversation: Conversation;
  profile: ZaloUserProfile;
  settings: ZaloSettings;
  playbackMode: 'idle' | 'recording' | 'speaking';
  playbackPaused: boolean;
  playbackProgress: { current: number; total: number } | null;
  testingVoiceId: string | null;
  vieneuStatus: VieNeuEngineProgress;
  onUpdateSettings: (patch: Partial<ZaloSettings>) => void;
  onStartRecord: () => void;
  onStartVieNeuFromBeginning: () => void;
  onTogglePausePlayback: () => void;
  onStopPlayback: () => void;
  onTestVoice: (voiceId: string, sampleName?: string) => void;
  onPreloadVieNeu: () => void;
  onClearVieNeuCache: () => void;
  exportState: ExportProgress | null;
  exportResult: ExportResult | null;
  videoAspectRatio: VideoAspectRatio;
  onChangeVideoAspectRatio: (ratio: VideoAspectRatio) => void;
  onExportCombinedAudio: () => void;
  onExportFullVideo: () => void;
  onCancelExport: () => void;
  onClearExportResult: () => void;
}

export function buildConversationSpeakers(
  conversation: Conversation,
  profile: ZaloUserProfile,
  senderVoices: Record<string, string> = {}
): SpeakerVoiceEntry[] {
  const seen = new Map<string, SpeakerVoiceEntry>();

  // Always include "Tôi / Bạn"
  seen.set('me', {
    key: 'me',
    name: `${profile.name} (Bạn)`,
    avatarKey: profile.avatarKey,
    customAvatarUrl: profile.customAvatarUrl,
    isMe: true,
    resolvedVoiceId:
      senderVoices['me'] || getDefaultVoiceIdForName(profile.name, true, 0),
  });

  let idx = 1;
  for (const m of conversation.members) {
    if (m.id === 'me') continue;
    const key = getSenderVoiceKey({ isMe: false, senderName: m.name });
    if (!seen.has(key)) {
      seen.set(key, {
        key,
        name: m.name,
        avatarKey: m.avatarKey,
        customAvatarUrl: m.customAvatarUrl,
        isMe: false,
        resolvedVoiceId:
          senderVoices[key] || getDefaultVoiceIdForName(m.name, false, idx++),
      });
    }
  }

  for (const msg of conversation.messages) {
    if (msg.kind === 'system' || msg.isMe) continue;
    const key = getSenderVoiceKey(msg);
    if (!seen.has(key)) {
      seen.set(key, {
        key,
        name: msg.senderName,
        avatarKey: msg.senderAvatar,
        customAvatarUrl: msg.customAvatarUrl,
        isMe: false,
        resolvedVoiceId:
          senderVoices[key] ||
          getDefaultVoiceIdForName(msg.senderName, false, idx++),
      });
    }
  }

  return Array.from(seen.values());
}

export function RecordAndVoiceTab({
  conversation,
  profile,
  settings,
  playbackMode,
  playbackPaused,
  playbackProgress,
  testingVoiceId,
  vieneuStatus,
  onUpdateSettings,
  onStartRecord,
  onStartVieNeuFromBeginning,
  onTogglePausePlayback,
  onStopPlayback,
  onTestVoice,
  onPreloadVieNeu,
  onClearVieNeuCache,
  exportState,
  exportResult,
  videoAspectRatio,
  onChangeVideoAspectRatio,
  onExportCombinedAudio,
  onExportFullVideo,
  onCancelExport,
  onClearExportResult,
}: RecordAndVoiceTabProps) {
  const delaySec = normalizeRecordDelay(settings.recordDelaySec);
  const voiceMode: VoiceMode = settings.vieneuVoiceMode ?? 'per_person';
  const singleVoiceId =
    settings.vieneuSingleVoiceId ?? DEFAULT_VIENEU_VOICE_ID;
  const senderVoices = settings.vieneuSenderVoices ?? {};
  const playbackRate = settings.vieneuPlaybackRate ?? 1.0;

  const speakers = buildConversationSpeakers(
    conversation,
    profile,
    senderVoices
  );

  const setDelay = (next: number) => {
    onUpdateSettings({ recordDelaySec: normalizeRecordDelay(next) });
  };

  const setSpeakerVoice = (key: string, voiceId: string) => {
    onUpdateSettings({
      vieneuSenderVoices: {
        ...senderVoices,
        [key]: voiceId,
      },
    });
  };

  const handleAutoAssignDistinctVoices = () => {
    const nextMap: Record<string, string> = { ...senderVoices };
    speakers.forEach((sp, idx) => {
      nextMap[sp.key] = VIENEU_VOICES[idx % VIENEU_VOICES.length].id;
    });
    onUpdateSettings({ vieneuSenderVoices: nextMap });
  };

  const isRunning = playbackMode !== 'idle';

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-5">
      {/* 1. Playback Launch & Status */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
            <Disc className="w-4 h-4 text-[#dc2626]" />
            <span>Record & Đọc đoạn chat</span>
          </h3>
          {playbackProgress && isRunning && (
            <span className="text-[11.5px] font-semibold text-[#0068ff] dark:text-[#38bdf8] tabular-nums">
              {playbackProgress.current}/{playbackProgress.total} tin
            </span>
          )}
        </div>

        {isRunning ? (
          <div className="p-3 rounded-lg border border-[#0068ff]/40 bg-[#e5efff]/50 dark:bg-sky-950/50 space-y-2.5">
            <div className="flex items-center justify-between text-[12.5px] font-medium">
              <span className="text-[#081c36] dark:text-slate-100">
                {playbackMode === 'recording'
                  ? 'Đang Record theo thứ tự thời gian...'
                  : 'Đang đọc bằng giọng VieNeu từ đầu...'}
              </span>
              {playbackProgress && (
                <span className="tabular-nums font-bold text-[#0068ff] dark:text-[#38bdf8]">
                  {playbackProgress.current}/{playbackProgress.total}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onTogglePausePlayback}
                className="py-2 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px] font-semibold flex items-center justify-center gap-1.5 hover:bg-[#f8fafc]"
              >
                {playbackPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#0068ff]" />
                    <span>Tiếp tục</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#f59e0b]" />
                    <span>Tạm dừng</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onStopPlayback}
                className="py-2 px-3 rounded-lg bg-[#dc2626] hover:bg-red-700 text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Dừng</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onStartRecord}
              disabled={conversation.messages.length === 0 || exportState !== null}
              className="py-2.5 px-3 rounded-lg bg-[#dc2626] hover:bg-red-700 disabled:opacity-45 text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Disc className="w-4 h-4" />
              <span>Record ({delaySec}s)</span>
            </button>
            <button
              type="button"
              onClick={onStartVieNeuFromBeginning}
              disabled={conversation.messages.length === 0 || exportState !== null}
              className="py-2.5 px-3 rounded-lg bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-45 text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              <span>Giọng VieNeu</span>
            </button>
          </div>
        )}

        {/* Client-side VieNeu-TTS GitHub ONNX Runtime Status */}
        <div className="p-2.5 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
              VieNeu-TTS v3 Turbo · Client-side
            </span>
            {vieneuStatus.status === 'idle' || vieneuStatus.status === 'error' ? (
              <button
                type="button"
                onClick={onPreloadVieNeu}
                className="px-2 py-0.5 rounded bg-[#0068ff]/10 text-[#0068ff] dark:text-[#38bdf8] text-[11px] font-semibold flex items-center gap-1 hover:bg-[#0068ff]/20 shrink-0"
              >
                <Download className="w-3 h-3" />
                <span>Tải sẵn</span>
              </button>
            ) : vieneuStatus.status === 'ready' ? (
              <button
                type="button"
                onClick={onClearVieNeuCache}
                title="Xóa cache mô hình VieNeu trên trình duyệt"
                className="px-2 py-0.5 rounded text-[#7589a3] hover:text-[#dc2626] text-[11px] font-medium flex items-center gap-1 shrink-0"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa cache</span>
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-[#0068ff] dark:text-[#38bdf8] tabular-nums shrink-0">
                {vieneuStatus.percent}%
              </span>
            )}
          </div>

          <p className="text-[11px] text-[#7589a3] dark:text-slate-400 leading-snug">
            {vieneuStatus.message}
          </p>

          {(vieneuStatus.status === 'downloading' ||
            vieneuStatus.status === 'initializing' ||
            vieneuStatus.status === 'synthesizing') && (
            <div className="w-full h-1.5 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-[#0068ff] transition-all duration-200"
                style={{
                  width: `${
                    vieneuStatus.status === 'synthesizing'
                      ? 100
                      : Math.max(4, vieneuStatus.percent)
                  }%`,
                }}
              />
            </div>
          )}
        </div>
      </section>

      {/* 1.5 Export Combined Audio & Full Video */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
            <Video className="w-4 h-4 text-[#0068ff]" />
            <span>Xuất ghi âm & Video đầy đủ</span>
          </h3>
          <div className="flex items-center gap-1">
            {(
              [
                { id: '9:16', label: '9:16' },
                { id: '4:5', label: '4:5' },
                { id: '16:9', label: '16:9' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={exportState !== null}
                onClick={() => onChangeVideoAspectRatio(r.id)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums border transition-colors ${
                  videoAspectRatio === r.id
                    ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                    : 'border-[#e5e7eb] dark:border-slate-700 text-[#7589a3]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {exportState ? (
          <div className="p-3 rounded-lg border border-[#0068ff]/40 bg-[#e5efff]/50 dark:bg-sky-950/50 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
              <span className="text-[#081c36] dark:text-slate-100 flex items-center gap-1.5 min-w-0 truncate">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0068ff] shrink-0" />
                <span className="truncate">{exportState.message}</span>
              </span>
              <span className="tabular-nums font-bold text-[#0068ff] dark:text-[#38bdf8] shrink-0">
                {exportState.percent}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-[#0068ff] transition-all duration-200"
                style={{ width: `${Math.max(4, exportState.percent)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onCancelExport}
              className="w-full py-1.5 px-3 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/30 text-[#dc2626] text-[12px] font-semibold flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hủy xuất file</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportCombinedAudio}
              disabled={conversation.messages.length === 0 || isRunning}
              className="py-2.5 px-2.5 rounded-lg border border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/50 hover:bg-[#e5efff] dark:hover:bg-sky-900/60 disabled:opacity-45 text-[#0068ff] dark:text-[#38bdf8] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileAudio className="w-4 h-4 shrink-0" />
              <span>Xuất ghi âm (.wav)</span>
            </button>
            <button
              type="button"
              onClick={onExportFullVideo}
              disabled={conversation.messages.length === 0 || isRunning}
              className="py-2.5 px-2.5 rounded-lg bg-[#0f172a] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-45 text-white dark:text-[#0f172a] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Video className="w-4 h-4 shrink-0" />
              <span>Xuất video đầy đủ</span>
            </button>
          </div>
        )}

        {exportResult && !exportState && (
          <div className="p-3 rounded-lg border border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/70 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                  {exportResult.kind === 'audio'
                    ? 'File ghi âm tổng hợp (.wav)'
                    : 'Video đoạn chat đầy đủ'}
                </div>
                <div className="text-[11px] text-[#7589a3] dark:text-slate-400 tabular-nums">
                  Thời lượng ~{exportResult.durationSec.toFixed(1)} giây ·{' '}
                  {exportResult.filename}
                </div>
              </div>
              <button
                type="button"
                onClick={onClearExportResult}
                title="Đóng bản xem trước"
                className="w-6 h-6 rounded-md flex items-center justify-center text-[#7589a3] hover:text-[#dc2626] hover:bg-white dark:hover:bg-slate-900 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {exportResult.kind === 'audio' ? (
              <audio
                controls
                src={exportResult.url}
                className="w-full h-9"
              />
            ) : (
              <video
                controls
                playsInline
                src={exportResult.url}
                className="w-full max-h-56 rounded-lg bg-black object-contain"
              />
            )}

            <button
              type="button"
              onClick={() =>
                triggerBrowserDownload(exportResult.url, exportResult.filename)
              }
              className="w-full py-2 px-3 rounded-lg bg-[#0068ff] hover:bg-[#0055d4] text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải xuống {exportResult.filename}</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. Record Delay Configuration */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
            Khoảng trễ mỗi tin nhắn khi Record
          </label>
          <span className="text-[12.5px] font-bold text-[#0068ff] dark:text-[#38bdf8] tabular-nums">
            {delaySec.toFixed(1)} giây
          </span>
        </div>
        <p className="text-[11.5px] text-[#7589a3] dark:text-slate-400 -mt-1">
          Mỗi tin chờ ít nhất khoảng này. Tin đọc lâu hơn thì chờ đọc xong (tối đa {RECORD_DELAY_MAX_SEC} giây).
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDelay(delaySec - 0.1)}
            aria-label="Giảm 0.1 giây"
            className="w-9 h-9 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="number"
            min={RECORD_DELAY_MIN_SEC}
            max={RECORD_DELAY_MAX_SEC}
            step={0.1}
            value={delaySec}
            onChange={(e) => setDelay(Number(e.target.value))}
            aria-label="Số giây trễ giữa các tin nhắn"
            className="w-20 h-9 px-2 text-center text-[13.5px] font-bold tabular-nums rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={() => setDelay(delaySec + 0.1)}
            aria-label="Tăng 0.1 giây"
            className="w-9 h-9 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={RECORD_DELAY_MIN_SEC}
            max={RECORD_DELAY_MAX_SEC}
            step={0.1}
            value={delaySec}
            onChange={(e) => setDelay(Number(e.target.value))}
            aria-label="Thanh trượt thời gian trễ"
            className="flex-1 accent-[#0068ff]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[0.2, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDelay(preset)}
              className={`px-2.5 py-1 rounded text-[11.5px] font-medium border tabular-nums transition-colors ${
                Math.abs(delaySec - preset) < 0.05
                  ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                  : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 text-[#475569] dark:text-slate-300'
              }`}
            >
              {preset}s
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-1 text-[12px] text-[#475569] dark:text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.recordWithVoice)}
              onChange={(e) =>
                onUpdateSettings({ recordWithVoice: e.target.checked })
              }
              className="accent-[#0068ff]"
            />
            <span>Đọc kèm giọng VieNeu khi bấm Record</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.vieneuSyncReveal !== false}
              onChange={(e) =>
                onUpdateSettings({ vieneuSyncReveal: e.target.checked })
              }
              className="accent-[#0068ff]"
            />
            <span>Hiện dần từng tin nhắn từ đầu khi bấm Giọng VieNeu</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.vieneuReadSystem)}
              onChange={(e) =>
                onUpdateSettings({ vieneuReadSystem: e.target.checked })
              }
              className="accent-[#0068ff]"
            />
            <span>Đọc cả thông báo hệ thống (vào/ra nhóm)</span>
          </label>
        </div>
      </section>

      {/* 3. VieNeu Voice Mode & Speed */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-[#0068ff]" />
            <span>Tùy chỉnh giọng VieNeu</span>
          </h3>

          <div className="flex items-center gap-1">
            {[0.85, 1.0, 1.15, 1.3].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onUpdateSettings({ vieneuPlaybackRate: rate })}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums border ${
                  Math.abs(playbackRate - rate) < 0.03
                    ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                    : 'border-[#e5e7eb] dark:border-slate-700 text-[#7589a3]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        {/* Mode Switcher: Per Person vs Single Voice */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onUpdateSettings({ vieneuVoiceMode: 'per_person' })}
            className={`p-2.5 rounded-lg border text-left transition-colors ${
              voiceMode === 'per_person'
                ? 'border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/60 text-[#0068ff] dark:text-[#38bdf8]'
                : 'border-[#e5e7eb] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Mỗi người 1 giọng</span>
            </div>
            <div className="text-[11px] opacity-80 mt-0.5">
              Tự set giọng riêng từng người
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ vieneuVoiceMode: 'single' })}
            className={`p-2.5 rounded-lg border text-left transition-colors ${
              voiceMode === 'single'
                ? 'border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/60 text-[#0068ff] dark:text-[#38bdf8]'
                : 'border-[#e5e7eb] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Tất cả 1 giọng</span>
            </div>
            <div className="text-[11px] opacity-80 mt-0.5">
              Chung 1 giọng cho cả chat
            </div>
          </button>
        </div>

        {voiceMode === 'single' ? (
          <div className="p-3 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2">
            <label className="block text-[12px] font-medium text-[#475569] dark:text-slate-300">
              Chọn 1 giọng VieNeu chung cho tất cả:
            </label>
            <div className="flex items-center gap-2">
              <select
                value={singleVoiceId}
                onChange={(e) =>
                  onUpdateSettings({ vieneuSingleVoiceId: e.target.value })
                }
                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px] font-medium"
              >
                {VIENEU_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} — {v.description}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onTestVoice(singleVoiceId)}
                disabled={testingVoiceId !== null}
                title="Nghe thử giọng"
                className="h-9 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f1f3f6] text-[12px] font-medium flex items-center gap-1.5 shrink-0"
              >
                {testingVoiceId === singleVoiceId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0068ff]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0068ff]" />
                )}
                <span>Thử</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#7589a3]">
                Thiết lập giọng cho từng người ({speakers.length})
              </span>
              <button
                type="button"
                onClick={handleAutoAssignDistinctVoices}
                className="text-[11.5px] font-medium text-[#0068ff] dark:text-[#38bdf8] flex items-center gap-1 hover:underline"
              >
                <Shuffle className="w-3 h-3" />
                <span>Tự chia giọng</span>
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
              {speakers.map((sp) => (
                <div
                  key={sp.key}
                  className="p-2 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-white dark:bg-slate-800/60 space-y-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar
                      avatarKey={sp.avatarKey}
                      customUrl={sp.customAvatarUrl}
                      name={sp.name}
                      size={24}
                    />
                    <span className="text-[12.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate flex-1">
                      {sp.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={sp.resolvedVoiceId}
                      onChange={(e) => setSpeakerVoice(sp.key, e.target.value)}
                      aria-label={`Chọn giọng cho ${sp.name}`}
                      className="flex-1 min-w-0 h-8 px-2 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900 text-[12px]"
                    >
                      {VIENEU_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onTestVoice(sp.resolvedVoiceId, sp.name)}
                      disabled={testingVoiceId !== null}
                      title="Nghe thử giọng này"
                      className="h-8 px-2 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f1f3f6] text-[#0068ff] flex items-center justify-center shrink-0"
                    >
                      {testingVoiceId === sp.resolvedVoiceId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
