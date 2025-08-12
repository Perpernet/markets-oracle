import i18n from 'i18next';

// Keep track of untranslated strings
const untranslatedStrings: Record<string, string> = {};

export const getTranslation = (key: string, defaultText: string): string => {
  const translated = i18n.t(key, { defaultValue: defaultText });
  
  // If we're using the default value in Chinese mode, log this missing translation
  if (i18n.language === 'zh' && translated === defaultText) {
    logMissingTranslation(key, defaultText);
  }
  
  return translated;
};

export const logMissingTranslation = (key: string, defaultText: string) => {
  untranslatedStrings[key] = defaultText;
  
  // In development, log missing translations to console
  if (process.env.NODE_ENV === 'development') {
    console.warn(`Missing translation for "${key}" (${defaultText})`);
  }
  
  // In production, you could send this to your server to collect missing translations
  if (process.env.NODE_ENV === 'production') {
    // Example: sendToTranslationService({ key, defaultText, language: i18n.language });
  }
};

// Get all untranslated strings (useful for developers)
export const getUntranslatedStrings = () => {
  return untranslatedStrings;
};

// Add translations at runtime (for dynamic content)
export const addTranslation = (key: string, value: string, language: string) => {
  i18n.addResource(language, 'translation', key, value);
}; 