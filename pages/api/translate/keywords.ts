import type { NextApiRequest, NextApiResponse } from 'next';

interface TranslatedKeywords {
  originalKeywords: string[];
  translations: {
    [languageCode: string]: {
      keywords: string[];
      confidence: number;
      timestamp: number;
    };
  };
  sourceLanguage: string;
  targetLanguages: string[];
  lastUpdated: number;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  // Prefer server-only secret, but allow NEXT_PUBLIC fallback for local dev
  const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_TRANSLATE_API_KEY;
  if (!GOOGLE_TRANSLATE_API_KEY) {
    return res.status(400).json({ success: false, error: 'Google Translate API key not configured' });
  }

  try {
    const { keywords, targetLanguages, sourceLanguage = 'en' } = req.body || {};

    if (!Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ success: false, error: 'keywords must be a non-empty array' });
    }
    if (!Array.isArray(targetLanguages) || targetLanguages.length === 0) {
      return res.status(400).json({ success: false, error: 'targetLanguages must be a non-empty array' });
    }

    const translations: TranslatedKeywords['translations'] = {};
    const errors: string[] = [];

    for (const target of targetLanguages) {
      if (target === sourceLanguage) {
        translations[target] = {
          keywords: keywords,
          confidence: 1.0,
          timestamp: Date.now(),
        };
        continue;
      }

      try {
        // Send each keyword as a separate entry so we get a 1:1 array back
        const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: keywords, source: sourceLanguage, target, format: 'text' }),
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`${response.status} ${response.statusText}: ${text}`);
        }

        const data = await response.json();
        const translatedArray: string[] = (data?.data?.translations || []).map((t: any) => t.translatedText);

        // Fallback if API returned single joined string (unlikely with array input)
        const finalKeywords = Array.isArray(translatedArray) && translatedArray.length === keywords.length
          ? translatedArray.map(k => String(k || '').trim()).filter(Boolean)
          : String(data?.data?.translations?.[0]?.translatedText || '')
              .split('\n').map((k: string) => k.trim()).filter(Boolean);

        translations[target] = {
          keywords: finalKeywords,
          confidence: data?.data?.translations?.[0]?.detectedSourceLanguage ? 0.9 : 1.0,
          timestamp: Date.now(),
        };
      } catch (err) {
        errors.push(`Failed to translate to ${target}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    const result: TranslatedKeywords = {
      originalKeywords: keywords,
      translations,
      sourceLanguage,
      targetLanguages,
      lastUpdated: Date.now(),
    };

    return res.status(200).json({ success: true, translatedKeywords: result, errors: errors.length ? errors : undefined });
  } catch (error) {
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown server error' });
  }
}


