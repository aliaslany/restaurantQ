import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Language } from '../types';
import { translations, type TranslationKeys } from './translations';

interface LanguageContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKeys) => string;
  pick: (fa?: string | null, en?: string | null) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('foodcheck_lang');
    return saved === 'en' ? 'en' : 'fa';
  });

  const isRtl = lang === 'fa';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    localStorage.setItem('foodcheck_lang', lang);
  }, [lang, isRtl]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'fa' ? 'en' : 'fa'));
  const t = (key: TranslationKeys) => translations[lang][key];
  const pick = (fa?: string | null, en?: string | null) => {
    if (lang === 'fa') return fa || en || '';
    return en || fa || '';
  };

  return (
    <LanguageContext.Provider value={{ lang, isRtl, setLang, toggleLang, t, pick }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
