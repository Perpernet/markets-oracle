// ===== GOOGLE TRANSLATE SUPPORTED LANGUAGES =====
// Based on Google Cloud Translation API documentation
// https://cloud.google.com/translate/docs/reference/rest

export interface GoogleLanguage {
  code: string;
  name: string;
  nativeName: string;
  region?: string;
}

export const GOOGLE_TRANSLATE_LANGUAGES: GoogleLanguage[] = [
  // Major World Languages
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '中文 (简体)' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '中文 (繁體)' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska' },
  { code: 'fo', name: 'Faroese', nativeName: 'Føroyskt' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy' },
  { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ' },
  { code: 'my', name: 'Myanmar (Burmese)', nativeName: 'မြန်မာဘာသာ' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақ' },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча' },
  { code: 'uz', name: 'Uzbek', nativeName: "O'zbek" },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्' },
  { code: 'ku', name: 'Kurdish', nativeName: 'Kurdî' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي' },
  { code: 'bo', name: 'Tibetan', nativeName: 'བོད་ཡིག' },
  { code: 'dz', name: 'Dzongkha', nativeName: 'རྫོང་ཁ' },
  { code: 'jw', name: 'Javanese', nativeName: 'Basa Jawa' },
  { code: 'su', name: 'Sundanese', nativeName: 'Basa Sunda' },
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano' },
  { code: 'fil', name: 'Filipino', nativeName: 'Filipino' },
  { code: 'haw', name: 'Hawaiian', nativeName: 'ʻŌlelo Hawaiʻi' },
  { code: 'mi', name: 'Maori', nativeName: 'Te Reo Māori' },
  { code: 'sm', name: 'Samoan', nativeName: 'Gagana Samoa' },
  { code: 'to', name: 'Tongan', nativeName: 'Lea Faka-Tonga' },
  { code: 'fj', name: 'Fijian', nativeName: 'Vosa Vakaviti' },
  { code: 'ty', name: 'Tahitian', nativeName: 'Reo Tahiti' },
  { code: 'co', name: 'Corsican', nativeName: 'Corsu' },
  { code: 'lb', name: 'Luxembourgish', nativeName: 'Lëtzebuergesch' },
  { code: 'fur', name: 'Friulian', nativeName: 'Furlan' },
  { code: 'sc', name: 'Sardinian', nativeName: 'Sardu' },
  { code: 'vec', name: 'Venetian', nativeName: 'Vèneto' },
  { code: 'pms', name: 'Piedmontese', nativeName: 'Piemontèis' },
  { code: 'lmo', name: 'Lombard', nativeName: 'Lombard' },
  { code: 'rm', name: 'Romansh', nativeName: 'Rumantsch' },
  { code: 'wa', name: 'Walloon', nativeName: 'Walon' },
  { code: 'br', name: 'Breton', nativeName: 'Brezhoneg' },
  { code: 'oc', name: 'Occitan', nativeName: 'Occitan' },
  { code: 'an', name: 'Aragonese', nativeName: 'Aragonés' },
  { code: 'ast', name: 'Asturian', nativeName: 'Asturianu' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runa Simi' },
  { code: 'ay', name: 'Aymara', nativeName: 'Aymar Aru' },
  { code: 'gn', name: 'Guarani', nativeName: 'Avañe\'ẽ' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen' },
  { code: 'pap', name: 'Papiamento', nativeName: 'Papiamento' },
  { code: 'ch', name: 'Chamorro', nativeName: 'Chamoru' },
  { code: 'mh', name: 'Marshallese', nativeName: 'Kajin M̧ajeļ' },
  { code: 'na', name: 'Nauru', nativeName: 'Dorerin Naoero' },
  { code: 'tvl', name: 'Tuvalu', nativeName: 'Te Ggana Tuuvalu' },
  { code: 'kl', name: 'Greenlandic', nativeName: 'Kalaallisut' },
  { code: 'iu', name: 'Inuktitut', nativeName: 'ᐃᓄᒃᑎᑐᑦ' },
  { code: 'cr', name: 'Cree', nativeName: 'ᓀᐦᐃᔭᐍᐏᐣ' },
  { code: 'oj', name: 'Ojibwe', nativeName: 'ᐊᓂᔑᓈᐯᒧᐎᓐ' },
  { code: 'nv', name: 'Navajo', nativeName: 'Diné Bizaad' },
  { code: 'yi', name: 'Yiddish', nativeName: 'יידיש' },
  { code: 'lad', name: 'Ladino', nativeName: 'Ladino' },
  { code: 'sco', name: 'Scots', nativeName: 'Scots' },
  { code: 'gd', name: 'Scottish Gaelic', nativeName: 'Gàidhlig' },
  { code: 'kw', name: 'Cornish', nativeName: 'Kernewek' },
  { code: 'gv', name: 'Manx', nativeName: 'Gaelg' },
  { code: 'fur', name: 'Friulian', nativeName: 'Furlan' },
  { code: 'sc', name: 'Sardinian', nativeName: 'Sardu' },
  { code: 'vec', name: 'Venetian', nativeName: 'Vèneto' },
  { code: 'pms', name: 'Piedmontese', nativeName: 'Piemontèis' },
  { code: 'lmo', name: 'Lombard', nativeName: 'Lombard' },
  { code: 'rm', name: 'Romansh', nativeName: 'Rumantsch' },
  { code: 'wa', name: 'Walloon', nativeName: 'Walon' },
  { code: 'br', name: 'Breton', nativeName: 'Brezhoneg' },
  { code: 'oc', name: 'Occitan', nativeName: 'Occitan' },
  { code: 'an', name: 'Aragonese', nativeName: 'Aragonés' },
  { code: 'ast', name: 'Asturian', nativeName: 'Asturianu' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runa Simi' },
  { code: 'ay', name: 'Aymara', nativeName: 'Aymar Aru' },
  { code: 'gn', name: 'Guarani', nativeName: 'Avañe\'ẽ' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen' },
  { code: 'pap', name: 'Papiamento', nativeName: 'Papiamento' },
  { code: 'ch', name: 'Chamorro', nativeName: 'Chamoru' },
  { code: 'mh', name: 'Marshallese', nativeName: 'Kajin M̧ajeļ' },
  { code: 'na', name: 'Nauru', nativeName: 'Dorerin Naoero' },
  { code: 'tvl', name: 'Tuvalu', nativeName: 'Te Ggana Tuuvalu' },
  { code: 'kl', name: 'Greenlandic', nativeName: 'Kalaallisut' },
  { code: 'iu', name: 'Inuktitut', nativeName: 'ᐃᓄᒃᑎᑐᑦ' },
  { code: 'cr', name: 'Cree', nativeName: 'ᓀᐦᐃᔭᐍᐏᐣ' },
  { code: 'oj', name: 'Ojibwe', nativeName: 'ᐊᓂᔑᓈᐯᒧᐎᓐ' },
  { code: 'nv', name: 'Navajo', nativeName: 'Diné Bizaad' },
  { code: 'yi', name: 'Yiddish', nativeName: 'יידיש' },
  { code: 'lad', name: 'Ladino', nativeName: 'Ladino' },
  { code: 'sco', name: 'Scots', nativeName: 'Scots' },
  { code: 'gd', name: 'Scottish Gaelic', nativeName: 'Gàidhlig' },
  { code: 'kw', name: 'Cornish', nativeName: 'Kernewek' },
  { code: 'gv', name: 'Manx', nativeName: 'Gaelg' }
];

// Language categories for better organization
export const LANGUAGE_CATEGORIES = {
  'Major World Languages': ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'zh-TW', 'ar', 'hi'],
  'European Languages': ['pl', 'nl', 'sv', 'da', 'no', 'fi', 'cs', 'sk', 'hu', 'ro', 'bg', 'el', 'et', 'lv', 'lt', 'mt', 'ga', 'cy', 'is', 'fo', 'ca', 'eu', 'gl'],
  'Ex-Yugoslavian': ['hr', 'sr', 'bs', 'sl', 'mk', 'sq'],
  'Asian Languages': ['th', 'vi', 'id', 'ms', 'fa', 'he', 'km', 'lo', 'my', 'ka', 'hy', 'ne', 'si', 'ta', 'te', 'kn', 'ml', 'bo', 'dz', 'jw', 'su', 'ceb', 'fil'],
  'African Languages': ['af', 'zu', 'xh', 'sw', 'am', 'ha', 'yo', 'ig', 'sn', 'mg'],
  'Indic Languages': ['bn', 'ur', 'gu', 'pa', 'or', 'as', 'mr', 'sa'],
  'Central Asian': ['az', 'kk', 'ky', 'uz', 'tg', 'mn'],
  'Pacific Languages': ['haw', 'mi', 'sm', 'to', 'fj', 'ty'],
  'Indigenous Languages': ['qu', 'ay', 'gn', 'cr', 'oj', 'nv', 'iu', 'kl'],
  'Regional Languages': ['ht', 'pap', 'ch', 'mh', 'na', 'tvl', 'co', 'lb', 'fur', 'sc', 'vec', 'pms', 'lmo', 'rm', 'wa', 'br', 'oc', 'an', 'ast']
};

// Helper functions
export function getLanguageByCode(code: string): GoogleLanguage | undefined {
  return GOOGLE_TRANSLATE_LANGUAGES.find(lang => lang.code === code);
}

export function getLanguagesByCategory(category: string): GoogleLanguage[] {
  const codes = LANGUAGE_CATEGORIES[category as keyof typeof LANGUAGE_CATEGORIES] || [];
  return codes.map(code => getLanguageByCode(code)).filter(Boolean) as GoogleLanguage[];
}

export function getAllLanguageCodes(): string[] {
  return GOOGLE_TRANSLATE_LANGUAGES.map(lang => lang.code);
}

export function getLanguageName(code: string): string {
  const lang = getLanguageByCode(code);
  return lang ? lang.name : code;
}

export function getNativeLanguageName(code: string): string {
  const lang = getLanguageByCode(code);
  return lang ? lang.nativeName : code;
} 