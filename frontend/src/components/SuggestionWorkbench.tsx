import { useState } from 'react';
import {
  Crosshair,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { QualityDimension, ServiceCategory } from '../types';

export interface SuggestionQueryState {
  searchQuery: string;
  categorySlug: string;
  priceTiers: number[];
  minOverallScore: number;
  maxDistanceKm: number;
  proximityWeight: number;
  valueWeight: number;
  onlyExpertAudited: boolean;
  userLat: number;
  userLng: number;
  usingGps: boolean;
  dimensionWeights: Record<string, number>;
}

export const AUT_ORIGIN = { lat: 35.703733, lng: 51.4122479 };

export const INITIAL_QUERY_STATE: SuggestionQueryState = {
  searchQuery: '',
  categorySlug: '',
  priceTiers: [],
  minOverallScore: 0,
  maxDistanceKm: 15,
  proximityWeight: 1.5,
  valueWeight: 1.0,
  onlyExpertAudited: false,
  userLat: AUT_ORIGIN.lat,
  userLng: AUT_ORIGIN.lng,
  usingGps: false,
  dimensionWeights: {
    TANGIBLES: 3,
    RELIABILITY: 3,
    RESPONSIVENESS: 3,
    ASSURANCE: 3,
    EMPATHY: 3,
    FOOD_QUALITY: 4,
    CULTURAL_FIT: 3,
  },
};

const PERSONA_PRESETS: Array<{
  id: string;
  labelKey: 'presetBalanced' | 'presetFamily' | 'presetQuick' | 'presetFoodie' | 'presetCafe';
  weights: Record<string, number>;
  proximityWeight: number;
  valueWeight: number;
  categorySlug?: string;
}> = [
  {
    id: 'balanced',
    labelKey: 'presetBalanced',
    weights: {
      TANGIBLES: 3,
      RELIABILITY: 3,
      RESPONSIVENESS: 3,
      ASSURANCE: 3,
      EMPATHY: 3,
      FOOD_QUALITY: 4,
      CULTURAL_FIT: 3,
    },
    proximityWeight: 1.5,
    valueWeight: 1.0,
  },
  {
    id: 'family',
    labelKey: 'presetFamily',
    weights: {
      TANGIBLES: 4,
      RELIABILITY: 4,
      RESPONSIVENESS: 3,
      ASSURANCE: 5,
      EMPATHY: 4,
      FOOD_QUALITY: 5,
      CULTURAL_FIT: 5,
    },
    proximityWeight: 1.0,
    valueWeight: 0.5,
  },
  {
    id: 'quick',
    labelKey: 'presetQuick',
    weights: {
      TANGIBLES: 2,
      RELIABILITY: 5,
      RESPONSIVENESS: 5,
      ASSURANCE: 3,
      EMPATHY: 2,
      FOOD_QUALITY: 4,
      CULTURAL_FIT: 2,
    },
    proximityWeight: 4.0,
    valueWeight: 4.0,
  },
  {
    id: 'foodie',
    labelKey: 'presetFoodie',
    weights: {
      TANGIBLES: 3,
      RELIABILITY: 4,
      RESPONSIVENESS: 3,
      ASSURANCE: 4,
      EMPATHY: 3,
      FOOD_QUALITY: 5,
      CULTURAL_FIT: 3,
    },
    proximityWeight: 0.5,
    valueWeight: 0.5,
  },
  {
    id: 'cafe',
    labelKey: 'presetCafe',
    weights: {
      TANGIBLES: 5,
      RELIABILITY: 3,
      RESPONSIVENESS: 3,
      ASSURANCE: 4,
      EMPATHY: 5,
      FOOD_QUALITY: 4,
      CULTURAL_FIT: 4,
    },
    proximityWeight: 2.0,
    valueWeight: 1.5,
    categorySlug: 'cafe',
  },
];

interface Props {
  state: SuggestionQueryState;
  onChange: (next: SuggestionQueryState) => void;
  dimensions: QualityDimension[];
  categories: ServiceCategory[];
  activePreset: string;
  onSelectPreset: (id: string) => void;
}

export default function SuggestionWorkbench({
  state,
  onChange,
  dimensions,
  categories,
  activePreset,
  onSelectPreset,
}: Props) {
  const { t, pick, lang } = useLanguage();
  const [showSliders, setShowSliders] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);

  const applyPreset = (presetId: string) => {
    const preset = PERSONA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onSelectPreset(presetId);
    onChange({
      ...state,
      categorySlug: preset.categorySlug ?? '',
      proximityWeight: preset.proximityWeight,
      valueWeight: preset.valueWeight,
      dimensionWeights: { ...preset.weights },
    });
  };

  const requestGps = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          ...state,
          userLat: pos.coords.latitude,
          userLng: pos.coords.longitude,
          usingGps: true,
        });
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
      },
      { timeout: 6000 }
    );
  };

  const togglePriceTier = (tier: number) => {
    const exists = state.priceTiers.includes(tier);
    onChange({
      ...state,
      priceTiers: exists
        ? state.priceTiers.filter((p) => p !== tier)
        : [...state.priceTiers, tier],
    });
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">{t('workbenchTitle')}</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{t('workbenchSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSliders((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {lang === 'fa'
                ? showSliders
                  ? 'بستن وزن‌دهی ابعاد'
                  : 'تنظیم وزن ابعاد کیفیت'
                : showSliders
                  ? 'Hide Dimension Weights'
                  : 'Tune Quality Weights'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectPreset('balanced');
              onChange(INITIAL_QUERY_STATE);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('resetFilters')}</span>
          </button>
        </div>
      </div>

      {/* Persona Presets */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-500">{t('presetsLabel')}</span>
        {PERSONA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              activePreset === p.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {t(p.labelKey)}
          </button>
        ))}
      </div>

      {/* Search & Primary Filters */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={state.searchQuery}
            onChange={(e) => onChange({ ...state, searchQuery: e.target.value })}
            placeholder={t('searchPlaceholder')}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pe-3 ps-9 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={state.categorySlug}
            onChange={(e) => onChange({ ...state, categorySlug: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-emerald-500 focus:bg-white"
          >
            <option value="">{t('allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {pick(cat.nameFa, cat.nameEn)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 md:col-span-2">
          {[1, 2, 3, 4].map((tier) => {
            const active = state.priceTiers.includes(tier);
            return (
              <button
                key={tier}
                type="button"
                onClick={() => togglePriceTier(tier)}
                className={`flex-1 rounded-xl border py-2 text-xs font-bold transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {'$'.repeat(tier)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <button
            type="button"
            onClick={requestGps}
            disabled={gpsLoading}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              state.usingGps
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>{state.usingGps ? 'GPS ✓' : t('useGps')}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChange({ ...state, onlyExpertAudited: !state.onlyExpertAudited })
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              state.onlyExpertAudited
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
            title={t('onlyExpert')}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{t('expertAudited')}</span>
          </button>
        </div>
      </div>

      {/* Dimension Priority Sliders */}
      {showSliders && (
        <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dimensions.map((dim) => {
              const val = state.dimensionWeights[dim.code] ?? 3;
              return (
                <div key={dim.id} className="rounded-xl bg-white p-3 shadow-xs ring-1 ring-slate-200/70">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      {pick(dim.nameFa, dim.nameEn)}
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-700">
                      {val} / 5
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                    {dim.modelOrigin}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={val}
                    onChange={(e) => {
                      onSelectPreset('custom');
                      onChange({
                        ...state,
                        dimensionWeights: {
                          ...state.dimensionWeights,
                          [dim.code]: Number(e.target.value),
                        },
                      });
                    }}
                    className="mt-2 h-1.5 w-full cursor-pointer accent-emerald-600"
                  />
                </div>
              );
            })}

            {/* Spatial & Threshold controls */}
            <div className="rounded-xl bg-white p-3 shadow-xs ring-1 ring-slate-200/70">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{t('proximityWeightLabel')}</span>
                <span className="rounded bg-sky-50 px-1.5 py-0.5 font-extrabold text-sky-700">
                  {state.proximityWeight.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={state.proximityWeight}
                onChange={(e) =>
                  onChange({ ...state, proximityWeight: Number(e.target.value) })
                }
                className="mt-3 h-1.5 w-full cursor-pointer accent-sky-600"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{t('maxDistanceLabel')}:</span>
                <span className="font-bold text-slate-700">{state.maxDistanceKm} km</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={state.maxDistanceKm}
                onChange={(e) =>
                  onChange({ ...state, maxDistanceKm: Number(e.target.value) })
                }
                className="mt-1 h-1.5 w-full cursor-pointer accent-sky-600"
              />
            </div>

            <div className="rounded-xl bg-white p-3 shadow-xs ring-1 ring-slate-200/70">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{t('valueWeightLabel')}</span>
                <span className="rounded bg-amber-50 px-1.5 py-0.5 font-extrabold text-amber-700">
                  {state.valueWeight.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={state.valueWeight}
                onChange={(e) =>
                  onChange({ ...state, valueWeight: Number(e.target.value) })
                }
                className="mt-3 h-1.5 w-full cursor-pointer accent-amber-500"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>{t('minScoreLabel')}:</span>
                <span className="font-bold text-slate-700">{state.minOverallScore}</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={5}
                value={state.minOverallScore}
                onChange={(e) =>
                  onChange({ ...state, minOverallScore: Number(e.target.value) })
                }
                className="mt-1 h-1.5 w-full cursor-pointer accent-emerald-600"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
