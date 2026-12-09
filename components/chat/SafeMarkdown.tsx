'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

/**
 * Cô lập lỗi render của markdown/KaTeX trong đúng một khối tin nhắn.
 * Nếu lỗi xảy ra, khối hiển thị văn bản thuần thay vì làm sập cả trang (app/error.tsx).
 * Khi nội dung thay đổi (đang stream), boundary tự thử render lại.
 */
class MarkdownBoundary extends React.Component<
  { text: string; fallbackClassName?: string; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('[chat] markdown render failed', error instanceof Error ? error.message : error);
  }

  componentDidUpdate(prev: { text: string }) {
    if (this.state.failed && prev.text !== this.props.text) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return <pre className={`whitespace-pre-wrap break-words font-sans ${this.props.fallbackClassName ?? ''}`}>{this.props.text}</pre>;
    }
    return this.props.children;
  }
}

/** Markdown của câu trả lời: có công thức toán (KaTeX). */
export function SafeMarkdown({ text }: { text: string }) {
  return (
    <MarkdownBoundary text={text}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </MarkdownBoundary>
  );
}

/**
 * Phần suy nghĩ. Khi đang stream, hiển thị văn bản thuần: không parse lại markdown mỗi lần có chữ mới,
 * tránh render dở dang và giảm tải. Khi xong mới render markdown (không KaTeX).
 */
export function ReasoningBody({ text, pending }: { text: string; pending: boolean }) {
  if (pending) {
    return <pre className="whitespace-pre-wrap break-words font-sans text-[13px] italic text-[#94A3B8]">{text}</pre>;
  }
  return (
    <MarkdownBoundary text={text} fallbackClassName="text-[13px] italic text-[#94A3B8]">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </MarkdownBoundary>
  );
}
