'use client';

import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useT } from '@/components/i18n/LocaleProvider';

export interface Notice {
  type: 'success' | 'error';
  text: string;
}

/** Hỏi xác nhận khi đóng hoặc tải lại trang lúc còn thay đổi chưa lưu. */
export function useUnsavedChangesGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
}

/** Ctrl/⌘ + S để lưu khi đang có thay đổi. */
export function useSaveShortcut(onSave: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        onSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSave, enabled]);
}

/** Thông báo kết quả lưu. Vùng này luôn có mặt để trình đọc màn hình nhận được thay đổi. */
export function InlineNotice({ notice }: { notice: Notice | null }) {
  return (
    <div role="status" aria-live="polite" className="min-h-[1.25rem]">
      {notice && (
        <span className={`inline-flex items-center gap-1.5 text-xs ${notice.type === 'success' ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
          {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {notice.text}
        </span>
      )}
    </div>
  );
}

interface SaveBarProps {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

/** Thanh lưu cố định ở đáy, chỉ hiện khi có thay đổi chưa lưu. Nằm bên phải thanh điều hướng trên máy tính. */
export default function SaveBar({ dirty, saving, onSave, onDiscard }: SaveBarProps) {
  const t = useT();
  if (!dirty) return null;

  return (
    <div
      role="region"
      aria-label={t('save.regionLabel')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#26324D] bg-[#0B1220]/95 backdrop-blur md:left-60"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <span className="text-xs text-[#FBBF24]">
          {t('save.unsaved')}
          <span className="hidden sm:inline text-[#64748B]">{t('save.shortcut')}</span>
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={onDiscard} disabled={saving} className="btn-secondary btn-sm">
            {t('save.discard')}
          </button>
          <button type="button" onClick={onSave} disabled={saving} className="btn-primary btn-sm">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? t('save.saving') : t('save.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
