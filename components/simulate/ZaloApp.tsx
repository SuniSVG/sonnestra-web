'use client';

import { useEffect, useRef, useState } from 'react';
import { sanitizeImageCaption } from '@/lib/simulate/zalo-assets';
import {
  vieneuBrowserEngine,
  type VieNeuEngineProgress,
} from '@/lib/simulate/vieneu-browser-engine';
import {
  exportCombinedAudioWav,
  exportConversationVideo,
  triggerBrowserDownload,
  type ExportProgress,
  type ExportResult,
  type VideoAspectRatio,
} from '@/lib/simulate/chat-export';
import {
  DEFAULT_VIENEU_VOICE_ID,
  getDefaultVoiceIdForName,
  getSenderVoiceKey,
  getVieNeuVoiceById,
  prepareSpeakableText,
  sortMessagesChronologically,
} from '@/lib/simulate/vieneu-voices';
import {
  INITIAL_CONTACTS,
  INITIAL_CONVERSATIONS,
  INITIAL_SETTINGS,
  INITIAL_TODOS,
  INITIAL_USER_PROFILE,
} from '@/lib/simulate/zalo-data';
import {
  RECORD_DELAY_DEFAULT_SEC,
  RECORD_DELAY_REV,
  normalizeRecordDelay,
} from '@/lib/simulate/zalo-types';
import type {
  AvatarKey,
  ContactPerson,
  Conversation,
  ConversationType,
  GroupMember,
  LabelCategory,
  PlatformMode,
  ReactionKey,
  TodoItem,
  ZaloMessage,
  ZaloSettings,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { ChatViewport } from './ChatViewport';
import type { GroupSystemEventPayload } from './GroupAndEventsTab';
import { InfoPanel } from './InfoPanel';
import type { MessageMetricsPatch } from './InlineMetricsPopover';
import {
  buildReactionSummaries,
  MessageBuilderPanel,
  type MessageUploadDraft,
} from './MessageBuilderPanel';
import {
  AddMemberModal,
  CallModal,
  CreatePollModal,
  CreateTodoModal,
  ForwardModal,
  LightboxModal,
} from './ZaloModals';

const STORAGE_KEY = 'sonnestra_simulate_workspace_v1';

interface PersistedState {
  conversations: Conversation[];
  contacts: ContactPerson[];
  todos: TodoItem[];
  profile: ZaloUserProfile;
  settings: ZaloSettings;
  platformMode?: PlatformMode;
}

function formatNowTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function ZaloApp({
  platform,
  onPlatformChange,
}: {
  /** Chế độ lấy từ URL (/simulate/<nền tảng>). Không truyền thì dùng chế độ đã lưu. */
  platform?: PlatformMode;
  /** Gọi khi người dùng đổi chế độ trong panel, để URL đi theo. */
  onPlatformChange?: (mode: PlatformMode) => void;
}) {
  const [conversations, setConversations] = useState<Conversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [contacts, setContacts] = useState<ContactPerson[]>(INITIAL_CONTACTS);
  const [todos, setTodos] = useState<TodoItem[]>(INITIAL_TODOS);
  const [profile, setProfile] = useState<ZaloUserProfile>(INITIAL_USER_PROFILE);
  const [settings, setSettings] = useState<ZaloSettings>({
    ...INITIAL_SETTINGS,
    autoReplyDemo: false,
  });

  const [hydrated, setHydrated] = useState(false);
  const [platformMode, setPlatformMode] = useState<PlatformMode>('zalo');

  // Áp dụng chế độ từ URL sau khi đọc localStorage xong (bước đọc lưu chạy trễ và sẽ ghi đè nếu không có thứ tự này).
  useEffect(() => {
    if (hydrated && platform) setPlatformMode(platform);
  }, [hydrated, platform]);

  const handleChangePlatformMode = (mode: PlatformMode) => {
    setPlatformMode(mode);
    onPlatformChange?.(mode);
  };
  const [activeConversationId, setActiveConversationId] =
    useState<string>('conv_cho_dev');
  const [showInfoPanel, setShowInfoPanel] = useState<boolean>(false);
  const [builderCollapsed, setBuilderCollapsed] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<'builder' | 'chat'>('chat');
  const [editingMessage, setEditingMessage] = useState<ZaloMessage | null>(null);

  // Modals
  const [lightbox, setLightbox] = useState<{
    url: string;
    caption?: string;
  } | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [showTodoModal, setShowTodoModal] = useState(false);
  const [forwardMsg, setForwardMsg] = useState<ZaloMessage | null>(null);
  const [callState, setCallState] = useState<{
    mode: 'audio' | 'video';
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Record & VieNeu TTS Playback state
  const [playbackMode, setPlaybackMode] = useState<
    'idle' | 'recording' | 'speaking'
  >('idle');
  const [playbackPaused, setPlaybackPaused] = useState(false);
  const [visibleMessageCount, setVisibleMessageCount] = useState<number | null>(
    null
  );
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null
  );
  const [playbackProgress, setPlaybackProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [testingVoiceId, setTestingVoiceId] = useState<string | null>(null);
  const [vieneuStatus, setVieNeuStatus] = useState<VieNeuEngineProgress>(() =>
    vieneuBrowserEngine.getProgress()
  );
  const [videoAspectRatio, setVideoAspectRatio] =
    useState<VideoAspectRatio>('9:16');
  const [exportState, setExportState] = useState<ExportProgress | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  const playbackRunIdRef = useRef(0);
  const pausedRef = useRef(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const exportAbortRef = useRef<AbortController | null>(null);
  const exportResultUrlRef = useRef<string | null>(null);
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (parsed.conversations && parsed.conversations.length > 0) {
            const sanitized = parsed.conversations.map((conv) => ({
              ...conv,
              messages: conv.messages.map((m) => ({
                ...m,
                imageCaption: sanitizeImageCaption(m.imageCaption),
              })),
            }));
            setConversations(sanitized);
          }
          if (parsed.contacts) setContacts(parsed.contacts);
          if (parsed.todos) setTodos(parsed.todos);
          if (parsed.profile) setProfile(parsed.profile);
          if (parsed.settings) {
            const saved = parsed.settings;
            // Bản lưu cũ có mặc định 0.5 s; đưa về mặc định mới (1 s) một lần duy nhất.
            const needsDelayMigration = (saved.recordDelayRev ?? 0) < RECORD_DELAY_REV;
            const legacyDefault =
              saved.recordDelaySec === undefined || saved.recordDelaySec === 0.5;
            setSettings({
              ...saved,
              recordDelaySec:
                needsDelayMigration && legacyDefault
                  ? RECORD_DELAY_DEFAULT_SEC
                  : normalizeRecordDelay(saved.recordDelaySec),
              recordDelayRev: RECORD_DELAY_REV,
            });
          }
          if (parsed.platformMode) setPlatformMode(parsed.platformMode);
        }
      } catch {
        // Ignore corrupted localStorage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        conversations,
        contacts,
        todos,
        profile,
        settings,
        platformMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, conversations, contacts, todos, profile, settings, platformMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    return vieneuBrowserEngine.subscribe(setVieNeuStatus);
  }, []);

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (exportAbortRef.current) {
        exportAbortRef.current.abort();
        exportAbortRef.current = null;
      }
      if (exportResultUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(exportResultUrlRef.current);
        exportResultUrlRef.current = null;
      }
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      for (const url of cache.values()) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];
  const showMetricsControls = settings.showMetricsControls !== false;

  const stopPlayback = () => {
    playbackRunIdRef.current += 1;
    pausedRef.current = false;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setPlaybackPaused(false);
    setPlaybackMode('idle');
    setVisibleMessageCount(null);
    setSpeakingMessageId(null);
    setPlaybackProgress(null);
  };

  const togglePausePlayback = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPlaybackPaused(next);
    const audio = currentAudioRef.current;
    if (audio) {
      if (next) {
        audio.pause();
      } else {
        void audio.play().catch(() => {});
      }
    }
  };

  const waitMsWithPause = async (ms: number, runId: number) => {
    let elapsed = 0;
    const step = 60;
    while (elapsed < ms) {
      if (playbackRunIdRef.current !== runId) return false;
      await new Promise((r) => setTimeout(r, step));
      if (!pausedRef.current) {
        elapsed += step;
      }
    }
    return playbackRunIdRef.current === runId;
  };

  const waitWhilePaused = async (runId: number) => {
    while (pausedRef.current) {
      if (playbackRunIdRef.current !== runId) return false;
      await new Promise((r) => setTimeout(r, 60));
    }
    return playbackRunIdRef.current === runId;
  };

  const resolveVoiceIdForMessage = (
    msg: ZaloMessage,
    speakerOrderMap: Map<string, number>
  ): string => {
    const cur = settingsRef.current;
    if ((cur.vieneuVoiceMode ?? 'per_person') === 'single') {
      return cur.vieneuSingleVoiceId || DEFAULT_VIENEU_VOICE_ID;
    }
    const key = getSenderVoiceKey(msg);
    const assigned = cur.vieneuSenderVoices?.[key];
    if (assigned) return assigned;
    const idx = speakerOrderMap.get(key) ?? 0;
    return getDefaultVoiceIdForName(msg.senderName, msg.isMe, idx);
  };

  const fetchTtsAudioUrl = async (
    text: string,
    voiceId: string
  ): Promise<string> => {
    const resolvedVoice = getVieNeuVoiceById(voiceId).vieneuName;
    const cacheKey = `${resolvedVoice}::${text}`;
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) return cached;

    const blobUrl = await vieneuBrowserEngine.synthesizeSpeech(
      text,
      resolvedVoice
    );
    audioCacheRef.current.set(cacheKey, blobUrl);
    return blobUrl;
  };

  const playAudioDataUrl = (dataUrl: string, runId: number): Promise<void> =>
    new Promise((resolve) => {
      if (playbackRunIdRef.current !== runId) {
        resolve();
        return;
      }
      const audio = new Audio(dataUrl);
      audio.playbackRate = settingsRef.current.vieneuPlaybackRate ?? 1.0;
      currentAudioRef.current = audio;

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        resolve();
      };

      audio.onended = finish;
      audio.onerror = finish;

      const checkInterval = setInterval(() => {
        if (playbackRunIdRef.current !== runId) {
          clearInterval(checkInterval);
          audio.pause();
          finish();
        }
      }, 100);

      const originalFinish = finish;
      audio.onended = () => {
        clearInterval(checkInterval);
        originalFinish();
      };
      audio.onerror = () => {
        clearInterval(checkInterval);
        originalFinish();
      };

      void audio.play().catch(() => {
        clearInterval(checkInterval);
        finish();
      });
    });

  const runSequentialPlayback = async (options: {
    mode: 'recording' | 'speaking';
    withVoice: boolean;
    syncReveal: boolean;
  }) => {
    if (!activeConversation || activeConversation.messages.length === 0) return;

    stopPlayback();
    const runId = playbackRunIdRef.current;
    const sorted = sortMessagesChronologically(activeConversation.messages);
    const speakerOrderMap = new Map<string, number>();
    sorted.forEach((m) => {
      const k = getSenderVoiceKey(m);
      if (!speakerOrderMap.has(k)) {
        speakerOrderMap.set(k, speakerOrderMap.size);
      }
    });

    setPlaybackMode(options.mode);
    setPlaybackPaused(false);
    setMobileTab('chat');
    setVisibleMessageCount(options.syncReveal ? 0 : null);
    setPlaybackProgress({ current: 0, total: sorted.length });

    try {
      for (let i = 0; i < sorted.length; i += 1) {
        if (!(await waitWhilePaused(runId))) return;

        const msg = sorted[i];
        if (options.syncReveal) {
          setVisibleMessageCount(i + 1);
        }
        setPlaybackProgress({ current: i + 1, total: sorted.length });

        // Khoảng chờ tính từ lúc tin bắt đầu phát: tin ngắn vẫn đợi đủ delay,
        // tin dài hơn delay thì đợi giọng đọc xong.
        const delayMs = Math.round(
          normalizeRecordDelay(settingsRef.current.recordDelaySec) * 1000
        );
        let stepStartedAt = Date.now();

        if (options.withVoice) {
          const speakText = prepareSpeakableText(
            msg,
            Boolean(settingsRef.current.vieneuReadSystem)
          );
          if (speakText) {
            setSpeakingMessageId(msg.id);
            const voiceId = resolveVoiceIdForMessage(msg, speakerOrderMap);

            // Prefetch next speakable message while current one synthesizes/plays
            const nextMsg = sorted[i + 1];
            if (nextMsg) {
              const nextText = prepareSpeakableText(
                nextMsg,
                Boolean(settingsRef.current.vieneuReadSystem)
              );
              if (nextText) {
                const nextVoice = resolveVoiceIdForMessage(
                  nextMsg,
                  speakerOrderMap
                );
                void fetchTtsAudioUrl(nextText, nextVoice).catch(() => {});
              }
            }

            const audioUrl = await fetchTtsAudioUrl(speakText, voiceId);
            if (playbackRunIdRef.current !== runId) return;
            if (!(await waitWhilePaused(runId))) return;
            stepStartedAt = Date.now();
            await playAudioDataUrl(audioUrl, runId);
            if (playbackRunIdRef.current !== runId) return;
          }
        }

        if (i < sorted.length - 1) {
          const remainingMs = delayMs - (Date.now() - stepStartedAt);
          if (remainingMs > 0 && !(await waitMsWithPause(remainingMs, runId))) return;
        }
      }

      if (playbackRunIdRef.current === runId) {
        await waitMsWithPause(450, runId);
        if (playbackRunIdRef.current === runId) {
          setPlaybackMode('idle');
          setVisibleMessageCount(null);
          setSpeakingMessageId(null);
          setPlaybackProgress(null);
          showToast(
            options.withVoice
              ? 'Đã đọc xong toàn bộ đoạn chat'
              : 'Đã phát Record xong toàn bộ đoạn chat'
          );
        }
      }
    } catch (err) {
      if (playbackRunIdRef.current === runId) {
        stopPlayback();
        showToast(
          err instanceof Error ? err.message : 'Lỗi phát giọng VieNeu.'
        );
      }
    }
  };

  const handleStartRecord = () => {
    void runSequentialPlayback({
      mode: 'recording',
      withVoice: Boolean(settingsRef.current.recordWithVoice),
      syncReveal: true,
    });
  };

  const handleStartVieNeuFromBeginning = () => {
    void runSequentialPlayback({
      mode: 'speaking',
      withVoice: true,
      syncReveal: settingsRef.current.vieneuSyncReveal !== false,
    });
  };

  const handleTestVoice = async (voiceId: string, sampleName?: string) => {
    if (testingVoiceId) return;
    stopPlayback();
    setTestingVoiceId(voiceId);
    const runId = playbackRunIdRef.current;
    try {
      const preset = getVieNeuVoiceById(voiceId);
      const sampleText = sampleName
        ? `Xin chào, tôi là ${sampleName}, đang dùng giọng ${preset.vieneuName}.`
        : `Xin chào, đây là giọng đọc ${preset.vieneuName} trên VieNeu.`;
      const dataUrl = await fetchTtsAudioUrl(sampleText, voiceId);
      await playAudioDataUrl(dataUrl, runId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể phát thử giọng.');
    } finally {
      setTestingVoiceId(null);
    }
  };

  const clearExportResult = () => {
    if (exportResultUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(exportResultUrlRef.current);
      exportResultUrlRef.current = null;
    }
    setExportResult(null);
  };

  const cancelExport = () => {
    if (exportAbortRef.current) {
      exportAbortRef.current.abort();
      exportAbortRef.current = null;
    }
    setExportState(null);
  };

  const handleStartExportAudio = async () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    stopPlayback();
    cancelExport();
    clearExportResult();

    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportState({
      phase: 'synthesizing',
      current: 0,
      total: activeConversation.messages.length,
      percent: 0,
      message: 'Đang chuẩn bị tổng hợp ghi âm VieNeu...',
    });

    try {
      const result = await exportCombinedAudioWav({
        conversation: activeConversation,
        settings: settingsRef.current,
        fetchAudioUrl: fetchTtsAudioUrl,
        onProgress: setExportState,
        signal: controller.signal,
      });
      exportResultUrlRef.current = result.url;
      setExportResult(result);
      triggerBrowserDownload(result.url, result.filename);
      showToast('Đã xuất xong file ghi âm tổng hợp (.wav)');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        showToast('Đã hủy xuất file ghi âm');
      } else {
        showToast(
          err instanceof Error ? err.message : 'Không thể xuất file ghi âm.'
        );
      }
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
      }
      setExportState(null);
    }
  };

  const handleStartExportVideo = async () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    stopPlayback();
    cancelExport();
    clearExportResult();

    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportState({
      phase: 'synthesizing',
      current: 0,
      total: activeConversation.messages.length,
      percent: 0,
      message: 'Đang chuẩn bị dữ liệu & giọng đọc cho video...',
    });

    try {
      const result = await exportConversationVideo({
        conversation: activeConversation,
        platformMode,
        settings: settingsRef.current,
        aspectRatio: videoAspectRatio,
        fetchAudioUrl: fetchTtsAudioUrl,
        onProgress: setExportState,
        signal: controller.signal,
      });
      exportResultUrlRef.current = result.url;
      setExportResult(result);
      triggerBrowserDownload(result.url, result.filename);
      showToast('Đã xuất xong video đầy đủ đồng bộ VieNeu');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        showToast('Đã hủy xuất video');
      } else {
        showToast(
          err instanceof Error ? err.message : 'Không thể xuất video đoạn chat.'
        );
      }
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
      }
      setExportState(null);
    }
  };

  const displayConversation =
    activeConversation && visibleMessageCount !== null
      ? {
          ...activeConversation,
          messages: sortMessagesChronologically(
            activeConversation.messages
          ).slice(0, visibleMessageCount),
        }
      : activeConversation;

  const handleToggleMetricsControls = () => {
    setSettings((prev) => ({
      ...prev,
      showMetricsControls: prev.showMetricsControls === false,
    }));
  };

  const handleSubmitUploadedMessage = (draft: MessageUploadDraft) => {
    if (!activeConversation) return;
    const convId = activeConversation.id;
    const now = Date.now();
    const resolvedKind =
      draft.kind ?? (draft.imageUrl ? 'image' : 'text');

    if (draft.editingMessageId) {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== draft.editingMessageId) return m;
              return {
                ...m,
                isMe: draft.isMe,
                senderId: draft.isMe
                  ? 'me'
                  : `custom_${draft.senderName.toLowerCase().replace(/\s+/g, '_')}`,
                senderName: draft.isMe ? profile.name : draft.senderName,
                senderAvatar: draft.isMe ? profile.avatarKey : draft.senderAvatar,
                customAvatarUrl: draft.isMe
                  ? profile.customAvatarUrl
                  : draft.customAvatarUrl,
                senderBadge: draft.senderBadge,
                verified: draft.verified,
                kind: resolvedKind,
                text: draft.text,
                imageUrl: resolvedKind === 'image' ? draft.imageUrl : undefined,
                imageCaption:
                  resolvedKind === 'image'
                    ? sanitizeImageCaption(draft.imageCaption)
                    : undefined,
                file: resolvedKind === 'file' ? draft.file : undefined,
                stickerId:
                  resolvedKind === 'sticker' ? draft.stickerId : undefined,
                replyTo: draft.replyTo,
                timestamp: draft.timestamp,
                status: draft.isMe ? draft.status : undefined,
                reactions: buildReactionSummaries(
                  draft.reactionCounts,
                  m.reactions
                ),
                commentCount: draft.commentCount,
                repostCount: draft.repostCount,
                shareCount: draft.shareCount,
              };
            }),
          };
        })
      );
      setEditingMessage(null);
      setMobileTab('chat');
      showToast('Đã cập nhật tin nhắn & số lượng tương tác');
      return;
    }

    const newMsg: ZaloMessage = {
      id: `m_${now}_${Math.random().toString(36).slice(2, 6)}`,
      conversationId: convId,
      senderId: draft.isMe
        ? 'me'
        : `custom_${draft.senderName.toLowerCase().replace(/\s+/g, '_')}`,
      senderName: draft.isMe ? profile.name : draft.senderName,
      senderAvatar: draft.isMe ? profile.avatarKey : draft.senderAvatar,
      customAvatarUrl: draft.isMe
        ? profile.customAvatarUrl
        : draft.customAvatarUrl,
      senderBadge: draft.senderBadge,
      verified: draft.verified,
      isMe: draft.isMe,
      kind: resolvedKind,
      text: draft.text,
      imageUrl: resolvedKind === 'image' ? draft.imageUrl : undefined,
      imageCaption:
        resolvedKind === 'image'
          ? sanitizeImageCaption(draft.imageCaption)
          : undefined,
      file: resolvedKind === 'file' ? draft.file : undefined,
      stickerId: resolvedKind === 'sticker' ? draft.stickerId : undefined,
      replyTo: draft.replyTo,
      timestamp: draft.timestamp,
      createdAt: now,
      reactions: buildReactionSummaries(draft.reactionCounts),
      commentCount: draft.commentCount,
      repostCount: draft.repostCount,
      shareCount: draft.shareCount,
      status: draft.isMe ? draft.status : undefined,
    };

    const previewText =
      resolvedKind === 'image'
        ? draft.text || '[Hình ảnh]'
        : resolvedKind === 'file'
        ? `[File] ${draft.file?.name || ''}`
        : resolvedKind === 'sticker'
        ? '[Sticker]'
        : draft.text || '';

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              lastMessageText: previewText,
              lastMessageSender: draft.isMe ? 'Bạn' : draft.senderName,
              lastMessageTime: draft.timestamp,
              lastActivityAt: now,
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );
    setMobileTab('chat');
    showToast(
      draft.isMe
        ? 'Đã thêm tin nhắn của bạn'
        : `Đã tải tin nhắn của ${draft.senderName}`
    );
  };

  const handleSendMessage = (payload: {
    text?: string;
    kind: ZaloMessage['kind'];
    imageUrl?: string;
    imageCaption?: string;
    file?: ZaloMessage['file'];
    stickerId?: string;
    contactCard?: ZaloMessage['contactCard'];
    replyTo?: ZaloMessage['replyTo'];
  }) => {
    if (!activeConversation) return;
    const convId = activeConversation.id;
    const timestamp = formatNowTime();
    const now = Date.now();

    const newMessage: ZaloMessage = {
      id: `m_${now}_${Math.random().toString(36).slice(2, 6)}`,
      conversationId: convId,
      senderId: 'me',
      senderName: profile.name,
      senderAvatar: profile.avatarKey,
      customAvatarUrl: profile.customAvatarUrl,
      isMe: true,
      kind: payload.kind,
      text: payload.text,
      imageUrl: payload.imageUrl,
      imageCaption: payload.imageCaption,
      file: payload.file,
      stickerId: payload.stickerId,
      contactCard: payload.contactCard,
      replyTo: payload.replyTo,
      timestamp,
      createdAt: now,
      reactions: [],
      status: 'sent',
    };

    const previewText =
      payload.kind === 'image'
        ? '[Hình ảnh]'
        : payload.kind === 'file'
        ? `[File] ${payload.file?.name || ''}`
        : payload.kind === 'sticker'
        ? '[Sticker]'
        : payload.kind === 'contact'
        ? `[Danh thiếp] ${payload.contactCard?.name || ''}`
        : payload.text || '';

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              lastMessageText: previewText,
              lastMessageSender: 'Bạn',
              lastMessageTime: timestamp,
              lastActivityAt: now,
              messages: [...c.messages, newMessage],
            }
          : c
      )
    );
  };

  const handleToggleReaction = (messageId: string, key: ReactionKey) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            const existing = msg.reactions.find((r) => r.key === key);
            let nextReactions = [...msg.reactions];
            if (existing) {
              if (existing.userReacted) {
                nextReactions = nextReactions
                  .map((r) =>
                    r.key === key
                      ? { ...r, count: r.count - 1, userReacted: false }
                      : r
                  )
                  .filter((r) => r.count > 0);
              } else {
                nextReactions = nextReactions.map((r) =>
                  r.key === key
                    ? { ...r, count: r.count + 1, userReacted: true }
                    : r
                );
              }
            } else {
              nextReactions.push({ key, count: 1, userReacted: true });
            }
            return { ...msg, reactions: nextReactions };
          }),
        };
      })
    );
  };

  const handleUpdateMessageMetrics = (
    messageId: string,
    patch: MessageMetricsPatch
  ) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            return {
              ...msg,
              reactions: patch.reactionCounts
                ? buildReactionSummaries(patch.reactionCounts, msg.reactions)
                : msg.reactions,
              commentCount:
                patch.commentCount !== undefined
                  ? patch.commentCount
                  : msg.commentCount,
              repostCount:
                patch.repostCount !== undefined
                  ? patch.repostCount
                  : msg.repostCount,
              shareCount:
                patch.shareCount !== undefined
                  ? patch.shareCount
                  : msg.shareCount,
            };
          }),
        };
      })
    );
  };

  const handleTogglePinMessage = (message: ZaloMessage) => {
    if (!activeConversation) return;
    const alreadyPinned = activeConversation.pinnedMessages.some(
      (p) => p.messageId === message.id
    );
    if (alreadyPinned) {
      showToast('Tin nhắn này đã được ghim');
      return;
    }

    const preview =
      message.text ||
      (message.kind === 'image'
        ? 'Hình ảnh'
        : message.kind === 'file'
        ? `File: ${message.file?.name}`
        : `[${message.kind}]`);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              pinnedMessages: [
                {
                  id: `pin_${Date.now()}`,
                  messageId: message.id,
                  senderName: message.senderName,
                  preview,
                  hasImageThumb: message.kind === 'image',
                  timestamp: message.timestamp,
                },
                ...c.pinnedMessages,
              ],
            }
          : c
      )
    );
    showToast('Đã ghim tin nhắn lên đầu hội thoại');
  };

  const handleUnpinItem = (pinId: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              pinnedMessages: c.pinnedMessages.filter((p) => p.id !== pinId),
            }
          : c
      )
    );
    showToast('Đã bỏ ghim tin nhắn');
  };

  const handleRecallMessage = (messageId: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? { ...m, recalled: true, reactions: [] }
                  : m
              ),
            }
          : c
      )
    );
    showToast('Đã thu hồi tin nhắn');
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.filter((m) => m.id !== messageId),
            }
          : c
      )
    );
    if (editingMessage?.id === messageId) {
      setEditingMessage(null);
    }
    showToast('Đã xóa tin nhắn');
  };

  const handleVotePoll = (messageId: string, optionId: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConversation.id) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== messageId || !m.poll) return m;
            const prevVoted = m.poll.options.find((o) => o.votedByMe);
            const target = m.poll.options.find((o) => o.id === optionId);
            if (!target) return m;

            let deltaTotal = 0;
            const nextOptions = m.poll.options.map((opt) => {
              if (opt.id === optionId) {
                if (opt.votedByMe) {
                  deltaTotal -= 1;
                  return {
                    ...opt,
                    votes: Math.max(0, opt.votes - 1),
                    votedByMe: false,
                  };
                }
                deltaTotal += 1;
                return { ...opt, votes: opt.votes + 1, votedByMe: true };
              }
              if (prevVoted && opt.id === prevVoted.id && !m.poll!.allowMultiple) {
                deltaTotal -= 1;
                return {
                  ...opt,
                  votes: Math.max(0, opt.votes - 1),
                  votedByMe: false,
                };
              }
              return opt;
            });

            return {
              ...m,
              poll: {
                ...m.poll,
                options: nextOptions,
                totalVotes: Math.max(0, m.poll.totalVotes + deltaTotal),
              },
            };
          }),
        };
      })
    );
  };

  const handleCreatePoll = (question: string, options: string[]) => {
    if (!activeConversation) return;
    const timestamp = formatNowTime();
    const now = Date.now();
    const pollMsg: ZaloMessage = {
      id: `m_poll_${now}`,
      conversationId: activeConversation.id,
      senderId: 'me',
      senderName: profile.name,
      senderAvatar: profile.avatarKey,
      isMe: true,
      kind: 'poll',
      poll: {
        question,
        allowMultiple: false,
        totalVotes: 0,
        options: options.map((text, idx) => ({
          id: `opt_${now}_${idx}`,
          text,
          votes: 0,
          votedByMe: false,
        })),
      },
      timestamp,
      createdAt: now,
      reactions: [],
      status: 'sent',
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              lastMessageText: `Bình chọn: ${question}`,
              lastMessageSender: 'Bạn',
              lastMessageTime: timestamp,
              lastActivityAt: now,
              messages: [...c.messages, pollMsg],
            }
          : c
      )
    );
    showToast('Đã tạo bình chọn mới');
  };

  const handleUpdateConversationMeta = (patch: {
    name?: string;
    type?: ConversationType;
    memberCount?: number;
    subtitle?: string;
    customAvatarUrl?: string;
    chatBackground?: string;
    chatBackgroundImage?: string;
  }) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              ...patch,
            }
          : c
      )
    );
  };

  const handleCreateConversation = (name: string, type: ConversationType) => {
    const now = Date.now();
    const id = `conv_${now}`;
    const time = formatNowTime();
    const initialMsg: ZaloMessage = {
      id: `sys_${now}`,
      conversationId: id,
      senderId: 'system',
      senderName: 'Hệ thống',
      senderAvatar: 'me',
      isMe: false,
      kind: 'system',
      text:
        type === 'direct'
          ? `Cuộc trò chuyện với ${name} đã bắt đầu`
          : `Bạn đã tạo nhóm "${name}"`,
      timestamp: time,
      createdAt: now,
      reactions: [],
    };
    const newConv: Conversation = {
      id,
      name,
      type,
      avatarKey: type === 'community' ? 'cho_dev' : type === 'group' ? 'frontend_group' : 'minh_tuan',
      memberCount: type === 'direct' ? 2 : 12,
      subtitle: type === 'direct' ? 'Đang hoạt động' : undefined,
      pinned: false,
      muted: false,
      unreadCount: 0,
      lastMessageText: initialMsg.text || '',
      lastMessageTime: time,
      lastActivityAt: now,
      pinnedMessages: [],
      members: [
        {
          id: 'me',
          name: `${profile.name} (Bạn)`,
          avatarKey: profile.avatarKey,
          customAvatarUrl: profile.customAvatarUrl,
          role: type === 'direct' ? 'Thành viên' : 'Trưởng nhóm',
          online: true,
        },
      ],
      sharedLinks: [],
      messages: [initialMsg],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(id);
    setEditingMessage(null);
    showToast(`Đã tạo phòng "${name}"`);
  };

  const handleAddSystemEvent = (payload: GroupSystemEventPayload) => {
    if (!activeConversation) return;
    const now = Date.now();
    const sysMsg: ZaloMessage = {
      id: `sys_${now}_${Math.random().toString(36).slice(2, 5)}`,
      conversationId: activeConversation.id,
      senderId: 'system',
      senderName: 'Hệ thống',
      senderAvatar: 'me',
      isMe: false,
      kind: 'system',
      text: payload.text,
      timestamp: payload.timestamp,
      createdAt: now,
      reactions: [],
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConversation.id) return c;
        let nextMembers = [...c.members];
        if (
          payload.addMember &&
          !nextMembers.some(
            (m) =>
              m.name.toLowerCase() === payload.addMember!.name.toLowerCase()
          )
        ) {
          nextMembers.push({
            id: `mem_${now}`,
            name: payload.addMember.name,
            avatarKey: payload.addMember.avatarKey,
            customAvatarUrl: payload.addMember.customAvatarUrl,
            role: payload.addMember.role,
            online: true,
          });
        }
        if (payload.removeMemberName) {
          const targetLower = payload.removeMemberName.toLowerCase();
          nextMembers = nextMembers.filter(
            (m) => m.id === 'me' || m.name.toLowerCase() !== targetLower
          );
        }
        const currentCount = c.memberCount ?? c.members.length;
        const nextCount = Math.max(1, currentCount + payload.countDelta);
        return {
          ...c,
          memberCount: nextCount,
          members: nextMembers,
          lastMessageText: payload.text,
          lastMessageTime: payload.timestamp,
          lastActivityAt: now,
          messages: [...c.messages, sysMsg],
        };
      })
    );
    showToast('Đã thêm thông báo vào đoạn chat');
  };

  const handleAddCustomMember = (member: {
    name: string;
    avatarKey: AvatarKey;
    customAvatarUrl?: string;
    role: GroupMember['role'];
    announceJoin: boolean;
    incrementCount: boolean;
  }) => {
    if (!activeConversation) return;
    const now = Date.now();
    const time = formatNowTime();
    const newMember: GroupMember = {
      id: `mem_${now}`,
      name: member.name,
      avatarKey: member.avatarKey,
      customAvatarUrl: member.customAvatarUrl,
      role: member.role,
      online: true,
    };
    const sysMsg: ZaloMessage | null = member.announceJoin
      ? {
          id: `sys_${now}`,
          conversationId: activeConversation.id,
          senderId: 'system',
          senderName: 'Hệ thống',
          senderAvatar: 'me',
          isMe: false,
          kind: 'system',
          text: `${profile.name} đã thêm ${member.name} vào nhóm`,
          timestamp: time,
          createdAt: now,
          reactions: [],
        }
      : null;

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConversation.id) return c;
        const baseCount = c.memberCount ?? c.members.length;
        return {
          ...c,
          memberCount: member.incrementCount ? baseCount + 1 : baseCount,
          members: [...c.members, newMember],
          messages: sysMsg ? [...c.messages, sysMsg] : c.messages,
        };
      })
    );
    showToast(`Đã thêm ${member.name} vào nhóm`);
  };

  const handleRemoveMember = (
    memberId: string,
    options: { announceMode: 'none' | 'left' | 'kicked'; decrementCount: boolean }
  ) => {
    if (!activeConversation || memberId === 'me') return;
    const target = activeConversation.members.find((m) => m.id === memberId);
    if (!target) return;
    const now = Date.now();
    const time = formatNowTime();

    const sysText =
      options.announceMode === 'left'
        ? `${target.name} đã rời khỏi nhóm`
        : options.announceMode === 'kicked'
        ? `${profile.name} đã mời ${target.name} ra khỏi nhóm`
        : null;

    const sysMsg: ZaloMessage | null = sysText
      ? {
          id: `sys_${now}`,
          conversationId: activeConversation.id,
          senderId: 'system',
          senderName: 'Hệ thống',
          senderAvatar: 'me',
          isMe: false,
          kind: 'system',
          text: sysText,
          timestamp: time,
          createdAt: now,
          reactions: [],
        }
      : null;

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConversation.id) return c;
        const baseCount = c.memberCount ?? c.members.length;
        return {
          ...c,
          memberCount: options.decrementCount
            ? Math.max(1, baseCount - 1)
            : baseCount,
          members: c.members.filter((m) => m.id !== memberId),
          messages: sysMsg ? [...c.messages, sysMsg] : c.messages,
        };
      })
    );
    showToast(`Đã cho ${target.name} ra khỏi nhóm`);
  };

  const handleUpdateMemberRole = (
    memberId: string,
    role: GroupMember['role']
  ) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              members: c.members.map((m) =>
                m.id === memberId ? { ...m, role } : m
              ),
            }
          : c
      )
    );
  };

  const handleUpdateProfile = (patch: Partial<ZaloUserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateSettings = (patch: Partial<ZaloSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleAddPinnedItem = (senderName: string, preview: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              pinnedMessages: [
                {
                  id: `pin_${Date.now()}`,
                  senderName,
                  preview,
                  timestamp: formatNowTime(),
                },
                ...c.pinnedMessages,
              ],
            }
          : c
      )
    );
    showToast('Đã thêm tin nhắn ghim');
  };

  const handleAddMembersToActive = (memberIds: string[]) => {
    if (!activeConversation) return;
    const toAdd = contacts
      .filter((c) => memberIds.includes(c.id))
      .map((c) => ({
        id: c.id,
        name: c.name,
        avatarKey: c.avatarKey,
        role: 'Thành viên' as const,
        online: c.online,
      }));

    if (toAdd.length === 0) return;
    const names = toAdd.map((m) => m.name).join(', ');
    const now = Date.now();
    const sysMsg: ZaloMessage = {
      id: `sys_${now}`,
      conversationId: activeConversation.id,
      senderId: 'system',
      senderName: 'Hệ thống',
      senderAvatar: 'me',
      isMe: false,
      kind: 'system',
      text: `Bạn đã thêm ${names} vào nhóm`,
      timestamp: formatNowTime(),
      createdAt: now,
      reactions: [],
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              memberCount: (c.memberCount ?? c.members.length) + toAdd.length,
              members: [...c.members, ...toAdd],
              messages: [...c.messages, sysMsg],
            }
          : c
      )
    );
    showToast(`Đã thêm ${toAdd.length} thành viên`);
  };

  const handleForwardTo = (targetConvId: string) => {
    if (!forwardMsg) return;
    const now = Date.now();
    const time = formatNowTime();
    const forwarded: ZaloMessage = {
      ...forwardMsg,
      id: `m_fwd_${now}`,
      conversationId: targetConvId,
      senderId: 'me',
      senderName: profile.name,
      senderAvatar: profile.avatarKey,
      isMe: true,
      timestamp: time,
      createdAt: now,
      reactions: [],
      status: 'sent',
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetConvId
          ? {
              ...c,
              lastMessageText: forwardMsg.text || `[${forwardMsg.kind}]`,
              lastMessageSender: 'Bạn',
              lastMessageTime: time,
              lastActivityAt: now,
              messages: [...c.messages, forwarded],
            }
          : c
      )
    );
    showToast('Đã chuyển tiếp tin nhắn');
  };

  const handleCreateTodo = (
    title: string,
    assigneeName: string,
    dueDate: string
  ) => {
    const newItem: TodoItem = {
      id: `td_${Date.now()}`,
      title,
      assigneeName,
      conversationId: activeConversation?.id,
      conversationName: activeConversation?.name,
      dueDate,
      completed: false,
      category: assigneeName === profile.name ? 'to_do' : 'assigned_by_me',
    };
    setTodos((prev) => [newItem, ...prev]);
    showToast('Đã giao việc mới trong Zalo To-Do');
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setConversations(INITIAL_CONVERSATIONS);
    setContacts(INITIAL_CONTACTS);
    setTodos(INITIAL_TODOS);
    setProfile(INITIAL_USER_PROFILE);
    setSettings({ ...INITIAL_SETTINGS, autoReplyDemo: false });
    setActiveConversationId('conv_cho_dev');
    setEditingMessage(null);
    showToast('Đã khôi phục dữ liệu mẫu Zalo');
  };

  return (
    <div className="h-full w-full overflow-hidden flex flex-col md:flex-row bg-[#eef0f5] dark:bg-[#0f172a] text-[#081c36] dark:text-slate-100">
      {/* Mobile View Switcher (Tải tin nhắn | Đoạn chat Zalo) */}
      <div className="md:hidden shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 px-3 py-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileTab('builder')}
          className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
            mobileTab === 'builder'
              ? 'bg-[#0068ff] text-white'
              : 'bg-[#f1f3f6] dark:bg-slate-800 text-[#475569] dark:text-slate-300'
          }`}
        >
          Tải tin nhắn
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex-1 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
            mobileTab === 'chat'
              ? 'bg-[#0068ff] text-white'
              : 'bg-[#f1f3f6] dark:bg-slate-800 text-[#475569] dark:text-slate-300'
          }`}
        >
          {platformMode === 'zalo'
            ? 'Zalo'
            : platformMode === 'messenger'
            ? 'Messenger'
            : platformMode === 'discord'
            ? 'Discord'
            : 'Threads'}
        </button>
      </div>

      {/* Left Tab: Message Upload & Emote Studio Panel */}
      {activeConversation && (
        <div
          className={`${
            mobileTab === 'builder'
              ? 'flex w-full flex-1 md:flex-none'
              : 'hidden md:flex'
          } ${
            builderCollapsed ? 'md:hidden' : ''
          } md:w-auto h-full shrink-0 overflow-hidden`}
        >
          <MessageBuilderPanel
            key={editingMessage?.id ?? 'new-message'}
            conversations={conversations}
            conversation={activeConversation}
            profile={profile}
            settings={settings}
            platformMode={platformMode}
            onChangePlatformMode={handleChangePlatformMode}
            editingMessage={editingMessage}
            darkMode={settings.darkMode}
            showMetricsControls={showMetricsControls}
            onCancelEdit={() => setEditingMessage(null)}
            onSubmitMessage={handleSubmitUploadedMessage}
            onSelectConversation={(convId) => {
              stopPlayback();
              cancelExport();
              clearExportResult();
              setActiveConversationId(convId);
              setEditingMessage(null);
            }}
            onCreateConversation={handleCreateConversation}
            onUpdateConversationMeta={handleUpdateConversationMeta}
            onUpdateProfile={handleUpdateProfile}
            onUpdateSettings={handleUpdateSettings}
            onAddSystemEvent={handleAddSystemEvent}
            onAddCustomMember={handleAddCustomMember}
            onRemoveMember={handleRemoveMember}
            onUpdateMemberRole={handleUpdateMemberRole}
            onAddPinnedItem={handleAddPinnedItem}
            onRemovePinnedItem={handleUnpinItem}
            onToggleDarkMode={(dark) =>
              setSettings((prev) => ({ ...prev, darkMode: dark }))
            }
            onToggleMetricsControls={handleToggleMetricsControls}
            onCollapsePanel={() => setBuilderCollapsed(true)}
            onClearAllMessages={() => {
              stopPlayback();
              cancelExport();
              clearExportResult();
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id
                    ? { ...c, messages: [] }
                    : c
                )
              );
              setEditingMessage(null);
              showToast('Đã xóa toàn bộ tin nhắn');
            }}
            onResetDemo={() => {
              stopPlayback();
              cancelExport();
              clearExportResult();
              handleResetDemo();
            }}
            playbackMode={playbackMode}
            playbackPaused={playbackPaused}
            playbackProgress={playbackProgress}
            testingVoiceId={testingVoiceId}
            vieneuStatus={vieneuStatus}
            onStartRecord={handleStartRecord}
            onStartVieNeuFromBeginning={handleStartVieNeuFromBeginning}
            onTogglePausePlayback={togglePausePlayback}
            onStopPlayback={stopPlayback}
            onTestVoice={handleTestVoice}
            onPreloadVieNeu={() => {
              void vieneuBrowserEngine
                .ensureInitialized()
                .then(() =>
                  showToast('Đã tải sẵn VieNeu-TTS v3 Turbo trên trình duyệt')
                )
                .catch((err) =>
                  showToast(
                    err instanceof Error
                      ? err.message
                      : 'Không thể tải mô hình VieNeu.'
                  )
                );
            }}
            onClearVieNeuCache={() => {
              stopPlayback();
              for (const url of audioCacheRef.current.values()) {
                if (url.startsWith('blob:')) URL.revokeObjectURL(url);
              }
              audioCacheRef.current.clear();
              void vieneuBrowserEngine
                .clearCache()
                .then(() => showToast('Đã xóa cache mô hình VieNeu'));
            }}
            exportState={exportState}
            exportResult={exportResult}
            videoAspectRatio={videoAspectRatio}
            onChangeVideoAspectRatio={setVideoAspectRatio}
            onExportCombinedAudio={() => void handleStartExportAudio()}
            onExportFullVideo={() => void handleStartExportVideo()}
            onCancelExport={cancelExport}
            onClearExportResult={clearExportResult}
          />
        </div>
      )}

      {/* Center: Main Platform Chat Viewport */}
      {displayConversation && (
        <div
          className={`${
            mobileTab === 'chat' ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 h-full overflow-hidden relative`}
        >
          <ChatViewport
            key={`${platformMode}_${displayConversation.id}`}
            platformMode={platformMode}
            conversation={displayConversation}
            contacts={contacts}
            profile={profile}
            showInfoPanel={showInfoPanel}
            showMetricsControls={showMetricsControls}
            showTimestamps={settings.showTimestamps !== false}
            showSenderNames={settings.showSenderNames !== false}
            showReadReceipt={settings.showReadReceipt !== false}
            speakingMessageId={speakingMessageId}
            builderCollapsed={builderCollapsed}
            onExpandBuilder={() => setBuilderCollapsed(false)}
            onToggleInfoPanel={() => setShowInfoPanel((prev) => !prev)}
            onMobileBack={() => setMobileTab('builder')}
            onSendMessage={handleSendMessage}
            onToggleReaction={handleToggleReaction}
            onTogglePinMessage={handleTogglePinMessage}
            onUnpinItem={handleUnpinItem}
            onRecallMessage={handleRecallMessage}
            onForwardMessage={(m) => setForwardMsg(m)}
            onVotePoll={handleVotePoll}
            onOpenPollModal={() => setShowPollModal(true)}
            onOpenTodoModal={() => setShowTodoModal(true)}
            onOpenAddMember={() => setShowAddMember(true)}
            onStartCall={(mode) => setCallState({ mode })}
            onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            onStartDirectChat={() => {}}
            onSetCategory={(cat: Exclude<LabelCategory, 'Tất cả'> | undefined) => {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id ? { ...c, category: cat } : c
                )
              );
            }}
            onEditMessage={(msg) => {
              setEditingMessage(msg);
              setBuilderCollapsed(false);
              setMobileTab('builder');
            }}
            onDeleteMessage={handleDeleteMessage}
            onUpdateMessageMetrics={handleUpdateMessageMetrics}
            onShowToast={showToast}
          />
        </div>
      )}

      {/* Optional Right Info Panel */}
      {activeConversation && showInfoPanel && (
        <div className="fixed inset-0 z-40 sm:static sm:z-auto flex justify-end bg-black/30 sm:bg-transparent">
          <InfoPanel
            conversation={activeConversation}
            onClose={() => setShowInfoPanel(false)}
            onTogglePin={() =>
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id
                    ? { ...c, pinned: !c.pinned }
                    : c
                )
              )
            }
            onToggleMute={() =>
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id
                    ? { ...c, muted: !c.muted }
                    : c
                )
              )
            }
            onOpenAddMember={() => setShowAddMember(true)}
            onOpenLightbox={(url, caption) => setLightbox({ url, caption })}
            onClearHistory={() => {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id
                    ? {
                        ...c,
                        messages: [],
                        lastMessageText: 'Lịch sử trò chuyện đã được xóa',
                      }
                    : c
                )
              );
              showToast('Đã xóa lịch sử trò chuyện');
            }}
            onDeleteConversation={() => showToast('Đã giữ nguyên phòng chat hiện tại')}
            onStartDirectChat={() => {}}
            onShowToast={showToast}
          />
        </div>
      )}

      {/* Modals */}
      {lightbox && (
        <LightboxModal
          imageUrl={lightbox.url}
          caption={lightbox.caption}
          onClose={() => setLightbox(null)}
        />
      )}

      {showAddMember && activeConversation && (
        <AddMemberModal
          conversation={activeConversation}
          contacts={contacts}
          onClose={() => setShowAddMember(false)}
          onAddMembers={handleAddMembersToActive}
        />
      )}

      {showPollModal && (
        <CreatePollModal
          onClose={() => setShowPollModal(false)}
          onCreatePoll={handleCreatePoll}
        />
      )}

      {showTodoModal && (
        <CreateTodoModal
          contacts={contacts}
          activeConversation={activeConversation}
          onClose={() => setShowTodoModal(false)}
          onCreateTodo={handleCreateTodo}
        />
      )}

      {forwardMsg && (
        <ForwardModal
          message={forwardMsg}
          conversations={conversations}
          onClose={() => setForwardMsg(null)}
          onForwardTo={handleForwardTo}
        />
      )}

      {callState && activeConversation && (
        <CallModal
          conversation={activeConversation}
          mode={callState.mode}
          onClose={() => setCallState(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#081c36] dark:bg-slate-800 text-white text-[13px] font-medium shadow-lg border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
