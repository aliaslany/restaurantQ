import { Award, ExternalLink } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { API_BASE } from '../lib/api';

export default function Footer() {
  const { t, lang } = useLanguage();
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Award className="h-4 w-4" />
          </div>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-600">{t('footerThesis')}</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
          <a
            href={`${API_BASE}/docs`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-emerald-700"
          >
            <span>{lang === 'fa' ? 'مستندات API (Swagger)' : 'OpenAPI Docs'}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
