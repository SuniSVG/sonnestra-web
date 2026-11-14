import React from 'react';

/**
 * Một mục trong trang Cài đặt: tiêu đề và mô tả bên trái, nội dung bên phải.
 * Dùng chung cho mọi mục để cả trang có một nhịp bố cục thống nhất.
 */
export default function SettingsRow({
  id,
  title,
  desc,
  children,
}: {
  id: string;
  title: string;
  desc?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 grid gap-5 py-10 first:pt-0 md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]"
    >
      <div>
        <h2 id={`${id}-title`} className="text-sm font-semibold text-[#F8FAFC]">
          {title}
        </h2>
        {desc && <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{desc}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

/** Danh sách dòng gọn trong một khung viền duy nhất. */
export function SettingsList({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-[#1E293B] overflow-hidden rounded-xl border border-[#1E293B]">{children}</div>;
}

/** Một dòng trong SettingsList: nhãn và mô tả bên trái, hành động bên phải. */
export function SettingsItem({
  label,
  desc,
  action,
  tone,
}: {
  label: string;
  desc?: string;
  action?: React.ReactNode;
  tone?: 'danger';
}) {
  return (
    <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className={`text-sm font-medium ${tone === 'danger' ? 'text-[#F87171]' : 'text-[#F8FAFC]'}`}>{label}</div>
        {desc && <div className="mt-0.5 text-xs text-[#64748B]">{desc}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
