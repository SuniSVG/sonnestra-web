'use client';

import { useEffect, useState } from 'react';
import { Mic, SendHorizontal, Paperclip } from 'lucide-react';
import ArtesCharacter, { type ArtesPose } from '@/components/artes-chat/chat/ArtesCharacter';

type Turn = { role: 'user' | 'ai'; text: string; code?: string };

/** Hội thoại mẫu. Nội dung cố định, không gửi đi đâu và không lưu gì. */
const SCRIPTS: Turn[][] = [
  [
    { role: 'user', text: 'Viết giúp mình email xin nghỉ phép 2 ngày.' },
    {
      role: 'ai',
      text: 'Kính gửi anh/chị, em xin phép nghỉ 2 ngày, từ thứ Hai đến thứ Ba tuần sau, để giải quyết việc gia đình. Em đã sắp xếp bàn giao công việc đang làm. Trân trọng cảm ơn anh/chị.',
    },
  ],
  [
    { role: 'user', text: 'Sao hàm này lỗi khi danh sách rỗng?' },
    {
      role: 'ai',
      text: 'Hàm đang truy cập items[0] khi danh sách chưa có phần tử. Thêm kiểm tra độ dài trước khi truy cập:',
      code: 'if (items.length === 0) return null;\nconst first = items[0];',
    },
  ],
];

const USER_CHAR_MS = 28;
const AI_CHAR_MS = 14;
const THINKING_MS = 700;
const HOLD_MS = 3200;

/** Chạy một hội thoại: gõ câu hỏi, hiện "đang trả lời", gõ câu trả lời, rồi chờ trước khi lặp lại. */
export default function ChatSimulator() {
  const [done, setDone] = useState<Turn[]>([]);
  const [live, setLive] = useState<{ role: 'user' | 'ai'; text: string } | null>(null);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    // Người dùng bật giảm chuyển động: hiển thị sẵn một hội thoại, không chạy hoạt ảnh.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDone(SCRIPTS[0]);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    const typeText = async (role: 'user' | 'ai', text: string, perChar: number) => {
      setLive({ role, text: '' });
      for (let i = 1; i <= text.length; i++) {
        if (cancelled) return;
        setLive({ role, text: text.slice(0, i) });
        await sleep(perChar);
      }
    };

    const run = async () => {
      let index = 0;
      while (!cancelled) {
        const script = SCRIPTS[index % SCRIPTS.length];
        setDone([]);
        setLive(null);
        await sleep(400);

        for (const turn of script) {
          if (cancelled) return;
          if (turn.role === 'user') {
            await typeText('user', turn.text, USER_CHAR_MS);
            if (cancelled) return;
            setLive(null);
            setDone((prev) => [...prev, turn]);
          } else {
            setThinking(true);
            await sleep(THINKING_MS);
            if (cancelled) return;
            setThinking(false);
            await typeText('ai', turn.text, AI_CHAR_MS);
            if (cancelled) return;
            setLive(null);
            setDone((prev) => [...prev, turn]);
          }
          await sleep(350);
        }

        await sleep(HOLD_MS);
        index += 1;
      }
    };

    run();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Quầng sáng phía sau khung chat */}
      <div
        aria-hidden="true"
        className="absolute -inset-6 rounded-[28px] blur-3xl opacity-50"
        style={{ background: 'radial-gradient(closest-side, rgba(139,92,246,0.55), rgba(34,211,238,0.18), transparent)' }}
      />
      <div
        className="relative overflow-hidden rounded-2xl border border-[#26324D] bg-[#0E1628]/90 backdrop-blur-xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]"
        role="region"
        aria-label="Ví dụ khung trò chuyện Artes Chat"
      >
        {/* Thanh tiêu đề */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1E2A44] bg-[#111B2F]">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F87171]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]/80" />
          </div>
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <ArtesCharacter pose="icon" size={26} />
            <span className="font-semibold text-[#E2E8F0]">Artes 1.0</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
              Trực tuyến
            </span>
          </div>
        </div>

        {/* Nội dung hội thoại */}
        <div className="flex h-[340px] flex-col justify-end gap-3 overflow-hidden px-4 py-4">
          {done.map((turn, i) => (
            <Bubble key={`d-${i}`} role={turn.role} text={turn.text} code={turn.code} />
          ))}
          {live && <Bubble role={live.role} text={live.text} caret />}
          {thinking && (
            <div className="flex items-center gap-2 self-start">
              <Avatar pose="curious" />
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-[#1A2540] px-4 py-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8] animate-bounce [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8] animate-bounce [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8] animate-bounce" />
              </div>
            </div>
          )}
        </div>

        {/* Ô nhập liệu (chỉ minh họa) */}
        <div className="flex items-center gap-2 border-t border-[#1E2A44] bg-[#111B2F] px-3 py-3">
          <button type="button" tabIndex={-1} aria-hidden="true" className="p-2 text-[#64748B]">
            <Paperclip className="h-4 w-4" />
          </button>
          <div className="flex-1 rounded-xl border border-[#26324D] bg-[#0B1220] px-3 py-2 text-sm text-[#64748B]">
            Nhập câu hỏi của bạn…
          </div>
          <span className="p-2 text-[#64748B]" aria-hidden="true">
            <Mic className="h-4 w-4" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF9F1C] text-[#0B1220]" aria-hidden="true">
            <SendHorizontal className="h-4 w-4" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Avatar AI giống ứng dụng thật: ảnh nhân vật Artes 28px, không có nền tròn. */
function Avatar({ pose = 'happy' }: { pose?: ArtesPose }) {
  return (
    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center">
      <ArtesCharacter pose={pose} size={28} />
    </span>
  );
}

function Bubble({
  role,
  text,
  code,
  caret,
}: {
  role: 'user' | 'ai';
  text: string;
  code?: string;
  caret?: boolean;
}) {
  if (role === 'user') {
    return (
      <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-[#8B5CF6] px-4 py-2.5 text-sm leading-relaxed text-white">
        {text}
        {caret && <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-white/80 animate-pulse" />}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 self-start max-w-[92%]">
      <Avatar pose={caret ? 'curious' : 'happy'} />
      <div className="min-w-0 rounded-2xl rounded-bl-sm bg-[#1A2540] px-4 py-2.5 text-sm leading-relaxed text-[#E2E8F0]">
        {text}
        {caret && <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-[#22D3EE] animate-pulse" />}
        {code && (
          <pre className="mt-2 overflow-x-auto rounded-lg border border-[#26324D] bg-[#0B1220] p-3 font-mono text-xs leading-relaxed text-[#A5F3FC]">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </div>
  );
}
