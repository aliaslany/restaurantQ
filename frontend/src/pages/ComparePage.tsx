import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useCompare } from '../context/CompareContext';
import { useLanguage } from '../i18n/LanguageContext';
import type { VenueDetail, VenueSummary } from '../types';
import { AuditTrustBadge, GapPill, GradeBadge, PriceTier } from '../components/QualityBadges';
import { ComparisonRadar } from '../components/GapCharts';

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useCompare();
  const { lang, pick } = useLanguage();

  const [allVenues, setAllVenues] = useState<VenueSummary[]>([]);
  const [comparedVenues, setComparedVenues] = useState<VenueDetail[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getVenues().then(setAllVenues).catch(console.error);
  }, []);

  useEffect(() => {
    if (compareIds.length === 0) {
      setComparedVenues([]);
      return;
    }
    setLoading(true);
    api
      .compareVenues(compareIds)
      .then(setComparedVenues)
      .finally(() => setLoading(false));
  }, [compareIds]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-emerald-600" />
            <h1 className="text-xl font-extrabold text-slate-900">
              {lang === 'fa'
                ? 'مقایسه تطبیقی کیفیت خدمات'
                : 'Side-by-Side Service Quality Comparison'}
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {lang === 'fa'
              ? 'تا ۳ مجموعه را کنار هم در ۷ بُعد علمی SERVQUAL/DINESERV، شکاف Gap-5 و اعتبار آماری مقایسه کنید.'
              : 'Compare up to 3 venues across all 7 SERVQUAL/DINESERV dimensions, Gap-5 scores, and audit trust.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) toggleCompare(Number(e.target.value));
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500"
          >
            <option value="">
              {lang === 'fa' ? '+ افزودن مجموعه به مقایسه' : '+ Add venue to compare'}
            </option>
            {allVenues
              .filter((v) => !compareIds.includes(v.id))
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {pick(v.nameFa, v.nameEn)} ({v.snapshot?.overallScore.toFixed(1) ?? '—'})
                </option>
              ))}
          </select>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{lang === 'fa' ? 'پاکسازی' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {compareIds.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Plus className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            {lang === 'fa'
              ? 'هنوز مجموعه‌ای برای مقایسه انتخاب نشده است'
              : 'No venues selected for comparison yet'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {lang === 'fa'
              ? 'از منوی بالا انتخاب کنید یا از صفحه پیشنهاد هوشمند روی «افزودن به مقایسه» کلیک کنید.'
              : 'Pick from the dropdown above or click Compare on any venue card.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {allVenues.slice(0, 3).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => toggleCompare(v.id)}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
              >
                + {pick(v.nameFa, v.nameEn)}
              </button>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="h-80 animate-pulse rounded-3xl bg-slate-200" />
      ) : (
        <>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa'
                ? 'نمودار رادار تطبیقی ۷ بُعد کیفیت'
                : 'Overlaid 7-Dimension Quality Radar'}
            </h2>
            <ComparisonRadar venues={comparedVenues} />
          </div>

          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="py-3 text-start font-bold text-slate-500">
                    {lang === 'fa' ? 'شاخص مقایسه' : 'Metric'}
                  </th>
                  {comparedVenues.map((v) => (
                    <th key={v.id} className="min-w-[180px] py-3 text-start">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/venues/${v.slug}`}
                          className="text-sm font-extrabold text-slate-900 hover:text-emerald-700"
                        >
                          {pick(v.nameFa, v.nameEn)}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCompare(v.id)}
                          className="text-rose-500 hover:text-rose-700"
                          title="Remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-[11px] font-medium text-slate-400">
                        {pick(v.category.nameFa, v.category.nameEn)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 font-bold text-slate-700">
                    {lang === 'fa' ? 'گرید و امتیاز نهایی' : 'Grade & Overall Score'}
                  </td>
                  {comparedVenues.map((v) => (
                    <td key={v.id} className="py-3">
                      {v.snapshot && (
                        <GradeBadge grade={v.snapshot.grade} score={v.snapshot.overallScore} />
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 font-bold text-slate-700">Gap-5 (P − E)</td>
                  {comparedVenues.map((v) => (
                    <td key={v.id} className="py-3">
                      {v.snapshot && <GapPill gap={v.snapshot.overallGap} />}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 font-bold text-slate-700">
                    {lang === 'fa' ? 'اعتبار و اطمینان' : 'Audit Trust'}
                  </td>
                  {comparedVenues.map((v) => (
                    <td key={v.id} className="py-3">
                      {v.snapshot && (
                        <AuditTrustBadge
                          badge={v.snapshot.auditBadge}
                          confidence={v.snapshot.confidenceScore}
                        />
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 font-bold text-slate-700">
                    {lang === 'fa' ? 'سطح قیمتی' : 'Price Tier'}
                  </td>
                  {comparedVenues.map((v) => (
                    <td key={v.id} className="py-3">
                      <PriceTier tier={v.priceTier} />
                    </td>
                  ))}
                </tr>

                {comparedVenues[0]?.dimensionScores.map((dim) => (
                  <tr key={dim.code} className="hover:bg-slate-50">
                    <td className="py-3 font-bold text-slate-700">
                      {pick(dim.nameFa, dim.nameEn)}
                    </td>
                    {comparedVenues.map((v) => {
                      const d = v.dimensionScores.find((item) => item.code === dim.code);
                      return (
                        <td key={v.id} className="py-3">
                          {d ? (
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-900">
                                {d.normalizedScore.toFixed(1)}
                              </span>
                              <GapPill gap={d.rawGap} />
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
