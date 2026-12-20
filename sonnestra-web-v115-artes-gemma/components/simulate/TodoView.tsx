'use client';

import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
} from 'lucide-react';
import type { TodoItem } from '@/lib/simulate/zalo-types';

interface TodoViewProps {
  todos: TodoItem[];
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onOpenNewTodo: () => void;
}

type TodoFilter = 'all' | 'to_do' | 'assigned_by_me' | 'following';

export function TodoView({
  todos,
  onToggleTodo,
  onDeleteTodo,
  onOpenNewTodo,
}: TodoViewProps) {
  const [filter, setFilter] = useState<TodoFilter>('all');

  const filtered = todos.filter((t) =>
    filter === 'all' ? true : t.category === filter
  );

  const tabs: { id: TodoFilter; label: string }[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'to_do', label: 'Cần làm' },
    { id: 'assigned_by_me', label: 'Tôi giao' },
    { id: 'following', label: 'Theo dõi' },
  ];

  return (
    <div className="flex-1 h-full flex flex-col bg-[#eef0f5] dark:bg-slate-950 overflow-hidden">
      <header className="h-[68px] shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 px-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[16.5px] font-semibold text-[#081c36] dark:text-slate-100">
            Zalo To-Do
          </h1>
          <p className="text-[12.5px] text-[#7589a3]">
            Theo dõi và giao việc trực tiếp từ các hội thoại
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewTodo}
          className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Giao việc mới</span>
        </button>
      </header>

      <div className="px-6 pt-4 flex items-center gap-2 border-b border-[#e5e7eb] dark:border-slate-800 bg-white dark:bg-slate-900">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`relative pb-3 px-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
              filter === tab.id
                ? 'text-[#0068ff] dark:text-[#38bdf8]'
                : 'text-[#7589a3] hover:text-[#081c36] dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
            {filter === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0068ff] dark:bg-[#38bdf8] rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 p-10 text-center">
              <p className="text-[14.5px] font-medium text-[#081c36] dark:text-slate-200">
                Chưa có công việc nào trong mục này
              </p>
              <button
                type="button"
                onClick={onOpenNewTodo}
                className="mt-3 px-4 py-2 rounded-md bg-[#0068ff] text-white text-[13px] font-medium"
              >
                Tạo công việc đầu tiên
              </button>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 px-4 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTodo(item.id)}
                    aria-label={
                      item.completed ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'
                    }
                    className="mt-0.5 text-[#0068ff] dark:text-[#38bdf8] shrink-0"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#16a34a]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#94a3b8] hover:text-[#0068ff]" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <div
                      className={`text-[14px] font-medium ${
                        item.completed
                          ? 'line-through text-[#94a3b8]'
                          : 'text-[#081c36] dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[12px] text-[#7589a3] flex-wrap">
                      <span>Thực hiện: {item.assigneeName}</span>
                      {item.conversationName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.conversationName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {item.dueDate}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteTodo(item.id)}
                  title="Xóa công việc"
                  aria-label="Xóa công việc"
                  className="p-1.5 rounded-md text-[#94a3b8] hover:text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
