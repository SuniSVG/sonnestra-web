'use client';

import { useState } from 'react';
import { X, Copy, Download, Code2, Table2, Eye } from 'lucide-react';
import ArtesMarkdown from './ArtesMarkdown';
import type { ArtifactDTO } from '@/lib/artes-chat/types';

interface Props {
  artifacts: ArtifactDTO[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/** Panel "Bảng": bảng markdown và mã nguồn dài của cuộc trò chuyện. */
export default function PanelBang({ artifacts, activeId, onSelect, onClose }: Props) {
  const active = artifacts.find((a) => a.id === activeId) ?? artifacts[artifacts.length - 1] ?? null;
  const [view, setView] = useState<'preview' | 'source'>('preview');

  const download = () => {
    if (!active) return;
    const ext = active.kind === 'table' ? 'md' : (active.language || 'txt');
    const blob = new Blob([active.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) || 'artes'}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <aside className="ac-panel" aria-label="Bảng">
      <header className="ac-panel-head">
        <div className="ac-panel-title">
          {active?.kind === 'table' ? <Table2 size={16} /> : <Code2 size={16} />}
          <span>{active ? active.title : 'Bảng'}</span>
        </div>
        <div className="ac-panel-tools">
          {active && (
            <>
              <button type="button" className="ac-icon-btn" aria-label="Sao chép nội dung"
                onClick={() => navigator.clipboard?.writeText(active.content).catch(() => {})}>
                <Copy size={16} />
              </button>
              <button type="button" className="ac-icon-btn" aria-label="Tải xuống" onClick={download}>
                <Download size={16} />
              </button>
              <div className="ac-seg" role="tablist">
                <button type="button" role="tab" aria-selected={view === 'preview'} className={view === 'preview' ? 'is-on' : ''} onClick={() => setView('preview')}>
                  <Eye size={14} /> Xem
                </button>
                <button type="button" role="tab" aria-selected={view === 'source'} className={view === 'source' ? 'is-on' : ''} onClick={() => setView('source')}>
                  <Code2 size={14} /> Mã
                </button>
              </div>
            </>
          )}
          <button type="button" className="ac-icon-btn" aria-label="Đóng bảng" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
      </header>

      {artifacts.length > 1 && (
        <div className="ac-panel-tabs" role="tablist" aria-label="Các mục trong bảng">
          {artifacts.map((a) => (
            <button key={a.id} type="button" role="tab" aria-selected={a.id === active?.id}
              className={a.id === active?.id ? 'is-on' : ''} onClick={() => onSelect(a.id)}>
              {a.title}
            </button>
          ))}
        </div>
      )}

      <div className="ac-panel-body">
        {!active && <p className="ac-muted">Chưa có bảng nào. Khi Artes trả lời bằng bảng hoặc mã dài, nội dung sẽ hiện ở đây.</p>}
        {active && view === 'preview' && (active.kind === 'table' ? <ArtesMarkdown text={active.content} /> : <pre className="ac-source">{active.content}</pre>)}
        {active && view === 'source' && <pre className="ac-source">{active.content}</pre>}
      </div>
    </aside>
  );
}
