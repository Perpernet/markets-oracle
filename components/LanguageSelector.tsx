import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown } from 'lucide-react';

interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag?: string;
}

const LANGUAGES: LanguageOption[] = [
  { 
    code: 'en', 
    name: 'English', 
    nativeName: 'English',
    flag: '🇺🇸'
  },
  { 
    code: 'zh', 
    name: 'Chinese', 
    nativeName: '中文',
    flag: '🇨🇳'
  },
  // Add more languages as needed
];

const LanguageSelector = () => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    const found = LANGUAGES.find(lang => lang.code === i18n.language);
    return found || LANGUAGES[0];
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  // Update selected language when i18n.language changes
  useEffect(() => {
    const currentLang = LANGUAGES.find(lang => lang.code === i18n.language);
    if (currentLang) {
      setSelectedLanguage(currentLang);
    }
  }, [i18n.language]);

  const changeLanguage = (language: LanguageOption) => {
    i18n.changeLanguage(language.code);
    setSelectedLanguage(language);
    setIsOpen(false);
    
    // Save to localStorage for persistence
    localStorage.setItem('i18nextLng', language.code);
    
    // Also save to document HTML lang attribute for accessibility and SEO
    document.documentElement.setAttribute('lang', language.code);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t('language.selectLanguage')}
        className="flex items-center w-full p-2 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Globe className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-300" />
        <span className="flex-1 text-left flex items-center text-gray-900 dark:text-white">
          <span className="mr-1">{selectedLanguage.flag}</span>
          <span className="mr-1">{selectedLanguage.nativeName}</span>
          <span className="text-xs text-gray-500 dark:text-gray-300 uppercase">({selectedLanguage.code})</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 dark:text-gray-300 transition-transform duration-150 ${
            isOpen ? 'transform rotate-180' : ''
          }`}
        />
      </button>
      
      {isOpen && (
        <div 
          className="absolute z-50 mt-1 w-full bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-md shadow-lg max-h-60 overflow-auto"
          role="listbox"
          aria-label={t('language.availableLanguages')}
        >
          <div className="py-1">
            {LANGUAGES.map((language) => (
              <button
                key={language.code}
                className={`w-full text-left px-3 py-2 flex items-center justify-between ${
                  selectedLanguage.code === language.code 
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300' 
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white'
                }`}
                onClick={() => changeLanguage(language)}
                role="option"
                aria-selected={selectedLanguage.code === language.code}
              >
                <div className="flex items-center">
                  <span className="mr-2">{language.flag}</span>
                  <span className="font-medium">{language.nativeName}</span>
                  <span className="ml-1 text-xs text-gray-500 dark:text-gray-300">
                    {language.code !== language.name.toLowerCase() && `(${language.name})`}
                  </span>
                </div>
                
                {selectedLanguage.code === language.code && (
                  <Check className="h-4 w-4 text-blue-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSelector; 