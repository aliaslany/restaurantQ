import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Globe,
  Plus,
  RefreshCw,
  Shield,
  Sliders,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import type { DemographicProfile, ServiceDomainMeta } from '../types';
import { GapPill, GradeBadge } from '../components/QualityBadges';

export default function DashboardPage() {
  const { user, refreshUser, setAuthModalOpen } = useAuth();
  const { lang, pick } = useLanguage();

  const [tab, setTab] = useState<'profile' | 'owner' | 'admin'>('profile');
  const [fullname, setFullname] = useState('');
  const [demo, setDemo] = useState<DemographicProfile>({});
  const [mySubs, setMySubs] = useState<Array<Record<string, unknown>>>([]);
  const [profileMsg, setProfileMsg] = useState('');

  // Admin state
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [calibration, setCalibration] = useState({
    domainId: 1,
    expertWeight: 0.65,
    customerWeight: 0.35,
    spiralDecayFactor: 0.78,
    bayesianPriorStrength: 5,
    bayesianPriorMean: 68,
  });
  const [adminStatusMsg, setAdminStatusMsg] = useState('');
  const [newWave, setNewWave] = useState({ nameFa: '', nameEn: '' });
  const [newDomain, setNewDomain] = useState({ slug: '', nameFa: '', nameEn: '' });
  const [newQuestion, setNewQuestion] = useState({
    dimensionId: 0,
    audience: 'BOTH',
    textFa: '',
    textEn: '',
  });

  // Owner new venue state
  const [domainMeta, setDomainMeta] = useState<ServiceDomainMeta | null>(null);
  const [newVenue, setNewVenue] = useState({
    categoryId: 0,
    nameFa: '',
    nameEn: '',
    addressFa: '',
    addressEn: '',
    latitude: 35.7037,
    longitude: 51.4122,
    priceTier: 2,
  });
  const [ownerMsg, setOwnerMsg] = useState('');

  useEffect(() => {
    api.getDomainMeta('foodcheck').then((meta) => {
      setDomainMeta(meta);
      if (meta.categories.length > 0) {
        setNewVenue((v) => ({ ...v, categoryId: meta.categories[0].id }));
      }
      if (meta.dimensions.length > 0) {
        setNewQuestion((q) => ({ ...q, dimensionId: meta.dimensions[0].id }));
      }
    });
  }, []);

  const loadAdminOverview = async () => {
    try {
      const data = await api.adminOverview();
      setOverview(data);
      const domains = data.domains as ServiceDomainMeta[];
      if (domains?.length > 0) {
        const d = domains[0];
        setCalibration({
          domainId: d.id,
          expertWeight: d.expertWeight,
          customerWeight: d.customerWeight,
          spiralDecayFactor: d.spiralDecayFactor,
          bayesianPriorStrength: d.bayesianPriorStrength,
          bayesianPriorMean: d.bayesianPriorMean,
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!user) return;
    setFullname(user.fullname);
    setDemo(user.demographicProfile || {});
    api.myEvaluations().then(setMySubs).catch(console.error);

    if (user.role === 'ADMIN') {
      setTab('admin');
      loadAdminOverview();
    } else if (user.role === 'OWNER') {
      setTab('owner');
    } else {
      setTab('profile');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <UserCheck className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            {lang === 'fa' ? 'میز کار و پنل مدیریت فودچک' : 'FoodCheck Role Workspace'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {lang === 'fa'
              ? 'برای دسترسی به پروفایل، پنل صاحبان رستوران یا کنسول کالیبراسیون کمیته کیفیت وارد شوید.'
              : 'Sign in with a Customer, Mystery Shopper, Venue Owner, or Admin account to continue.'}
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="mt-5 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {lang === 'fa' ? 'ورود با حساب آزمایشی یا کاربری' : 'Open Sign In / Demo Roles'}
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.updateProfile({ fullname, demographicProfile: demo });
    await refreshUser();
    setProfileMsg(lang === 'fa' ? 'پروفایل با موفقیت به‌روزرسانی شد.' : 'Profile updated.');
  };

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(newVenue).forEach(([k, v]) => fd.append(k, String(v)));
    fd.append('domainSlug', 'foodcheck');
    await api.createVenue(fd);
    await refreshUser();
    setOwnerMsg(
      lang === 'fa'
        ? 'مجموعه جدید ثبت شد (پس از بررسی ادمین منتشر می‌شود).'
        : 'Venue created successfully.'
    );
  };

  const handleModeration = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    await api.adminSetEvaluationStatus(id, status);
    await loadAdminOverview();
    setAdminStatusMsg(
      lang === 'fa'
        ? 'وضعیت ارزیابی تغییر کرد و امتیازات رستوران بازمحاسبه شد.'
        : 'Evaluation moderated and venue snapshot recalculated.'
    );
  };

  const handleCommentModeration = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    await api.adminSetCommentStatus(id, status);
    await loadAdminOverview();
  };

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.adminCalibrate(calibration);
    setAdminStatusMsg(
      lang === 'fa'
        ? `پارامترها ذخیره و امتیاز ${res.processedVenues} مجموعه بازمحاسبه شد.`
        : `Parameters saved and ${res.processedVenues} venues recalculated.`
    );
    await loadAdminOverview();
  };

  const handleLaunchWave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWave.nameFa || !newWave.nameEn) return;
    await api.adminLaunchWave({ domainId: calibration.domainId, ...newWave });
    setNewWave({ nameFa: '', nameEn: '' });
    await loadAdminOverview();
  };

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.slug || !newDomain.nameFa || !newDomain.nameEn) return;
    await api.adminCreateDomain(newDomain);
    setNewDomain({ slug: '', nameFa: '', nameEn: '' });
    await loadAdminOverview();
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.textFa || !newQuestion.textEn || !newQuestion.dimensionId) return;
    await api.adminCreateQuestion({ domainId: calibration.domainId, ...newQuestion });
    setNewQuestion((q) => ({ ...q, textFa: '', textEn: '' }));
    await loadAdminOverview();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{user.fullname}</h1>
          <p className="text-xs font-semibold text-emerald-700">Role: {user.role}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === 'profile' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {lang === 'fa' ? 'پروفایل و ارزیابی‌های من' : 'Profile & My Audits'}
          </button>

          {(user.role === 'OWNER' || user.role === 'ADMIN') && (
            <button
              type="button"
              onClick={() => setTab('owner')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'owner' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>{lang === 'fa' ? 'پنل مدیران مجموعه' : 'Venue Owner Portal'}</span>
            </button>
          )}

          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'admin' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{lang === 'fa' ? 'کنسول کمیته کیفیت' : 'Quality Committee Console'}</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB: PROFILE */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa'
                ? 'پروفایل جمعیت‌شناختی (کالیبراسیون انتظارات)'
                : 'Socio-Demographic Profile'}
            </h2>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'fa' ? 'نام کامل' : 'Full Name'}
              </label>
              <input
                type="text"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {lang === 'fa' ? 'جنسیت' : 'Gender'}
                </label>
                <select
                  value={demo.gender ?? 'UNSPECIFIED'}
                  onChange={(e) =>
                    setDemo((d) => ({ ...d, gender: e.target.value as DemographicProfile['gender'] }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="UNSPECIFIED">—</option>
                  <option value="MALE">{lang === 'fa' ? 'مرد' : 'Male'}</option>
                  <option value="FEMALE">{lang === 'fa' ? 'زن' : 'Female'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {lang === 'fa' ? 'گروه سنی' : 'Age Group'}
                </label>
                <select
                  value={demo.ageGroup ?? 'AGE_25_34'}
                  onChange={(e) =>
                    setDemo((d) => ({
                      ...d,
                      ageGroup: e.target.value as DemographicProfile['ageGroup'],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="AGE_18_24">18–24</option>
                  <option value="AGE_25_34">25–34</option>
                  <option value="AGE_35_44">35–44</option>
                  <option value="AGE_45_PLUS">45+</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {lang === 'fa' ? 'تحصیلات' : 'Education'}
                </label>
                <select
                  value={demo.educationLevel ?? 'BACHELOR'}
                  onChange={(e) =>
                    setDemo((d) => ({
                      ...d,
                      educationLevel: e.target.value as DemographicProfile['educationLevel'],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="HIGH_SCHOOL">{lang === 'fa' ? 'دیپلم' : 'High School'}</option>
                  <option value="BACHELOR">{lang === 'fa' ? 'کارشناسی' : 'Bachelor'}</option>
                  <option value="MASTER_PHD">{lang === 'fa' ? 'ارشد / دکتری' : 'M.Sc. / Ph.D.'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {lang === 'fa' ? 'حساسیت فرهنگی (۱ تا ۵)' : 'Cultural Sensitivity'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={demo.culturalSensitivity ?? 3}
                  onChange={(e) =>
                    setDemo((d) => ({ ...d, culturalSensitivity: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              {lang === 'fa' ? 'ذخیره پروفایل' : 'Save Demographic Profile'}
            </button>
            {profileMsg && <p className="text-xs font-bold text-emerald-700">{profileMsg}</p>}
          </form>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa' ? 'تاریخچه ارزیابی‌های من' : 'My Submitted Evaluations'}
            </h2>
            <div className="mt-4 space-y-2.5">
              {mySubs.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {lang === 'fa' ? 'هنوز ارزیابی ثبت نکرده‌اید.' : 'No evaluations submitted yet.'}
                </p>
              ) : (
                mySubs.map((s) => {
                  const venue = s.venue as { slug: string; nameFa: string; nameEn: string };
                  const wave = s.wave as { waveNumber: number; nameFa: string; nameEn: string };
                  const status = s.status as string;
                  return (
                    <div
                      key={String(s.id)}
                      className="flex items-center justify-between rounded-2xl border border-slate-100 p-3 text-xs"
                    >
                      <div>
                        <Link
                          to={`/venues/${venue.slug}`}
                          className="font-bold text-slate-900 hover:text-emerald-700"
                        >
                          {pick(venue.nameFa, venue.nameEn)}
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {pick(wave.nameFa, wave.nameEn)} • {(s.phase as string)}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: OWNER */}
      {tab === 'owner' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa' ? 'مجموعه‌های تحت مدیریت شما' : 'Your Managed Venues'}
            </h2>
            {(user.ownedVenues ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === 'fa'
                  ? 'هنوز مجموعه‌ای به نام شما ثبت نشده است.'
                  : 'You do not manage any venues yet.'}
              </p>
            ) : (
              (user.ownedVenues ?? []).map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div>
                    <Link
                      to={`/venues/${v.slug}`}
                      className="text-sm font-extrabold text-slate-900 hover:text-emerald-700"
                    >
                      {pick(v.nameFa, v.nameEn)}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      {v.snapshot && (
                        <>
                          <GradeBadge grade={v.snapshot.grade} score={v.snapshot.overallScore} />
                          <GapPill gap={v.snapshot.overallGap} />
                        </>
                      )}
                    </div>
                  </div>
                  <Link
                    to={`/venues/${v.slug}`}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    {lang === 'fa' ? 'مشاهده مشاور بهبود کیفیت' : 'View Improvement Advisor'}
                  </Link>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleCreateVenue}
            className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa' ? 'ثبت مجموعه غذایی جدید' : 'Register New Venue'}
            </h2>
            <select
              value={newVenue.categoryId}
              onChange={(e) => setNewVenue((v) => ({ ...v, categoryId: Number(e.target.value) }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              {domainMeta?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {pick(c.nameFa, c.nameEn)}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder={lang === 'fa' ? 'نام فارسی' : 'Persian Name'}
              value={newVenue.nameFa}
              onChange={(e) => setNewVenue((v) => ({ ...v, nameFa: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="English Name"
              value={newVenue.nameEn}
              onChange={(e) => setNewVenue((v) => ({ ...v, nameEn: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder={lang === 'fa' ? 'آدرس' : 'Address'}
              value={newVenue.addressFa}
              onChange={(e) => setNewVenue((v) => ({ ...v, addressFa: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                value={newVenue.latitude}
                onChange={(e) => setNewVenue((v) => ({ ...v, latitude: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.0001"
                value={newVenue.longitude}
                onChange={(e) => setNewVenue((v) => ({ ...v, longitude: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              {lang === 'fa' ? 'ثبت مجموعه' : 'Create Venue'}
            </button>
            {ownerMsg && <p className="text-xs font-bold text-emerald-700">{ownerMsg}</p>}
          </form>
        </div>
      )}

      {/* TAB: ADMIN */}
      {tab === 'admin' && overview && (
        <div className="space-y-6">
          {adminStatusMsg && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              {adminStatusMsg}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              {
                key: 'venuesCount',
                fa: 'کل مجموعه‌های فعال',
                en: 'Total Venues',
                val: (overview.stats as Record<string, number>).venuesCount,
              },
              {
                key: 'usersCount',
                fa: 'کاربران ثبت‌شده',
                en: 'Registered Users',
                val: (overview.stats as Record<string, number>).usersCount,
              },
              {
                key: 'pendingSubmissionsCount',
                fa: 'ارزیابی در انتظار تایید',
                en: 'Pending Audits',
                val: (overview.stats as Record<string, number>).pendingSubmissionsCount,
              },
              {
                key: 'pendingCommentsCount',
                fa: 'دیدگاه در انتظار تایید',
                en: 'Pending Reviews',
                val: (overview.stats as Record<string, number>).pendingCommentsCount,
              },
            ].map((kpi) => (
              <div key={kpi.key} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] font-bold text-slate-500">
                  {lang === 'fa' ? kpi.fa : kpi.en}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">{kpi.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Scientific Calibration Console */}
            <form
              onSubmit={handleSaveCalibration}
              className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-base font-extrabold text-slate-900">
                    {lang === 'fa'
                      ? 'کالیبراسیون پارامترهای علمی موتور'
                      : 'Engine Mathematical Calibration'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => api.adminRecalculate().then(() => loadAdminOverview())}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{lang === 'fa' ? 'بازمحاسبه' : 'Recalc'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Expert Weight
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    max="0.95"
                    value={calibration.expertWeight}
                    onChange={(e) =>
                      setCalibration((c) => ({
                        ...c,
                        expertWeight: Number(e.target.value),
                        customerWeight: Number((1 - Number(e.target.value)).toFixed(2)),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Customer Weight
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={calibration.customerWeight}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Spiral Decay (λ)
                  </label>
                  <input
                    type="number"
                    step="0.02"
                    min="0.3"
                    max="1"
                    value={calibration.spiralDecayFactor}
                    onChange={(e) =>
                      setCalibration((c) => ({ ...c, spiralDecayFactor: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-600">
                    Bayes Prior Strength (m)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="30"
                    value={calibration.bayesianPriorStrength}
                    onChange={(e) =>
                      setCalibration((c) => ({
                        ...c,
                        bayesianPriorStrength: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {lang === 'fa'
                  ? 'ذخیره تنظیمات و بازمحاسبه ۲۱ رستوران'
                  : 'Save & Recalculate All Venues'}
              </button>
            </form>

            {/* Moderation Queue */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="text-base font-extrabold text-slate-900">
                {lang === 'fa'
                  ? 'صف تایید ارزیابی‌های کیفیت (نظارت محتوا)'
                  : 'Evaluation Moderation Queue'}
              </h2>
              <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto">
                {(overview.submissions as Array<Record<string, unknown>>).slice(0, 15).map((sub) => {
                  const v = sub.venue as { nameFa: string; nameEn: string };
                  const u = sub.user as { fullname: string; role: string };
                  const status = sub.status as string;
                  const id = sub.id as number;
                  return (
                    <div
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 p-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {pick(v.nameFa, v.nameEn)} — {u.fullname}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {(sub.evaluatorRole as string)} • {(sub.phase as string)} •{' '}
                          <span className="font-bold">{status}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleModeration(id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{lang === 'fa' ? 'تایید' : 'Approve'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModeration(id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>{lang === 'fa' ? 'رد' : 'Reject'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Spiral Waves + Question Bank + Domain Extensibility */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleLaunchWave}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'fa' ? 'آغاز موج حلزونی جدید' : 'Launch New Spiral Wave'}
              </h3>
              <input
                type="text"
                placeholder={lang === 'fa' ? 'نام فارسی موج (مثلاً موج چهارم)' : 'Wave Name (FA)'}
                value={newWave.nameFa}
                onChange={(e) => setNewWave((w) => ({ ...w, nameFa: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Wave Name (EN)"
                value={newWave.nameEn}
                onChange={(e) => setNewWave((w) => ({ ...w, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{lang === 'fa' ? 'ایجاد موج فعال' : 'Activate Wave'}</span>
              </button>
            </form>

            <form
              onSubmit={handleCreateQuestion}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'fa' ? 'افزودن شاخص پرسشنامه' : 'Add Instrument Question'}
              </h3>
              <select
                value={newQuestion.dimensionId}
                onChange={(e) =>
                  setNewQuestion((q) => ({ ...q, dimensionId: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {domainMeta?.dimensions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {pick(d.nameFa, d.nameEn)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder={lang === 'fa' ? 'متن فارسی سوال' : 'Question Text (FA)'}
                value={newQuestion.textFa}
                onChange={(e) => setNewQuestion((q) => ({ ...q, textFa: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Question Text (EN)"
                value={newQuestion.textEn}
                onChange={(e) => setNewQuestion((q) => ({ ...q, textEn: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{lang === 'fa' ? 'افزودن سوال' : 'Add Question'}</span>
              </button>
            </form>

            <form
              onSubmit={handleCreateDomain}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  {lang === 'fa' ? 'توسعه به حوزه خدماتی جدید' : 'Add New Service Domain'}
                </h3>
              </div>
              <input
                type="text"
                placeholder="slug (e.g. clinics, hotels)"
                value={newDomain.slug}
                onChange={(e) => setNewDomain((d) => ({ ...d, slug: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder={lang === 'fa' ? 'نام فارسی حوزه' : 'Domain Name (FA)'}
                value={newDomain.nameFa}
                onChange={(e) => setNewDomain((d) => ({ ...d, nameFa: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Domain Name (EN)"
                value={newDomain.nameEn}
                onChange={(e) => setNewDomain((d) => ({ ...d, nameEn: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{lang === 'fa' ? 'ثبت دامنه جدید' : 'Register Domain'}</span>
              </button>
            </form>
          </div>

          {/* Comment Moderation */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'fa' ? 'مدیریت دیدگاه‌های مشتریان' : 'Guest Review Moderation'}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {(overview.comments as Array<Record<string, unknown>>).slice(0, 8).map((c) => {
                const v = c.venue as { nameFa: string; nameEn: string };
                const a = c.author as { fullname: string };
                const status = c.status as string;
                const id = c.id as number;
                return (
                  <div
                    key={id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-slate-100 p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {pick(v.nameFa, v.nameEn)} • {a.fullname}
                      </div>
                      <p className="mt-1 text-slate-600">{String(c.content)}</p>
                      <span className="mt-1 inline-block text-[10px] font-bold text-slate-400">
                        {status}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => handleCommentModeration(id, 'APPROVED')}
                        className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCommentModeration(id, 'REJECTED')}
                        className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
