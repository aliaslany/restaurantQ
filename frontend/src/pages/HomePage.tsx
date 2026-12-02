import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  GitCompare,
  LayoutGrid,
  Map as MapIcon,
  Sparkles,
  TrendingUp,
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
    }, 180);

    return () => clearTimeout(timer);
  }, [queryState]);

  const topPick = venues[0];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 text-white shadow-xl sm:p-10">
        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <Award className="h-3.5 w-3.5" />
              <span>{t('heroBadge')}</span>
            </div>
            <h1 className="mt-4 text-2xl font-extrabold leading-tight sm:text-4xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t('heroSubtitle')}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#workbench"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t('exploreNow')}</span>
              </a>
              <Link
                to="/methodology"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <TrendingUp className="h-4 w-4" />
                <span>{t('readThesis')}</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-extrabold text-emerald-400">21</div>
              <div className="mt-1 text-xs text-slate-300">{t('statVenues')}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-extrabold text-emerald-400">
                {domainMeta?.dimensions.length ?? 7}
              </div>
              <div className="mt-1 text-xs text-slate-300">{t('statDimensions')}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-extrabold text-sky-400">
                {domainMeta?.waves.length ?? 3}
              </div>
              <div className="mt-1 text-xs text-slate-300">{t('statWaves')}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-extrabold text-amber-400">40</div>
              <div className="mt-1 text-xs text-slate-300">{t('statQuestions')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Suggestion Workbench */}
      <div id="workbench">
        <SuggestionWorkbench
          state={queryState}
          onChange={setQueryState}
          dimensions={domainMeta?.dimensions ?? []}
          categories={domainMeta?.categories ?? []}
          activePreset={activePreset}
          onSelectPreset={setActivePreset}
        />
      </div>

      {/* Results Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">
            {lang === 'fa'
              ? `نتایج رتبه‌بندی هوشمند (${venues.length} مجموعه)`
              : `Ranked Quality Suggestions (${venues.length} venues)`}
          </h3>
          {topPick && topPick.suggestion && (
            <p className="text-xs text-slate-500">
              {lang === 'fa'
                ? `برترین تطابق فعلی: ${topPick.nameFa} با ${topPick.suggestion.matchScore.toFixed(0)}٪ انطباق`
                : `Top match: ${topPick.nameEn} (${topPick.suggestion.matchScore.toFixed(0)}% match)`}
            </p>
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
            <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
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
        <VenueMap
          venues={venues}
          userLocation={{ lat: queryState.userLat, lng: queryState.userLng }}
          heightClass="h-[560px]"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((venue) => (
            <VenueCard key={venue.id} venue={venue} />
          ))}
        </div>
      )}

      {/* Floating Compare Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-5 start-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-2xl rtl:translate-x-1/2">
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
        </div>
      )}
    </div>
  );
}
