import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { ArrowRight, CalendarClock, Clock3, Infinity as InfinityIcon, Layers, RefreshCw, Sparkles } from 'lucide-react';
import { ProgressBar } from '@/components/tokens/ProgressBar';
import type { TokenBreakdown } from '@/lib/tokens/types';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';
import type { Locale } from '@/lib/i18n/config';

function Tile({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-[#26324D] bg-[#0B1220]/50 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#94A3B8]">{label}</span>
        <Icon className={`w-4 h-4 ${tone}`} />
      </div>
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-[11px] text-[#64748B]">{hint}</div>
    </div>
  );
}

/** Tổng quan gói và token trên trang hồ sơ. */
export default function PlanOverview({ breakdown }: { breakdown: TokenBreakdown | null }) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const nf = (n: number) => n.toLocaleString(pick(locale, { en: 'en-US', vi: 'vi-VN' }));
  const loc = pick(locale, { en: 'en-US', vi: 'vi-VN' });
  if (!breakdown) {
    return <div className="glass rounded-3xl h-64 animate-pulse" aria-hidden="true" />;
  }

  const plan = breakdown.plan;

  if (!plan) {
    return (
      <section id="goi-token" className="glass rounded-3xl p-6 sm:p-8 scroll-mt-24">
        <Header active={false} locale={locale} />
        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div className="space-y-2">
            <p className="text-sm text-[#CBD5E1]">
              {v(
                'Bạn chưa có gói thành viên. Gói cấp token chính khi đăng ký và hồi thêm token mỗi ngày trong 30 ngày.',
                'You do not have a membership plan yet. Plans grant main tokens at sign-up and regenerate tokens daily for 30 days.'
              )}
            </p>
            <p className="text-xs text-[#64748B]">
              {v('Token nạp thêm của bạn:', 'Your top-up tokens:')} <span className="text-[#F8FAFC] font-semibold">{nf(breakdown.permanent)}</span> {v('(không hết hạn)', '(never expire)')}
            </p>
          </div>
          <Link href="/pricing#goi-thanh-vien" className="btn-primary btn-sm justify-center">
            <Sparkles className="w-4 h-4" /> {v('Xem gói thành viên', 'View membership plans')}
          </Link>
        </div>
      </section>
    );
  }

  const used = Math.max(0, plan.period_granted - plan.period_remaining);
  const expires = new Date(plan.expires_at).toLocaleDateString(loc);
  const nextAt = new Date(plan.next_regen_at).toLocaleString(loc, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <section id="goi-token" className="glass rounded-3xl p-6 sm:p-8 scroll-mt-24 space-y-6">
      <Header active locale={locale} />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="rounded-2xl border border-[#34D399]/30 bg-[#0B1220]/50 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#94A3B8]">{v('Gói hiện tại', 'Current plan')}</p>
              <h3 className="text-xl font-bold">{plan.name}</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-[#34D399]/10 text-[#34D399] px-2.5 py-1 rounded-full">
              {v('Đang hoạt động', 'Active')}
            </span>
          </div>

          <ProgressBar
            value={plan.days_left}
            max={plan.period_days}
            tone="emerald"
            label={
              pick(locale, { en: `${plan.days_left} / ${plan.period_days} days left · expires ${expires}`, vi: `Còn ${plan.days_left} / ${plan.period_days} ngày · hết hạn ${expires}` })
            }
          />

          <ProgressBar
            value={plan.period_remaining}
            max={plan.planned_total}
            tone="amber"
            label={
              pick(locale, { en: `Plan tokens left ${nf(plan.period_remaining)} / ${nf(plan.planned_total)}`, vi: `Token gói còn ${nf(plan.period_remaining)} / ${nf(plan.planned_total)}` })
            }
          />

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#121B2E] border border-[#26324D] p-3">
              <dt className="text-[#94A3B8]">{v('Đã dùng kỳ này', 'Used this period')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">{nf(used)} {v('token', 'tokens')}</dd>
            </div>
            <div className="rounded-xl bg-[#121B2E] border border-[#26324D] p-3">
              <dt className="text-[#94A3B8]">{v('Tương đương video 5s', 'Equivalent to 5s videos')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">
                {nf(Math.floor(plan.period_remaining / 10))} {v('video', 'videos')}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/pricing#goi-thanh-vien" className="btn-secondary btn-sm">
              {v('Gia hạn hoặc đổi gói', 'Renew or change plan')} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 content-start">
          <Tile
            icon={InfinityIcon}
            label={v('Token nạp thêm', 'Top-up tokens')}
            value={nf(breakdown.permanent)}
            hint={v('Không hết hạn', 'Never expires')}
            tone="text-[#60A5FA]"
          />
          <Tile
            icon={RefreshCw}
            label={v('Hồi hôm nay', 'Regenerated today')}
            value={`+${nf(plan.regen_today)}`}
            hint={pick(locale, { en: `+${nf(plan.daily)} tokens per day`, vi: `Mỗi ngày +${nf(plan.daily)} token` })}
            tone="text-[#34D399]"
          />
          <Tile
            icon={Layers}
            label={v('Hồi trong kỳ', 'Regenerated this period')}
            value={nf(plan.regen_period_total)}
            hint={pick(locale, { en: `Up to ${nf(plan.daily * plan.period_days)} tokens`, vi: `Tối đa ${nf(plan.daily * plan.period_days)} token` })}
            tone="text-[#FF9F1C]"
          />
          <Tile
            icon={Clock3}
            label={v('Lần hồi tiếp theo', 'Next regeneration')}
            value={nextAt}
            hint={v('Giờ Hà Nội, cộng thêm mỗi ngày', 'Hanoi time, added every day')}
            tone="text-[#A78BFA]"
          />
        </div>
      </div>
    </section>
  );
}

function Header({ active, locale }: { active: boolean; locale: Locale }) {
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-[#34D399]/10 text-[#34D399] flex items-center justify-center shrink-0">
        <CalendarClock className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-lg font-bold">{v('Gói & Token', 'Plan & Tokens')}</h2>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          {active
            ? v('Token gói hết hạn cùng kỳ. Token nạp thêm không hết hạn.', 'Plan tokens expire with the period. Top-up tokens never expire.')
            : v('Theo dõi gói thành viên và số token có thể dùng.', 'Track your membership plan and the tokens you can use.')}
        </p>
      </div>
    </div>
  );
}
