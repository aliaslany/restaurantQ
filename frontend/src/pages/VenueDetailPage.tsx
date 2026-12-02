import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Lightbulb,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { api, resolveImageUrl } from '../lib/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import type { VenueDetail } from '../types';
import { AuditTrustBadge, GapPill, GradeBadge, PriceTier } from '../components/QualityBadges';
import {
  ExpectationPerceptionRadar,
  GapDivergingChart,
  SpiralWaveTrendChart,
} from '../components/GapCharts';
import VenueMap from '../components/VenueMap';

type DetailTab = 'gap5' | 'spiral' | 'advisor' | 'location';

export default function VenueDetailPage() {
  const { idOrSlug } = useParams();
  const { lang, pick, t, isRtl } = useLanguage();
  const { user, setAuthModalOpen } = useAuth();

  const [venue, setVenue] = useState<VenueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<DetailTab>('gap5');

  const [commentText, setCommentText] = useState('');
  const [visitContext, setVisitContext] = useState('');
  const [commentStatus, setCommentStatus] = useState('');

  useEffect(() => {
    if (!idOrSlug) return;
    setLoading(true);
    api
      .getVenueDetail(idOrSlug)
      .then((data) => {
        setVenue(data);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!venue || !commentText.trim()) return;
    try {
      await api.createComment({
        venueId: venue.id,
        content: commentText.trim(),
        visitContext: visitContext.trim() || undefined,
      });
      setCommentText('');
      setVisitContext('');
      setCommentStatus(
        user.role === 'ADMIN'
          ? lang === 'fa'
            ? 'دیدگاه شما ثبت و منتشر شد.'
            : 'Review published.'
          : lang === 'fa'
            ? 'دیدگاه شما ثبت شد و پس از تایید نمایش داده می‌شود.'
            : 'Review submitted for moderation.'
      );
      const updated = await api.getVenueDetail(venue.slug);
      setVenue(updated);
    } catch (err) {
      setCommentStatus(err instanceof Error ? err.message : 'Failed to post review');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-base font-bold text-rose-600">{error || 'Venue not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-bold text-emerald-700 underline">
          {lang === 'fa' ? 'بازگشت به صفحه اصلی' : 'Back to Discovery'}
        </Link>
      </div>
    );
  }

  const snap = venue.snapshot;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const neshanRouteUrl = `https://neshan.org/maps/routing/car/destination/${venue.latitude},${venue.longitude}`;
  const imgSrc = resolveImageUrl(venue.imageUrl);

  const tabs: Array<{ id: DetailTab; labelFa: string; labelEn: string; icon: typeof BarChart3 }> = [
    { id: 'gap5', labelFa: 'تحلیل رادار و Gap-5', labelEn: 'Gap-5 Radar', icon: BarChart3 },
    { id: 'spiral', labelFa: 'روند حلزونی و ابعاد', labelEn: 'Spiral & Breakdown', icon: TrendingUp },
    { id: 'advisor', labelFa: 'مشاور بهبود و منو', labelEn: 'Owner Advisor & Menu', icon: Lightbulb },
    { id: 'location', labelFa: 'نقشه و دیدگاه‌ها', labelEn: 'Map & Reviews', icon: MapPin },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700"
      >
        <BackArrow className="h-4 w-4" />
        <span>{lang === 'fa' ? 'بازگشت به لیست پیشنهادها' : 'Back to Suggestions'}</span>
      </Link>

      {/* Top Dossier Summary */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative h-60 bg-slate-100 lg:col-span-5 lg:h-auto">
            {imgSrc && (
              <img
                src={imgSrc}
                alt={pick(venue.nameFa, venue.nameEn)}
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute start-4 top-4">
              {snap && <GradeBadge grade={snap.grade} score={snap.overallScore} />}
            </div>
          </div>

          <div className="flex flex-col justify-between p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {pick(venue.category.nameFa, venue.category.nameEn)}
                </span>
                <PriceTier tier={venue.priceTier} />
              </div>

              <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {pick(venue.nameFa, venue.nameEn)}
              </h1>

              {(venue.descriptionFa || venue.descriptionEn) && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {pick(venue.descriptionFa, venue.descriptionEn)}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  {pick(venue.addressFa || venue.districtFa, venue.addressEn || venue.districtEn)}
                </span>
                {venue.openingTime && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-sky-600" />
                    {venue.openingTime} – {venue.closingTime}
                  </span>
                )}
                {venue.phone && (
                  <span className="inline-flex items-center gap-1.5" dir="ltr">
                    <Phone className="h-4 w-4 text-slate-500" />
                    {venue.phone}
                  </span>
                )}
              </div>
            </div>

            {snap && (
              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">{t('qualityScore')}</div>
                  <div className="mt-0.5 text-xl font-extrabold text-emerald-700">
                    {snap.overallScore.toFixed(1)}
                    <span className="text-xs font-medium text-slate-400"> /100</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">{t('gapLabel')}</div>
                  <div className="mt-1">
                    <GapPill gap={snap.overallGap} />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    {lang === 'fa' ? 'خبرگان' : 'Expert'}
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-slate-800">
                    {snap.expertScore ? snap.expertScore.toFixed(1) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    {lang === 'fa' ? 'مشتریان' : 'Customer'}
                  </div>
                  <div className="mt-0.5 text-lg font-extrabold text-slate-800">
                    {snap.customerScore ? snap.customerScore.toFixed(1) : '—'}
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 sm:col-span-4">
                  <AuditTrustBadge badge={snap.auditBadge} confidence={snap.confidenceScore} />
                  <span className="text-xs text-slate-500">
                    {lang === 'fa'
                      ? `${snap.expertSubmissionCount} ممیزی خبرگان • ${snap.customerSubmissionCount} مشتری`
                      : `${snap.expertSubmissionCount} expert • ${snap.customerSubmissionCount} customer`}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                to={`/evaluate/${venue.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>{t('evaluateVenue')}</span>
              </Link>
              <a
                href={neshanRouteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <span>{t('routeNeshan')}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Animated Segmented Tab Bar */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        {tabs.map((tabItem) => {
          const Icon = tabItem.icon;
          const isActive = activeTab === tabItem.id;
          return (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setActiveTab(tabItem.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="detailTabIndicator"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-slate-900"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">
                {lang === 'fa' ? tabItem.labelFa : tabItem.labelEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Animated Tab Panels */}
      <AnimatePresence mode="wait">
        {activeTab === 'gap5' && (
          <motion.section
            key="gap5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">{t('radarTitle')}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {lang === 'fa'
                  ? 'مقایسه انتظار مشتریان (خط‌چین) با ادراک واقعی (سبز)'
                  : 'Customer Expected baseline (dashed) vs. Perceived Reality (emerald)'}
              </p>
              <ExpectationPerceptionRadar dimensionScores={venue.dimensionScores} />
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">{t('gapBarTitle')}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {lang === 'fa'
                  ? 'مقادیر مثبت فراتر از انتظار و مقادیر منفی شکاف کیفی هستند'
                  : 'Positive bars exceed expectations; negative bars pinpoint service gaps'}
              </p>
              <GapDivergingChart dimensionScores={venue.dimensionScores} />
            </div>
          </motion.section>
        )}

        {activeTab === 'spiral' && (
          <motion.section
            key="spiral"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="text-base font-extrabold text-slate-900">
                {lang === 'fa'
                  ? 'جدول تفکیکی ۷ بُعد کیفیت خدمات'
                  : '7-Dimension SERVQUAL / DINESERV Breakdown'}
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 text-start font-bold">
                        {lang === 'fa' ? 'بُعد کیفیت' : 'Dimension'}
                      </th>
                      <th className="py-2.5 text-center font-bold">E</th>
                      <th className="py-2.5 text-center font-bold">P</th>
                      <th className="py-2.5 text-center font-bold">Gap-5</th>
                      <th className="py-2.5 text-end font-bold">
                        {lang === 'fa' ? 'امتیاز' : 'Score'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {venue.dimensionScores.map((ds) => (
                      <tr key={ds.dimensionId} className="hover:bg-slate-50">
                        <td className="py-3">
                          <div className="font-bold text-slate-800">{pick(ds.nameFa, ds.nameEn)}</div>
                          <div className="text-[10px] text-slate-400">{ds.modelOrigin}</div>
                        </td>
                        <td className="py-3 text-center font-medium text-slate-600">
                          {ds.avgExpectation.toFixed(2)}
                        </td>
                        <td className="py-3 text-center font-bold text-slate-800">
                          {ds.avgPerception.toFixed(2)}
                        </td>
                        <td className="py-3 text-center">
                          <GapPill gap={ds.rawGap} />
                        </td>
                        <td className="py-3 text-end font-extrabold text-emerald-700">
                          {ds.normalizedScore.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-base font-extrabold text-slate-900">{t('spiralTrendTitle')}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {lang === 'fa'
                  ? 'پایش پویای مدل حلزونی در موج‌های ارزیابی دوره‌ای'
                  : 'Dynamic periodic progression across iterative evaluation waves'}
              </p>
              <div className="mt-3">
                <SpiralWaveTrendChart waveTrends={venue.waveTrends} />
              </div>
            </div>
          </motion.section>
        )}

        {activeTab === 'advisor' && (
          <motion.section
            key="advisor"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40 p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{t('advisorTitle')}</h2>
                  <p className="text-xs text-slate-500">{t('advisorSubtitle')}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {venue.improvementAdvisor.map((item) => {
                  const badgeStyle =
                    item.priority === 'HIGH'
                      ? 'bg-rose-100 text-rose-700'
                      : item.priority === 'MEDIUM'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700';
                  const priorityText =
                    item.priority === 'HIGH'
                      ? lang === 'fa'
                        ? 'اولویت فوری'
                        : 'High Priority'
                      : item.priority === 'MEDIUM'
                        ? lang === 'fa'
                          ? 'اولویت متوسط'
                          : 'Medium Priority'
                        : lang === 'fa'
                          ? 'نقطه قوت'
                          : 'Strength';

                  return (
                    <div
                      key={item.dimensionCode}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {pick(item.dimensionNameFa, item.dimensionNameEn)}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                          {priorityText}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>Gap-5:</span>
                        <GapPill gap={item.rawGap} />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {pick(item.actionFa, item.actionEn)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {venue.menuItems.length > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-base font-extrabold text-slate-900">{t('menuTitle')}</h2>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {venue.menuItems.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-100 p-3 text-sm"
                    >
                      <div>
                        <span className="font-bold text-slate-800">{pick(m.nameFa, m.nameEn)}</span>
                        {m.isSignature && (
                          <span className="ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            {lang === 'fa' ? 'پیشنهاد سرآشپز' : 'Signature'}
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-emerald-700">
                        {m.priceToman.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US')}{' '}
                        <span className="text-[11px] font-normal text-slate-500">
                          {lang === 'fa' ? 'تومان' : 'IRT'}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'location' && (
          <motion.section
            key="location"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
              <VenueMap venues={[venue]} heightClass="h-80" />
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-extrabold text-slate-900">{t('reviewsTitle')}</h2>
              </div>

              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-bold text-slate-700">{t('writeReview')}</div>
                <input
                  type="text"
                  value={visitContext}
                  onChange={(e) => setVisitContext(e.target.value)}
                  placeholder={
                    lang === 'fa' ? 'نوع مراجعه (مثلاً: ناهار کاری / خانوادگی)' : 'Visit context (e.g. Family dinner)'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
                <textarea
                  rows={3}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    lang === 'fa'
                      ? 'تجربه واقعی خود از کیفیت غذا، سرعت و برخورد پرسنل را بنویسید...'
                      : 'Share your honest experience about service responsiveness, food & atmosphere...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    {user ? t('submitReview') : t('login')}
                  </button>
                  {commentStatus && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {commentStatus}
                    </span>
                  )}
                </div>
              </form>

              <div className="mt-5 space-y-3">
                {venue.comments.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {lang === 'fa' ? 'هنوز دیدگاهی ثبت نشده است.' : 'No verified reviews yet.'}
                  </p>
                ) : (
                  venue.comments.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-slate-100 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-bold text-slate-800">
                          <span>{c.author.fullname}</span>
                          {c.author.role === 'EXPERT' && (
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </div>
                        {c.visitContext && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {c.visitContext}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{c.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
