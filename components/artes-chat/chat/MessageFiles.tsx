'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Download, Eye, EyeOff, FileCode, Folder, FolderOpen, Pencil, Send } from 'lucide-react';
import {
  buildEditPrompt,
  buildFileTree,
  countTreeFiles,
  downloadName,
  type ChatFile,
  type FileTreeNode,
} from '@/lib/artes-chat/files';

interface Props {
  files: ChatFile[];
  /** Đang có tin đang sinh: tạm khóa nút sửa. */
  busy: boolean;
  /** Gửi tin vào chat. Trả true khi gửi được. */
  onSend: (text: string) => Promise<boolean>;
}

type SendFn = Props['onSend'];

/** Danh sách file dưới một câu trả lời, dạng cây thư mục. Bấm file để xem nội dung. */
export default function MessageFiles({ files, busy, onSend }: Props) {
  if (files.length === 0) return null;
  const tree = buildFileTree(files);
  return (
    <div className="ac-files" aria-label={`Danh sách file (${files.length})`}>
      <div className="ac-files-title">Tệp trong câu trả lời ({files.length})</div>
      <ul className="ac-tree" role="tree">
        <TreeNodes nodes={tree} depth={0} busy={busy} onSend={onSend} />
      </ul>
    </div>
  );
}

function TreeNodes({ nodes, depth, busy, onSend }: { nodes: FileTreeNode[]; depth: number; busy: boolean; onSend: SendFn }) {
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'dir' ? (
          <FolderRow key={`d:${node.path}`} node={node} depth={depth} busy={busy} onSend={onSend} />
        ) : (
          <FileRow key={`f:${node.index}`} node={node} depth={depth} busy={busy} onSend={onSend} />
        ),
      )}
    </>
  );
}

function FolderRow({ node, depth, busy, onSend }: { node: Extract<FileTreeNode, { kind: 'dir' }>; depth: number; busy: boolean; onSend: SendFn }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <li className="ac-tree-row" style={{ paddingLeft: 6 + depth * 16 }}>
        <button type="button" className="ac-tree-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
          {open ? <FolderOpen size={15} aria-hidden="true" /> : <Folder size={15} aria-hidden="true" />}
          <span className="ac-file-name">{node.name}</span>
          <span className="ac-muted ac-file-meta">{countTreeFiles(node)} tệp</span>
        </button>
      </li>
      {open && <TreeNodes nodes={node.children} depth={depth + 1} busy={busy} onSend={onSend} />}
    </>
  );
}

function FileRow({ node, depth, busy, onSend }: { node: Extract<FileTreeNode, { kind: 'file' }>; depth: number; busy: boolean; onSend: SendFn }) {
  const file = node.file;
  const [viewing, setViewing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const lines = file.content ? file.content.split('\n').length : 0;
  const prompt = editing ? buildEditPrompt(file, instruction) : null;
  const tooLong = editing && instruction.trim().length > 0 && prompt === null;

  const download = () => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName(file.name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  const submit = async () => {
    if (!prompt || busy || sending) return;
    setSending(true);
    const ok = await onSend(prompt);
    setSending(false);
    if (ok) {
      setEditing(false);
      setInstruction('');
    }
  };

  const gutter = Array.from({ length: lines }, (_, i) => i + 1).join('\n');

  return (
    <li className="ac-tree-row ac-tree-file" style={{ paddingLeft: 6 + depth * 16 }}>
      <div className="ac-file">
        <div className="ac-file-head">
          <FileCode size={15} aria-hidden="true" />
          <span className="ac-file-name" title={file.name}>{node.name}</span>
          <span className="ac-muted ac-file-meta">{lines} dòng</span>
          <span className="ac-spacer" />
          <button
            type="button"
            className={`ac-chip${viewing ? ' ac-chip-on' : ''}`}
            onClick={() => setViewing((v) => !v)}
            aria-expanded={viewing}
            aria-label={`${viewing ? 'Ẩn' : 'Xem'} ${file.name}`}
          >
            {viewing ? <EyeOff size={13} /> : <Eye size={13} />} {viewing ? 'Ẩn' : 'Xem'}
          </button>
          <button type="button" className="ac-chip" onClick={download} aria-label={`Tải xuống ${file.name}`}>
            <Download size={13} /> Tải xuống
          </button>
          <button
            type="button"
            className={`ac-chip${editing ? ' ac-chip-on' : ''}`}
            onClick={() => setEditing((v) => !v)}
            disabled={busy}
            aria-expanded={editing}
          >
            <Pencil size={13} /> Sửa bằng AI
          </button>
        </div>

        {viewing && (
          <div className="ac-code">
            <div className="ac-code-bar">
              <span className="ac-muted">{file.name}</span>
              <span className="ac-spacer" />
              <button type="button" className="ac-chip" onClick={() => void copy()} aria-label={`Sao chép ${file.name}`}>
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Đã chép' : 'Sao chép'}
              </button>
            </div>
            <div className="ac-code-scroll">
              <pre className="ac-code-gutter" aria-hidden="true">{gutter}</pre>
              <pre className="ac-code-body"><code>{file.content || ' '}</code></pre>
            </div>
          </div>
        )}

        {editing && (
          <div className="ac-file-edit">
            <textarea
              rows={2}
              value={instruction}
              placeholder={`Bạn muốn sửa gì trong ${file.name}?`}
              aria-label={`Yêu cầu sửa ${file.name}`}
              maxLength={2000}
              onChange={(e) => setInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void submit();
                }
              }}
            />
            <div className="ac-fb-actions">
              {tooLong && <span className="ac-muted">File quá dài để gửi sửa trong một tin nhắn.</span>}
              <span className="ac-spacer" />
              <button type="button" className="ac-send-chip" onClick={() => void submit()} disabled={!prompt || busy || sending}>
                <Send size={13} /> Gửi yêu cầu
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
