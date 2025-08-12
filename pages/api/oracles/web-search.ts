import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';

// Ultra-short burst cache (dedupe repeated identical requests within seconds)
const WEB_CACHE = new Map<string, { timestamp: number; payload: any }>();
const WEB_CACHE_TTL_MS = 5000; // 5s burst dedupe for speed

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query, oraicleSearchConfig, restrictedSites } = req.body;
  
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  // ✅ NEUTRAL: Pass query through without preprocessing
  // No hardcoded query manipulation - let AI coders test their own logic
  const processedQuery = query.trim();
  console.log('🔍 Query passed through without preprocessing:', processedQuery);



  try {
    if (!process.env.BRAVE_SEARCH_API_KEY) {
      console.warn('❌ Brave Search API key not configured, returning mock data');
      console.log('🔑 Environment check - BRAVE_SEARCH_API_KEY:', process.env.BRAVE_SEARCH_API_KEY ? 'SET' : 'NOT SET');
      // Return mock data since API key is missing
      return res.status(200).json({
        success: true,
        data: {
          results: [
            {
              title: 'Understanding Sorting Algorithms',
              snippet: 'An overview of common sorting algorithms including QuickSort, MergeSort, and TimSort with complexity analysis and implementation details.',
              url: 'https://example.com/sorting-algorithms'
            },
            {
              title: 'Optimizing Database Queries',
              snippet: 'Learn how to improve database performance by optimizing SQL queries, indexing strategies, and query execution plans.',
              url: 'https://example.com/database-optimization'
            }
          ]
        }
      });
    }

    console.log('🔍 Web Search Query:', processedQuery);
    console.log('🔑 Using Brave Search API key:', process.env.BRAVE_SEARCH_API_KEY ? 'CONFIGURED' : 'NOT CONFIGURED');
    
    // Use user-provided Oraicle Search configuration or defaults
    const config = oraicleSearchConfig || {
      count: 5,
      offset: 0,
      safesearch: 'moderate',
      search_lang: 'en',
      country: 'us',
      result_filter: 'web',
      text_decorations: true,
      spellcheck: true
    };

    // Apply restricted-site language preference if provided from chat API
    const restrictedPref = oraicleSearchConfig?.restrictedSiteLanguage as
      | { mode: 'global' | 'auto' | 'explicit'; explicit?: string }
      | undefined;

    if (restrictedPref && restrictedPref.mode) {
      if (restrictedPref.mode === 'explicit' && restrictedPref.explicit) {
        config.search_lang = restrictedPref.explicit;
      } else if (restrictedPref.mode === 'auto') {
        // Infer from restricted sites first, fallback to query
        const allHosts: string[] = Array.isArray(restrictedSites) ? restrictedSites : [];
        let inferred: string | null = null;
        for (const host of allHosts) {
          const m = String(host).match(/\.([a-z]{2})(?:$|\/|:)/i);
          if (m && m[1]) { inferred = m[1].toLowerCase(); break; }
        }
        if (!inferred) {
          const domainLangMatch = processedQuery.match(/\.([a-z]{2})(?:\s|$)/i);
          if (domainLangMatch && domainLangMatch[1]) inferred = domainLangMatch[1].toLowerCase();
        }
        if (inferred) config.search_lang = inferred;
      }
    }

    // Brave compatibility: map unsupported language/country to safe fallbacks
    const SUPPORTED_LANGS = new Set([
      'en','es','fr','de','it','pt','ru','ja','ko','zh','zh-TW','ar','tr','nl','sv','no','da','fi','pl','cs','hu','el','he','id','ms','th','vi',
      // Balkan languages often used by our users
      'sr','bs','hr'
    ]);
    const LANG_MAP: Record<string,string> = {
      'cnr': 'sr', // Montenegrin -> Serbian
      'sr': 'sr', 'bs': 'sr', 'hr': 'sr',
      'zh-hans': 'zh', 'zh-cn': 'zh', 'zh-hant': 'zh-TW', 'zh-tw': 'zh-TW'
    };
    const COUNTRY_MAP: Record<string,string> = { 'me':'rs' };

    const originalLang = config.search_lang;
    const originalCountry = String(config.country || '').toLowerCase();

    let mappedLang = (LANG_MAP[originalLang?.toLowerCase()] || originalLang || 'en');
    if (!SUPPORTED_LANGS.has(mappedLang)) mappedLang = 'en';

    let mappedCountry = (COUNTRY_MAP[originalCountry] || originalCountry || 'us');
    if (mappedCountry.length !== 2) mappedCountry = 'us';

    if (mappedLang !== config.search_lang || mappedCountry !== config.country) {
      console.log('🧭 Brave compatibility fallback:', {
        from: { search_lang: config.search_lang, country: config.country },
        to: { search_lang: mappedLang, country: mappedCountry }
      });
      config.search_lang = mappedLang;
      (config as any).country = mappedCountry;
    }

    // Validate result_filter and other flags to avoid 422
    const ALLOWED_FILTERS = new Set(['web','news','discussions']);
    if (!ALLOWED_FILTERS.has(config.result_filter as any)) {
      console.log('🧭 result_filter not supported, falling back to "web":', config.result_filter);
      (config as any).result_filter = 'web';
    }

    if (!['off','moderate','strict'].includes(config.safesearch)) {
      (config as any).safesearch = 'moderate';
    }

    if (typeof config.text_decorations !== 'boolean') (config as any).text_decorations = true;
    if (typeof config.spellcheck !== 'boolean') (config as any).spellcheck = true;
    if (typeof config.count !== 'number' || config.count < 1 || config.count > 20) (config as any).count = 10;
    if (typeof config.offset !== 'number' || config.offset < 0) (config as any).offset = 0;

    console.log('🔧 Using Oraicle Search config:', config);

    // Enhanced Oraicle Search parameters using user configuration
    const searchParams = new URLSearchParams({
      q: processedQuery,
      count: config.count.toString(),
      offset: config.offset.toString(),
      safesearch: config.safesearch,
      search_lang: config.search_lang,
      country: config.country,
      result_filter: config.result_filter,
      text_decorations: config.text_decorations.toString(),
      spellcheck: config.spellcheck.toString()
    });

    const cacheKey = JSON.stringify({ q: processedQuery, cfg: config, sites: restrictedSites });
    const now = Date.now();
    const cached = WEB_CACHE.get(cacheKey);
    if (cached && now - cached.timestamp < WEB_CACHE_TTL_MS) {
      console.log('⚡ web-search burst cache hit');
      return res.status(200).json(cached.payload);
    }

    const response = await axios.get(`https://api.search.brave.com/res/v1/web/search?${searchParams.toString()}`, {
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY
      },
      timeout: 10000
    });
    
    console.log('🌐 Brave Search API Response Status:', response.status);
    console.log('🌐 Brave Search API Response Data:', {
      hasResults: !!response.data?.web?.results,
      resultCount: response.data?.web?.results?.length || 0,
      hasQuery: !!response.data?.query,
      query: response.data?.query,
      totalResults: response.data?.web?.totalResults || 'N/A'
    });

    const payload = {
      data: response.data,
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0.003,
        timestamp: new Date().toISOString()
      }
    };

    WEB_CACHE.set(cacheKey, { timestamp: now, payload });
    return res.status(200).json(payload);
  } catch (error: unknown) {
    // Safe error handling
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Unknown error occurred';
    
    console.error('Error in web search oracle:', error);
    return res.status(500).json({
      error: 'Error searching the web',
      details: errorMessage,
      success: false
    });
  }
} 