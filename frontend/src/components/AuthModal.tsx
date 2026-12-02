import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Shield, UserCheck, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';

const DEMO_ACCOUNTS = [
  {
    username: 'customer',
    pass: 'Customer123!',
    labelFa: 'مشتری عادی',
    labelEn: 'Customer',
    icon: User,
  },
  {
    username: 'expert',
    pass: 'Expert123!',
    labelFa: 'خریدار مرموز (خبره)',
    labelEn: 'Mystery Shopper',
    icon: UserCheck,
  },
  {
    username: 'owner',
    pass: 'Owner123!',
    labelFa: 'مدیر رستوران',
    labelEn: 'Venue Owner',
    icon: Store,
  },
  {
    username: 'admin',
    pass: 'Admin123!',
    labelFa: 'ادمین کمیته کیفیت',
    labelEn: 'Quality Admin',
    icon: Shield,
  },
];

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, register } = useAuth();
  const { lang } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [fullname, setFullname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<'CUSTOMER' | 'OWNER'>('CUSTOMER');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register({ username, fullname, email, password, accountType });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (u: string, p: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login(u, p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute end-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-xl font-extrabold text-slate-900">
              {mode === 'login'
                ? lang === 'fa'
                  ? 'ورود به پلتفرم فودچک'
                  : 'Sign in to FoodCheck'
                : lang === 'fa'
                  ? 'ایجاد حساب کاربری'
                  : 'Create Account'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'fa'
                ? 'برای ثبت ارزیابی کیفی، دیدگاه یا دسترسی به پنل مدیریت وارد شوید.'
                : 'Sign in to submit SERVQUAL evaluations, reviews, or manage venues.'}
            </p>

            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <div className="mb-2 text-[11px] font-bold text-emerald-800">
                {lang === 'fa'
                  ? 'ورود سریع با نقش‌های آزمایشی پایان‌نامه:'
                  : 'One-Click Demo Roles:'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.username}
                      type="button"
                      disabled={submitting}
                      onClick={() => quickDemoLogin(acc.username, acc.pass)}
                      className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      <Icon className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{lang === 'fa' ? acc.labelFa : acc.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {lang === 'fa' ? 'نام و نام خانوادگی' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullname}
                      onChange={(e) => setFullname(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {lang === 'fa' ? 'ایمیل (اختیاری)' : 'Email (Optional)'}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {lang === 'fa' ? 'نوع حساب' : 'Account Role'}
                    </label>
                    <select
                      value={accountType}
                      onChange={(e) => setAccountType(e.target.value as 'CUSTOMER' | 'OWNER')}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    >
                      <option value="CUSTOMER">
                        {lang === 'fa' ? 'مشتری / ارزیاب خدمات' : 'Customer / Reviewer'}
                      </option>
                      <option value="OWNER">
                        {lang === 'fa' ? 'صاحب / مدیر رستوران' : 'Venue Owner / Manager'}
                      </option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {lang === 'fa' ? 'نام کاربری' : 'Username'}
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {lang === 'fa' ? 'رمز عبور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting
                  ? '...'
                  : mode === 'login'
                    ? lang === 'fa'
                      ? 'ورود'
                      : 'Sign In'
                    : lang === 'fa'
                      ? 'ثبت‌نام'
                      : 'Create Account'}
              </button>
            </form>

            <div className="mt-4 text-center text-xs text-slate-600">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-bold text-emerald-700 hover:underline"
                >
                  {lang === 'fa'
                    ? 'حساب کاربری ندارید؟ ثبت‌نام کنید'
                    : "Don't have an account? Register"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="font-bold text-emerald-700 hover:underline"
                >
                  {lang === 'fa'
                    ? 'قبلاً ثبت‌نام کرده‌اید؟ ورود'
                    : 'Already registered? Sign In'}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
