'use client';

import { useState } from 'react';
import { Download, FileCode, Pencil, Send } from 'lucide-react';
import { buildEditPrompt, downloadName, type ChatFile } from '@/lib/artes-chat/files';

interface Props {
  files: ChatFile[];
  /** Đang có tin đang sinh: tạm khóa nút sửa. */
  busy: boolean;
  /** Gửi tin vào chat. Trả true khi gửi được. */
  onSend: (text: string) => Promise<boolean>;
}

/** Danh sách file dưới một câu trả lời: tải xuống và gọi AI sửa theo yêu cầu. */
export default function MessageFiles({ files, busy, onSend }: Props) {
  if (files.length === 0) return null;
  return (
    <div className="ac-files" aria-label={`Danh sách file (${files.length})`}>
      <div className="ac-files-title">Tệp trong câu trả lời ({files.length})</div>
      <ul className="ac-files-list">
        {files.map((f, idx) => (
          <FileRow key={`${f.name}-${idx}`} file={f} busy={busy} onSend={onSend} />
        ))}
      </ul>
    </div>
  );
}

function FileRow({ file, busy, onSend }: { file: ChatFile; busy: boolean; onSend: Props['onSend'] }) {
  const [editing, setEditing] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [sending, setSending] = useState(false);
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

  return (
    <li className="ac-file">
      <div className="ac-file-head">
        <FileCode size={15} aria-hidden="true" />
        <span className="ac-file-name" title={file.name}>{file.name}</span>
        <span className="ac-muted ac-file-meta">{lines} dòng</span>
        <span className="ac-spacer" />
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
            <button
              type="button"
              className="ac-send-chip"
              onClick={() => void submit()}
              disabled={!prompt || busy || sending}
            >
              <Send size={13} /> Gửi yêu cầu
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
