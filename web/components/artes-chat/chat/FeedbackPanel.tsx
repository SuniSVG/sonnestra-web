'use client';

import { useState } from 'react';
import { FEEDBACK_REASONS, FEEDBACK_REASON_LABELS, type FeedbackDTO, type FeedbackReason } from '@/lib/artes-chat/types';

export interface FeedbackDetails {
  reasons: FeedbackReason[];
  comment: string;
  correctedText: string | null;
}

interface Props {
  initial?: FeedbackDTO;
  onSubmit: (details: FeedbackDetails) => void;
  onClear?: () => void;
  onCancel: () => void;
}

/** Khung phản hồi khi không thích: lý do, ghi chú, và câu trả lời mong muốn (dữ liệu huấn luyện). */
export default function FeedbackPanel({ initial, onSubmit, onClear, onCancel }: Props) {
  const [reasons, setReasons] = useState<FeedbackReason[]>(initial?.reasons ?? []);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [corrected, setCorrected] = useState(initial?.correctedText ?? '');

  const toggle = (r: FeedbackReason) =>
    setReasons((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));

  return (
    <div className="ac-fb-panel" role="group" aria-label="Chi tiết phản hồi">
      <p className="ac-fb-title">Câu trả lời này chưa tốt ở điểm nào?</p>
      <div className="ac-fb-reasons">
        {FEEDBACK_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            className={`ac-chip${reasons.includes(r) ? ' ac-chip-on' : ''}`}
            aria-pressed={reasons.includes(r)}
            onClick={() => toggle(r)}
          >
            {FEEDBACK_REASON_LABELS[r]}
          </button>
        ))}
      </div>
      <label className="ac-fb-label">
        <span>Ghi chú</span>
        <textarea rows={2} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <label className="ac-fb-label">
        <span>Câu trả lời bạn mong muốn (không bắt buộc)</span>
        <textarea rows={4} maxLength={20000} value={corrected} onChange={(e) => setCorrected(e.target.value)} />
      </label>
      <div className="ac-fb-actions">
        {onClear && (
          <button type="button" className="ac-chip" onClick={onClear}>Bỏ đánh giá</button>
        )}
        <span className="ac-spacer" />
        <button type="button" className="ac-chip" onClick={onCancel}>Hủy</button>
        <button
          type="button"
          className="ac-send-chip"
          onClick={() => onSubmit({ reasons, comment: comment.trim(), correctedText: corrected.trim() || null })}
        >
          Gửi phản hồi
        </button>
      </div>
    </div>
  );
}
