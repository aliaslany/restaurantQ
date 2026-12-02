import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import type { DemographicProfile, QuestionItem, VenueSummary } from '../types';
import { GapPill } from '../components/QualityBadges';

export default function EvaluatePage() {
  const { venueId: paramVenueId } = useParams();
  const { lang, pick } = useLanguage();
  const { user, setAuthModalOpen } = useAuth();

  const [venues, setVenues] = useState<VenueSummary[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<number>(
    paramVenueId ? Number(paramVenueId) : 0
  );
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [phase, setPhase] = useState<'PAIRED' | 'EXPECTATION' | 'PERCEPTION'>('PAIRED');
  const [scores, setScores] = useState<Record<number, { exp?: number; perc?: number }>>({});
  const [visitOccasion, setVisitOccasion] = useState<
    'QUICK_MEAL' | 'FAMILY' | 'BUSINESS' | 'HANGOUT' | 'CULTURAL_HALAL'
  >('HANGOUT');
  const [notes, setNotes] = useState('');
  const [demo, setDemo] = useState<DemographicProfile>({
    gender: 'UNSPECIFIED',
    ageGroup: 'AGE_25_34',
    educationLevel: 'BACHELOR',
    diningFrequency: 'OCCASIONAL',
    culturalSensitivity: 3,
  });

  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; autoApproved: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getVenues().then((list) => {
      setVenues(list);
      if (!selectedVenueId && list.length > 0) {
        setSelectedVenueId(list[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (user?.demographicProfile) {
      setDemo((prev) => ({ ...prev, ...user.demographicProfile }));
      if (user.demographicProfile.preferredOccasion) {
        setVisitOccasion(user.demographicProfile.preferredOccasion);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!selectedVenueId) return;
    const audience = user?.role === 'EXPERT' || user?.role === 'ADMIN' ? 'EXPERT' : 'CUSTOMER';
    api.getDomainQuestions('foodcheck', selectedVenueId, audience).then((qs) => {
      setQuestions(qs);
      setScores({});
    });
  }, [selectedVenueId, user?.role]);

  const groupedQuestions = useMemo(() => {
    const groups = new Map<
      number,
      { dimension: QuestionItem['dimension']; items: QuestionItem[] }
    >();
    for (const q of questions) {
      if (!groups.has(q.dimension.id)) {
        groups.set(q.dimension.id, { dimension: q.dimension, items: [] });
      }
      groups.get(q.dimension.id)!.items.push(q);
    }
    return Array.from(groups.values());
  }, [questions]);

  const setScore = (qId: number, kind: 'exp' | 'perc', val: number) => {
    setScores((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], [kind]: val },
    }));
  };

  const liveGapPreview = useMemo(() => {
    const pairs = Object.values(scores).filter(
      (s) => typeof s.exp === 'number' && typeof s.perc === 'number'
    );
    if (pairs.length === 0) return null;
    const sum = pairs.reduce((acc, p) => acc + (p.perc! - p.exp!), 0);
    return sum / pairs.length;
  }, [scores]);

  const answeredCount = Object.values(scores).filter((s) => {
    if (phase === 'PAIRED') return typeof s.exp === 'number' && typeof s.perc === 'number';
    if (phase === 'EXPECTATION') return typeof s.exp === 'number';
    return typeof s.perc === 'number';
  }).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    const answers = questions
      .map((q) => {
        const entry = scores[q.id];
        if (!entry) return null;
        if (phase === 'PAIRED' && entry.exp && entry.perc) {
          return { questionId: q.id, expectationScore: entry.exp, perceptionScore: entry.perc };
        }
        if (phase === 'EXPECTATION' && entry.exp) {
          return { questionId: q.id, expectationScore: entry.exp };
        }
        if (phase === 'PERCEPTION' && entry.perc) {
          return { questionId: q.id, perceptionScore: entry.perc };
        }
        return null;
      })
      .filter(Boolean);

    if (answers.length === 0) {
      setError(
        lang === 'fa'
          ? 'لطفاً حداقل به چند شاخص پاسخ دهید.'
          : 'Please answer at least one quality item.'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitEvaluation({
        venueId: selectedVenueId,
        phase,
        visitOccasion,
        notesFa: notes || undefined,
        demographicSnapshot: demo,
        answers,
      });

      setResultMsg({
        autoApproved: res.autoApproved,
        text: res.autoApproved
          ? lang === 'fa'
            ? 'ارزیابی ثبت و شاخص‌های کیفی رستوران بلافاصله بازمحاسبه شدند.'
            : 'Evaluation approved and venue quality snapshot recalculated immediately.'
          : lang === 'fa'
            ? 'ارزیابی شما در موج فعال ثبت شد و پس از تایید کمیته کیفیت در امتیاز نهایی اعمال می‌شود.'
            : 'Evaluation recorded in the active Spiral Wave and queued for Quality Committee approval.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (resultMsg) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">
            {lang === 'fa' ? 'ارزیابی با موفقیت ثبت شد' : 'Evaluation Submitted'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{resultMsg.text}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={`/venues/${selectedVenueId}`}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              {lang === 'fa' ? 'مشاهده پرونده رستوران' : 'View Venue Dossier'}
            </Link>
            <button
              type="button"
              onClick={() => {
                setResultMsg(null);
                setScores({});
              }}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {lang === 'fa' ? 'ارزیابی جدید' : 'Submit Another'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {user?.role === 'EXPERT' || user?.role === 'ADMIN' ? (
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              ) : (
                <ClipboardCheck className="h-5 w-5 text-emerald-600" />
              )}
              <h1 className="text-xl font-extrabold text-slate-900">
                {user?.role === 'EXPERT' || user?.role === 'ADMIN'
                  ? lang === 'fa'
                    ? 'پورتال ممیزی خریدار مرموز (Mystery Shopper)'
                    : 'Expert Mystery-Shopper Audit Portal'
                  : lang === 'fa'
                    ? 'ارزیابی علمی کیفیت خدمات (DINESERV + FAMM + فرهنگ)'
                    : 'Guided SERVQUAL / DINESERV Quality Assessment'}
              </h1>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'fa'
                ? 'امتیازدهی از ۱ (کاملاً مخالف / ضعیف) تا ۵ (کاملاً موافق / عالی). ثبت همزمان انتظار و ادراک، شکاف Gap-5 واقعی را محاسبه می‌کند.'
                : 'Rate items from 1 (Strongly Disagree) to 5 (Strongly Agree). Paired mode measures exact Gap-5 (Perceived − Expected).'}
            </p>
          </div>

          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <UserCheck className="h-4 w-4" />
              <span>{lang === 'fa' ? 'برای ثبت نهایی وارد شوید' : 'Sign In to Submit'}</span>
            </button>
          )}
        </div>

        {/* Venue & Mode Selection */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'fa' ? 'انتخاب مجموعه غذایی' : 'Select Venue'}
            </label>
            <select
              value={selectedVenueId}
              onChange={(e) => setSelectedVenueId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-500"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {pick(v.nameFa, v.nameEn)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'fa' ? 'نوع پرسشنامه (فاز حلزونی)' : 'Assessment Mode'}
            </label>
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value as 'PAIRED' | 'EXPECTATION' | 'PERCEPTION')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-500"
            >
              <option value="PAIRED">
                {lang === 'fa' ? 'تطبیقی کامل (انتظار + ادراک همزمان)' : 'Paired (Expected + Perceived)'}
              </option>
              <option value="EXPECTATION">
                {lang === 'fa' ? 'انتظار پیش از مراجعه (Expectation)' : 'Pre-Visit Expectation Only'}
              </option>
              <option value="PERCEPTION">
                {lang === 'fa' ? 'ادراک پس از مراجعه (Perception)' : 'Post-Visit Perception Only'}
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === 'fa' ? 'هدف مراجعه' : 'Visit Occasion'}
            </label>
            <select
              value={visitOccasion}
              onChange={(e) =>
                setVisitOccasion(
                  e.target.value as
                    | 'QUICK_MEAL'
                    | 'FAMILY'
                    | 'BUSINESS'
                    | 'HANGOUT'
                    | 'CULTURAL_HALAL'
                )
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-500"
            >
              <option value="HANGOUT">{lang === 'fa' ? 'دورهمی / کافه' : 'Hangout / Cafe'}</option>
              <option value="FAMILY">{lang === 'fa' ? 'خانوادگی' : 'Family Dining'}</option>
              <option value="QUICK_MEAL">{lang === 'fa' ? 'وعده سریع' : 'Quick Meal'}</option>
              <option value="BUSINESS">{lang === 'fa' ? 'قرار کاری' : 'Business Meeting'}</option>
              <option value="CULTURAL_HALAL">{lang === 'fa' ? 'تناسب فرهنگی و سنتی' : 'Cultural / Traditional'}</option>
            </select>
          </div>
        </div>

        {/* Socio-demographic context */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              {lang === 'fa' ? 'گروه سنی' : 'Age Group'}
            </label>
            <select
              value={demo.ageGroup}
              onChange={(e) =>
                setDemo((d) => ({ ...d, ageGroup: e.target.value as DemographicProfile['ageGroup'] }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="AGE_18_24">18–24</option>
              <option value="AGE_25_34">25–34</option>
              <option value="AGE_35_44">35–44</option>
              <option value="AGE_45_PLUS">45+</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              {lang === 'fa' ? 'تحصیلات' : 'Education'}
            </label>
            <select
              value={demo.educationLevel}
              onChange={(e) =>
                setDemo((d) => ({
                  ...d,
                  educationLevel: e.target.value as DemographicProfile['educationLevel'],
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="HIGH_SCHOOL">{lang === 'fa' ? 'دیپلم' : 'High School'}</option>
              <option value="BACHELOR">{lang === 'fa' ? 'کارشناسی' : 'Bachelor'}</option>
              <option value="MASTER_PHD">{lang === 'fa' ? 'ارشد / دکتری' : 'M.Sc. / Ph.D.'}</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              {lang === 'fa' ? 'تکرار مراجعه' : 'Frequency'}
            </label>
            <select
              value={demo.diningFrequency}
              onChange={(e) =>
                setDemo((d) => ({
                  ...d,
                  diningFrequency: e.target.value as DemographicProfile['diningFrequency'],
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="FIRST_TIME">{lang === 'fa' ? 'بار اول' : 'First Visit'}</option>
              <option value="OCCASIONAL">{lang === 'fa' ? 'گاهی' : 'Occasional'}</option>
              <option value="REGULAR">{lang === 'fa' ? 'مشتری ثابت' : 'Regular'}</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              {lang === 'fa' ? 'حساسیت فرهنگی (۱-۵)' : 'Cultural Sensitivity'}
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={demo.culturalSensitivity ?? 3}
              onChange={(e) =>
                setDemo((d) => ({ ...d, culturalSensitivity: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Questions Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {groupedQuestions.map(({ dimension, items }) => (
          <div
            key={dimension.id}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {pick(dimension.nameFa, dimension.nameEn)}
                </h2>
                <span className="text-[11px] font-semibold text-emerald-700">
                  {dimension.modelOrigin}
                </span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                {items.length} {lang === 'fa' ? 'سوال' : 'items'}
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {items.map((q) => {
                const val = scores[q.id] || {};
                return (
                  <div key={q.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    <p className="text-sm font-semibold text-slate-800">
                      {pick(q.textFa, q.textEn)}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(phase === 'PAIRED' || phase === 'EXPECTATION') && (
                        <div>
                          <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                            {lang === 'fa' ? 'سطح انتظار شما (E)' : 'Your Expectation (E)'}
                          </div>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setScore(q.id, 'exp', n)}
                                className={`flex-1 rounded-lg border py-1.5 text-xs font-bold transition ${
                                  val.exp === n
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {(phase === 'PAIRED' || phase === 'PERCEPTION') && (
                        <div>
                          <div className="mb-1.5 text-[11px] font-bold text-emerald-700">
                            {lang === 'fa' ? 'تجربه و ادراک واقعی (P)' : 'Perceived Performance (P)'}
                          </div>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setScore(q.id, 'perc', n)}
                                className={`flex-1 rounded-lg border py-1.5 text-xs font-bold transition ${
                                  val.perc === n
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-emerald-50'
                                }`}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Notes & Sticky Submit Footer */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            {lang === 'fa' ? 'یادداشت تکمیلی (اختیاری)' : 'Field Observation Notes (Optional)'}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-emerald-500"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {error}
          </div>
        )}

        <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-4 text-xs">
            <span className="font-bold text-slate-700">
              {answeredCount} / {questions.length}{' '}
              {lang === 'fa' ? 'شاخص پاسخ‌داده‌شده' : 'items answered'}
            </span>
            {liveGapPreview !== null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="text-slate-500">Gap-5:</span>
                <GapPill gap={liveGapPreview} />
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? '...'
              : user
                ? lang === 'fa'
                  ? 'ثبت ارزیابی کیفی'
                  : 'Submit Evaluation'
                : lang === 'fa'
                  ? 'ورود و ثبت ارزیابی'
                  : 'Sign In & Submit'}
          </button>
        </div>
      </form>
    </div>
  );
}
