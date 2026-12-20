'use client';

import { useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

/**
 * Render markdown của Artes. KHÔNG bật rehype-raw: HTML thô trong câu trả lời
 * bị hiển thị như chữ, không chạy được.
 */

function CodeBlock({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  return (
    <div className="ac-codeblock">
      <button
        type="button"
        className="ac-codeblock-copy"
        onClick={async () => {
          const text = ref.current?.textContent ?? '';
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* trình duyệt không cho ghi clipboard */
          }
        }}
      >
        {copied ? 'Đã chép' : 'Sao chép'}
      </button>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}

const components: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="ac-link">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="ac-table-wrap">
      <table>{children}</table>
    </div>
  ),
};

export default function ArtesMarkdown({ text }: { text: string }) {
  return (
    <div className="ac-md">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
