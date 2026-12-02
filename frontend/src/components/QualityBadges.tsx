import { ShieldCheck, Users, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AuditBadge } from '../types';

export function GradeBadge({ grade, score }: { grade: string; score?: number }) {
  const palette: Record<string, string> = {
    'A+': 'bg-emerald-600 text-white border-emerald-700',
    A: 'bg-emerald-500 text-white border-emerald-600',
    'B+': 'bg-teal-500 text-white border-teal-600',
    B: 'bg-sky-500 text-white border-sky-600',
    C: 'bg-amber-500 text-white border-amber-600',
    D: 'bg-rose-500 text-white border-rose-600',
  };
  const cls = palette[grade] || 'bg-slate-600 text-white border-slate-700';

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold shadow-sm ${cls}`}
    >
      <span className="text-sm leading-none">{grade}</span>
      {typeof score === 'number' && (
        <span className="border-s border-white/30 ps-1.5 font-semibold opacity-95">
          {score.toFixed(1)}
        </span>
      )}
    </div>
  );
}

export function AuditTrustBadge({ badge, confidence }: { badge: AuditBadge; confidence?: number }) {
  const { t } = useLanguage();

  if (badge === 'EXPERT_AUDITED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>{t('expertAudited')}</span>
        {typeof confidence === 'number' && <span className="opacity-80">({confidence}%)</span>}
      </span>
    );
  }

  if (badge === 'COMMUNITY_VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
        <Users className="h-3.5 w-3.5" />
        <span>{t('communityVerified')}</span>
        {typeof confidence === 'number' && <span className="opacity-80">({confidence}%)</span>}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
      <Sparkles className="h-3.5 w-3.5" />
      <span>{t('provisional')}</span>
      {typeof confidence === 'number' && <span className="opacity-80">({confidence}%)</span>}
    </span>
  );
}

export function GapPill({ gap }: { gap: number }) {
  const sign = gap > 0 ? '+' : '';
  const color =
    gap >= 0.25
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : gap >= -0.15
        ? 'bg-slate-100 text-slate-700 ring-slate-200'
        : 'bg-rose-50 text-rose-700 ring-rose-200';

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ring-1 ring-inset ${color}`}
    >
      {sign}
      {gap.toFixed(2)}
    </span>
  );
}

export function PriceTier({ tier }: { tier: number }) {
  return (
    <span dir="ltr" className="text-xs font-bold tracking-tight text-slate-500">
      <span className="text-slate-800">{'$'.repeat(Math.max(1, Math.min(4, tier)))}</span>
      <span className="opacity-30">{'$'.repeat(Math.max(0, 4 - tier))}</span>
    </span>
  );
}
