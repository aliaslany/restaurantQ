import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  GitCompare,
  MapPin,
  Navigation,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useCompare } from '../context/CompareContext';
import { resolveImageUrl } from '../lib/api';
import type { VenueSummary } from '../types';
import { AuditTrustBadge, GapPill, GradeBadge, PriceTier } from './QualityBadges';

export default function VenueCard({
  venue,
  index = 0,
}: {
  venue: VenueSummary;
  index?: number;
}) {
  const { lang, pick, t } = useLanguage();
  const { isCompared, toggleCompare } = useCompare();
  const [expanded, setExpanded] = useState(false);

  const compared = isCompared(venue.id);
  const snap = venue.snapshot;
  const suggestion = venue.suggestion;
  const reasons = lang === 'fa' ? suggestion?.reasonsFa : suggestion?.reasonsEn;
  const warnings = lang === 'fa' ? suggestion?.warningsFa : suggestion?.warningsEn;
  const imgSrc = resolveImageUrl(venue.imageUrl);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.24) }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-shadow duration-200 hover:border-emerald-300 hover:shadow-lg"
    >
      <Link to={`/venues/${venue.slug}`} className="relative block h-44 w-full overflow-hidden bg-slate-100">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={pick(venue.nameFa, venue.nameEn)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            {pick(venue.nameFa, venue.nameEn)}
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          {snap && <GradeBadge grade={snap.grade} score={snap.overallScore} />}
          {suggestion && (
            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-emerald-400" />
              <span>{suggestion.matchScore.toFixed(0)}%</span>
            </div>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent px-3 pb-2.5 pt-7">
          <span className="rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-bold text-slate-800">
            {pick(venue.category.nameFa, venue.category.nameEn)}
          </span>
          {suggestion?.distanceKm !== null && suggestion?.distanceKm !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white">
              <Navigation className="h-3 w-3 text-emerald-300" />
              {suggestion.distanceKm.toFixed(1)} {t('kmAway')}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/venues/${venue.slug}`}
            className="truncate text-base font-extrabold text-slate-900 transition hover:text-emerald-700"
          >
            {pick(venue.nameFa, venue.nameEn)}
          </Link>
          <PriceTier tier={venue.priceTier} />
        </div>

        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            {pick(venue.districtFa || venue.cityFa, venue.districtEn || venue.cityEn)}
          </span>
        </div>

        {snap && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-2">
            <AuditTrustBadge badge={snap.auditBadge} />
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-500">Gap-5:</span>
              <GapPill gap={snap.overallGap} />
            </div>
          </div>
        )}

        {/* Expandable Animated Snippet for Match Reasons */}
        <AnimatePresence initial={false}>
          {expanded && (reasons?.length || warnings?.length) ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
                {reasons?.slice(0, 2).map((reason, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{reason}</span>
                  </div>
                ))}
                {warnings?.slice(0, 1).map((warning, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-amber-800">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>{warning}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="mt-auto flex items-center gap-1.5 pt-3.5">
          <Link
            to={`/venues/${venue.slug}`}
            className="flex-1 rounded-xl bg-slate-900 px-3 py-2 text-center text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            {t('viewDossier')}
          </Link>

          {(reasons?.length || warnings?.length) ? (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                expanded
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title={lang === 'fa' ? 'چرا پیشنهاد شد؟' : 'Why recommended?'}
            >
              <span>{lang === 'fa' ? 'خلاصه' : 'Why?'}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  expanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => toggleCompare(venue.id)}
            className={`inline-flex items-center justify-center rounded-xl border p-2 text-xs font-bold transition ${
              compared
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title={compared ? t('inCompare') : t('addToCompare')}
            aria-label={t('addToCompare')}
          >
            <GitCompare className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
