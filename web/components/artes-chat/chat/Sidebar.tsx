'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, SquarePen, MoreHorizontal, Pin, PinOff, Pencil, Trash2, PanelLeftClose } from 'lucide-react';
import { groupConversations } from '@/lib/artes-chat/grouping';
import type { ConversationDTO } from '@/lib/artes-chat/types';
import ArtesCharacter from './ArtesCharacter';

interface Props {
  items: ConversationDTO[];
  activeId: string | null;
  query: string;
  onQuery: (q: string) => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onCollapse: () => void;
}

export default function Sidebar(p: Props) {
  const groups = groupConversations(p.items);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuId]);

  const commitRename = () => {
    if (editId && draft.trim()) p.onRename(editId, draft.trim());
    setEditId(null);
  };

  return (
    <div className="ac-sidebar-inner">
      <div className="ac-side-top">
        <div className="ac-brand">
          <ArtesCharacter pose="icon" size={26} />
          <span>Artes</span>
        </div>
        <button type="button" className="ac-icon-btn" onClick={p.onCollapse} aria-label="Thu gọn thanh bên">
          <PanelLeftClose size={18} />
        </button>
      </div>

      <button type="button" className="ac-new" onClick={p.onNew}>
        <SquarePen size={16} /> Chat mới
      </button>

      <label className="ac-search">
        <Search size={15} aria-hidden="true" />
        <input
          value={p.query}
          onChange={(e) => p.onQuery(e.target.value)}
          placeholder="Tìm trong lịch sử"
          aria-label="Tìm trong lịch sử"
        />
      </label>

      <nav className="ac-history" aria-label="Lịch sử hội thoại">
        {groups.length === 0 && (
          <div className="ac-empty-side">
            {!p.query && <ArtesCharacter pose="sleep" size={84} />}
            <p>{p.query ? 'Không có kết quả.' : 'Chưa có cuộc trò chuyện nào.'}</p>
          </div>
        )}
        {groups.map((g) => (
          <div key={g.label} className="ac-group">
            <div className="ac-group-label">{g.label}</div>
            {g.items.map((c) => {
              const active = c.id === p.activeId;
              return (
                <div key={c.id} className={`ac-item ${active ? 'is-active' : ''}`}>
                  {editId === c.id ? (
                    <input
                      autoFocus
                      className="ac-rename"
                      value={draft}
                      maxLength={200}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditId(null);
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      className="ac-item-title"
                      onClick={() => p.onSelect(c.id)}
                      aria-current={active ? 'true' : undefined}
                    >
                      {c.isPinned && <Pin size={12} className="ac-pin-dot" aria-label="Đã ghim" />}
                      <span>{c.title}</span>
                    </button>
                  )}

                  {editId !== c.id && (
                    <div className="ac-item-menu-wrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="ac-icon-btn ac-item-more"
                        aria-label="Tùy chọn"
                        aria-expanded={menuId === c.id}
                        onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                      >
                        <MoreHorizontal size={16} />
                      </button>
                      {menuId === c.id && (
                        <Menu
                          pinned={c.isPinned}
                          onRename={() => { setMenuId(null); setDraft(c.title); setEditId(c.id); }}
                          onPin={() => { setMenuId(null); p.onTogglePin(c.id); }}
                          onDelete={() => { setMenuId(null); p.onDelete(c.id); }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );
}

function Menu({ pinned, onRename, onPin, onDelete }: { pinned: boolean; onRename: () => void; onPin: () => void; onDelete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.querySelector<HTMLButtonElement>('button')?.focus(), []);
  return (
    <div className="ac-menu" role="menu" ref={ref}>
      <button type="button" role="menuitem" onClick={onRename}><Pencil size={14} /> Đổi tên</button>
      <button type="button" role="menuitem" onClick={onPin}>{pinned ? <PinOff size={14} /> : <Pin size={14} />} {pinned ? 'Bỏ ghim' : 'Ghim'}</button>
      <button type="button" role="menuitem" className="is-danger" onClick={onDelete}><Trash2 size={14} /> Xóa</button>
    </div>
  );
}
