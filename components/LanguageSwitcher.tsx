import React from 'react';
import { type Language } from '../utils/translations';

interface LanguageSwitcherProps {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ language, setLanguage }) => {
  const toggleLanguage = () => {
    const newLang = language === 'en' ? 'zh-TW' : 'en';
    setLanguage(newLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className="p-2 rounded-full text-white hover:bg-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white"
      aria-label="Toggle Language"
      title={language === 'en' ? '切換至繁體中文' : 'Switch to English'}
    >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.25 9h17.5" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.75 3.5c-3.036 0-5.5 4.03-5.5 9s2.464 9 5.5 9" />
        </svg>
    </button>
  );
};