import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  ChevronDown,
  GitCompare,
  LayoutGrid,
  Map as MapIcon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useCompare } from '../context/CompareContext';
import type { ServiceDomainMeta, VenueSummary } from '../types';
import SuggestionWorkbench, {
  INITIAL_QUERY_STATE,
  type SuggestionQueryState,
} from '../components/SuggestionWorkbench';
import VenueCard from '../components/VenueCard';
import VenueMap from '../components/VenueMap';

export default function HomePage() {
  const { t, lang } = useLanguage();
  const { compareIds, clearCompare } = useCompare();

  const [domainMeta, setDomainMeta] = useState<ServiceDomainMeta | null>(null);
  const [queryState, setQueryState] = useState<SuggestionQueryState>(INITIAL_QUERY_STATE);
  const [activePreset, setActivePreset] = useState('balanced');
  const [venues, setVenues] = useState<VenueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  useEffect(() => {
    api.getDomainMeta('foodcheck').then(setDomainMeta).catch(console.error);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.suggestVenues({
          domainSlug: 'foodcheck',
          userLat: queryState.userLat,
          userLng: queryState.userLng,
          maxDistanceKm: queryState.maxDistanceKm,
          proximityWeight: queryState.proximityWeight,
          valueWeight: queryState.valueWeight,
          dimensionWeights: queryState.dimensionWeights,
          minOverallScore: queryState.minOverallScore,
          categorySlug: queryState.categorySlug || undefined,
          priceTiers: queryState.priceTiers.length > 0 ? queryState.priceTiers : undefined,
          onlyExpertAudited: queryState.onlyExpertAudited,
          searchQuery: queryState.searchQuery || undefined,
        });
        setVenues(res.items);
      } catch (err) {
        console.error('Suggestion fetch failed:', err);
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [queryState]);

  const topPick = venues[0];

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      {/* Compact Hero Strip with Expandable Scientific Snippet */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-5 text-white shadow-lg sm:px-7 sm:py-6"
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
              <Award className="h-3.5 w-3.5" />
              <span>
                {lang === 'fa'
                  ? 'پایان‌نامه دانشگاه امیرکبیر • ۲۱ مجموعه • ۷ بُعد علمی • ۳ موج حلزونی'
                  : 'AUT M.Sc. Thesis • 21 Venues • 7 Quality Dimensions • 3 Spiral Waves'}
              </span>
            </div>
            <h1 className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              {t('heroTitle')}
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHowItWorks((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>{lang === 'fa' ? 'چگونه کار می‌کند؟' : 'How Scoring Works'}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  showHowItWorks ? 'rotate-180' : ''
                }`}
              />
            </button>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
            >
              <span>{t('readThesis')}</span>
            </Link>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showHowItWorks && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 text-xs text-slate-200 sm:grid-cols-3">
                <div className="flex items-start gap-2.5 rounded-2xl bg-white/5 p-3">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <div className="font-bold text-white">
                      {lang === 'fa' ? 'تحلیل شکاف Gap-5' : 'Gap-5 Fulfillment'}
                    </div>
                    <p className="mt-0.5 text-slate-300">
                      {lang === 'fa'
                        ? 'مقایسه انتظار (E) با ادراک واقعی (P) در ۷ بُعد DINESERV، FAMM و فرهنگ.'
                        : 'Measures Perceived minus Expected quality across 7 SERVQUAL, FAMM & Cultural dimensions.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-2xl bg-white/5 p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <div>
                    <div className="font-bold text-white">
                      {lang === 'fa' ? 'ممیزی خریدار مرموز + بیزی' : 'Mystery Shopper & Bayes'}
                    </div>
                    <p className="mt-0.5 text-slate-300">
                      {lang === 'fa'
                        ? 'وزن ۶۵٪ ممیزی خبرگان و محافظت در برابر نظرات کم‌تعداد با انقباض بیزی.'
                        : '65% expert audit authority paired with Empirical Bayes smoothing for reliable ranks.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-2xl bg-white/5 p-3">
                  <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <div className="font-bold text-white">
                      {lang === 'fa' ? 'مدل حلزونی پویا' : 'Iterative Spiral Waves'}
                    </div>
                    <p className="mt-0.5 text-slate-300">
                      {lang === 'fa'
                        ? 'موج‌های دوره‌ای با ضریب زوال زمانی تا بهبود واقعی رستوران‌ها در رتبه دیده شود.'
                        : 'Recency-weighted audit cycles reward venues that actively fix quality gaps.'}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Simplified Suggestion Workbench */}
      <SuggestionWorkbench
        state={queryState}
        onChange={setQueryState}
        dimensions={domainMeta?.dimensions ?? []}
        categories={domainMeta?.categories ?? []}
        activePreset={activePreset}
        onSelectPreset={setActivePreset}
      />

      {/* Results Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-extrabold text-slate-900">
            {lang === 'fa'
              ? `${venues.length} پیشنهاد کیفی`
              : `${venues.length} Quality Suggestions`}
          </h2>
          {topPick && topPick.suggestion && (
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 sm:inline-block">
              {lang === 'fa'
                ? `برترین تطابق: ${topPick.nameFa} (${topPick.suggestion.matchScore.toFixed(0)}٪)`
                : `Top Match: ${topPick.nameEn} (${topPick.suggestion.matchScore.toFixed(0)}%)`}
            </span>
          )}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>{t('viewGrid')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'map' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>{t('viewMap')}</span>
          </button>
        </div>
      </div>

      {/* Grid or Map */}
      {loading && venues.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : venues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-600">{t('noResults')}</p>
          <button
            type="button"
            onClick={() => {
              setActivePreset('balanced');
              setQueryState(INITIAL_QUERY_STATE);
            }}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            {t('resetFilters')}
          </button>
        </div>
      ) : viewMode === 'map' ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <VenueMap
            venues={venues}
            userLocation={{ lat: queryState.userLat, lng: queryState.userLng }}
            heightClass="h-[540px]"
          />
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((venue, idx) => (
            <VenueCard key={venue.id} venue={venue} index={idx} />
          ))}
        </div>
      )}

      {/* Animated Floating Compare Bar */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed bottom-5 start-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-2xl rtl:translate-x-1/2"
          >
            <GitCompare className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-bold">
              {lang === 'fa'
                ? `${compareIds.length} مجموعه انتخاب شد`
                : `${compareIds.length} venues selected`}
            </span>
            <Link
              to="/compare"
              className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              {t('compareNow')}
            </Link>
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs font-semibold text-slate-400 hover:text-white"
            >
              {lang === 'fa' ? 'پاک کردن' : 'Clear'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
