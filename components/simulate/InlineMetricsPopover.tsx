'use client';

import {
  MessageCircle,
  Minus,
  Plus,
  Repeat2,
  Send,
  X,
} from 'lucide-react';
import { REACTION_META } from '@/lib/simulate/zalo-assets';
import type { ReactionKey, ZaloMessage } from '@/lib/simulate/zalo-types';

export interface MessageMetricsPatch {
  reactionCounts?: Record<ReactionKey, number>;
  commentCount?: number;
  repostCount?: number;
  shareCount?: number;
}

interface InlineMetricsPopoverProps {
  message: ZaloMessage;
  align?: 'left' | 'right';
  placement?: 'top' | 'bottom';
  onUpdateMetrics: (messageId: string, patch: MessageMetricsPatch) => void;
  onClose: () => void;
}

export function InlineMetricsPopover({
  message,
  align = 'left',
  placement = 'top',
  onUpdateMetrics,
  onClose,
}: InlineMetricsPopoverProps) {
  const counts: Record<ReactionKey, number> = {
    like: 0,
    love: 0,
    haha: 0,
    wow: 0,
    sad: 0,
    angry: 0,
  };
  for (const r of message.reactions) {
    counts[r.key] = r.count;
  }

  const updateReaction = (key: ReactionKey, val: number) => {
    const clamped = Math.max(0, Math.min(999999, Math.floor(val || 0)));
    onUpdateMetrics(message.id, {
      reactionCounts: {
        ...counts,
        [key]: clamped,
      },
    });
  };

  const updateField = (
    field: 'commentCount' | 'repostCount' | 'shareCount',
    val: number
  ) => {
    const clamped = Math.max(0, Math.min(999999, Math.floor(val || 0)));
    onUpdateMetrics(message.id, { [field]: clamped });
  };

  const engagementFields: {
    key: 'commentCount' | 'repostCount' | 'shareCount';
    label: string;
    icon: typeof MessageCircle;
    value: number;
  }[] = [
    {
      key: 'commentCount',
      label: 'Bình luận',
      icon: MessageCircle,
      value: message.commentCount ?? 0,
    },
    {
      key: 'repostCount',
      label: 'Đăng lại',
      icon: Repeat2,
      value: message.repostCount ?? 0,
    },
    {
      key: 'shareCount',
      label: 'Chia sẻ',
      icon: Send,
      value: message.shareCount ?? 0,
    },
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${
        placement === 'bottom' ? 'top-8' : 'bottom-8'
      } ${
        align === 'right' ? 'right-0' : 'left-0'
      } w-[300px] max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-700 rounded-xl shadow-2xl p-3 z-50 text-[#081c36] dark:text-slate-100`}
    >
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#e5e7eb] dark:border-slate-800">
        <span className="text-[12.5px] font-semibold">
          Đặt số tương tác & cảm xúc
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-0.5 rounded text-[#7589a3] hover:text-[#081c36] dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Reactions / Emotes (includes Tim ❤️) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[#7589a3]">
          Cảm xúc (bao gồm Tim ❤️)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(REACTION_META) as ReactionKey[]).map((key) => {
            const count = counts[key];
            return (
              <div
                key={key}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded-lg border ${
                  count > 0
                    ? 'border-[#0068ff]/50 bg-[#e5efff]/40 dark:bg-sky-950/40'
                    : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/60'
                }`}
              >
                <span
                  title={REACTION_META[key].label}
                  className="text-[14px] select-none shrink-0"
                >
                  {REACTION_META[key].emoji}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label={`Giảm ${REACTION_META[key].label}`}
                    onClick={() => updateReaction(key, count - 1)}
                    className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-600 flex items-center justify-center hover:bg-[#eef0f5]"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    aria-label={REACTION_META[key].label}
                    value={count}
                    onChange={(e) => updateReaction(key, Number(e.target.value))}
                    className="w-11 h-5 text-center text-[11.5px] font-semibold tabular-nums bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-600 rounded focus:outline-none focus:ring-1 focus:ring-[#0068ff]"
                  />
                  <button
                    type="button"
                    aria-label={`Tăng ${REACTION_META[key].label}`}
                    onClick={() => updateReaction(key, count + 1)}
                    className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-600 flex items-center justify-center hover:bg-[#eef0f5]"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Comment, Repost, Share Counters */}
      <div className="mt-3 pt-2.5 border-t border-[#e5e7eb] dark:border-slate-800 space-y-1.5">
        <div className="text-[11px] font-semibold text-[#7589a3]">
          Bình luận, đăng lại & chia sẻ
        </div>
        <div className="space-y-1.5">
          {engagementFields.map((field) => {
            const Icon = field.icon;
            return (
              <div
                key={field.key}
                className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/60"
              >
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  <Icon className="w-3.5 h-3.5 text-[#7589a3]" />
                  <span>{field.label}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Giảm ${field.label}`}
                    onClick={() => updateField(field.key, field.value - 1)}
                    className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-600 flex items-center justify-center hover:bg-[#eef0f5]"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    aria-label={field.label}
                    value={field.value}
                    onChange={(e) =>
                      updateField(field.key, Number(e.target.value))
                    }
                    className="w-14 h-5 text-center text-[11.5px] font-semibold tabular-nums bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-600 rounded focus:outline-none focus:ring-1 focus:ring-[#0068ff]"
                  />
                  <button
                    type="button"
                    aria-label={`Tăng ${field.label}`}
                    onClick={() => updateField(field.key, field.value + 1)}
                    className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-600 flex items-center justify-center hover:bg-[#eef0f5]"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2.5 pt-2 border-t border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={() =>
            onUpdateMetrics(message.id, {
              reactionCounts: {
                like: 0,
                love: 0,
                haha: 0,
                wow: 0,
                sad: 0,
                angry: 0,
              },
              commentCount: 0,
              repostCount: 0,
              shareCount: 0,
            })
          }
          className="text-[11.5px] text-[#dc2626] hover:underline"
        >
          Đặt tất cả về 0
        </button>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 rounded-md bg-[#0068ff] text-white text-[12px] font-medium"
        >
          Xong
        </button>
      </div>
    </div>
  );
}
