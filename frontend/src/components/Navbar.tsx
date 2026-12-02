import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  GitCompare,
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';

export default function Navbar() {
  const { lang, toggleLang, t } = useLanguage();
  const { user, logout, setAuthModalOpen } = useAuth();
  const { compareIds } = useCompare();
  const location = useLocation();

  const navItems = [
    { to: '/', label: t('navDiscover'), icon: Sparkles },
    { to: '/compare', label: t('navCompare'), icon: GitCompare, badge: compareIds.length || undefined },
    { to: '/evaluate', label: t('navEvaluate'), icon: ClipboardCheck },
    { to: '/methodology', label: t('navMethodology'), icon: BookOpen },
    { to: '/dashboard', label: t('navDashboard'), icon: LayoutDashboard },
  ];

  const roleBadgeLabel =
    user?.role === 'ADMIN'
      ? t('roleAdmin')
      : user?.role === 'EXPERT'
        ? t('roleExpert')
        : user?.role === 'OWNER'
          ? t('roleOwner')
          : t('roleCustomer');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-slate-900">
                {t('brandName')}
              </span>
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                v2.0
              </span>
            </div>
            <p className="hidden max-w-[200px] truncate text-[11px] text-slate-500 2xl:block">
              {t('brandTagline')}
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors xl:px-3 xl:text-sm ${
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {item.badge ? (
                  <span className="ms-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            title="Switch Language"
          >
            <Globe className="h-4 w-4 text-emerald-600" />
            <span>{lang === 'fa' ? 'EN' : 'فارسی'}</span>
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex"
              >
                <div className="max-w-[120px] text-start">
                  <div className="truncate text-xs font-bold text-slate-800">{user.fullname}</div>
                  <div className="truncate text-[10px] font-medium text-emerald-700">{roleBadgeLabel}</div>
                </div>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{t('logout')}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" />
              <span>{t('login')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
