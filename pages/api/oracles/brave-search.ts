import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';
import { braveLogger } from '../../../utils/braveLogger';

// Define interfaces for Brave API responses
interface BraveSearchResult {
  title: string;
  description: string;
  url: string;
  age?: string;
  favicon?: string;
  deepLinks?: any[];
  [key: string]: any; // Allow for additional properties from the API
}

interface BraveSearchResponse {
  web?: {
    results?: BraveSearchResult[];
    totalResults?: number;
  };
  news?: {
    results?: any[];
  };
  discussions?: {
    results?: any[];
  };
  [key: string]: any;
}

// Define the interface for our simplified search result object
interface FormattedSearchResult {
  title: string;
  description: string;
  url: string;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query, options = {} } = req.body;
  console.log(`🔍 Enhanced Web Search called with query: "${query}"`);
  
  // Check API key availability
  const apiKey = process.env.BRAVE_SEARCH_API_KEY || process.env.BRAVE_API_KEY;
  if (!apiKey) {
    console.warn('⚠️ No Brave API key found - using fallback data');
    
    // 🔍 LOG NO API KEY FALLBACK FOR TESTING
    console.log('🔍 === NO API KEY FALLBACK LOGGING ===');
    console.log('🔍 Query:', query);
    console.log('🔍 BRAVE_SEARCH_API_KEY exists:', !!process.env.BRAVE_SEARCH_API_KEY);
    console.log('🔍 BRAVE_API_KEY exists:', !!process.env.BRAVE_API_KEY);
    console.log('🔍 Using Universal Mock Data');
    console.log('🔍 === END NO API KEY LOGGING ===');
    
    const fallbackResults = generateUniversalMockData(query);
    return res.status(200).json({
      results: fallbackResults,
      query: query,
      timestamp: new Date().toISOString(),
      source: 'fallback_no_api_key'
    });
  }

  try {
    // Enhanced search with domain-specific optimization
    const enhancedQuery = optimizeSearchQuery(query);
    console.log(`🚀 Optimized query: "${enhancedQuery}"`);

    // Enhanced search parameters
    const searchParams = new URLSearchParams({
      q: enhancedQuery,
      count: '10',
      offset: '0',
      safesearch: options.safesearch || 'moderate',
      search_lang: options.language || 'en',
      country: options.country || 'us',
      result_filter: 'web',
      text_decorations: 'true',
      spellcheck: 'true',
      // Add freshness for better recent content (but not too restrictive)
      ...(shouldUseFreshness(query) && { freshness: 'py' }) // Past year for newer domains
    });

    console.log(`🌐 Enhanced Search: ${enhancedQuery}`);

    const response = await fetch(`https://api.search.brave.com/res/v1/web/search?${searchParams.toString()}`, {
      method: 'GET',
      headers: {
        'X-Subscription-Token': apiKey,
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip'
      },
      signal: AbortSignal.timeout(10000)
    });

    console.log(`📡 Brave API Response: ${response.status} ${response.statusText}`);
    
    // Enhanced rate limit logging
    const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining');
    const rateLimitReset = response.headers.get('X-RateLimit-Reset');
    console.log(`⏱️ Rate Limit: ${rateLimitRemaining} remaining, resets in ${rateLimitReset}s`);

    if (!response.ok) {
      if (response.status === 429) {
        console.warn('⚠️ Rate limit exceeded - using enhanced fallback');
        
        // 🔍 LOG RATE LIMIT FALLBACK FOR TESTING
        console.log('🔍 === RATE LIMIT FALLBACK LOGGING ===');
        console.log('🔍 Query:', query);
        console.log('🔍 Response Status:', response.status);
        console.log('🔍 Response Status Text:', response.statusText);
        console.log('🔍 Rate Limit Remaining:', response.headers.get('X-RateLimit-Remaining'));
        console.log('🔍 Rate Limit Reset:', response.headers.get('X-RateLimit-Reset'));
        console.log('🔍 Using Enhanced Fallback Data');
        console.log('🔍 === END RATE LIMIT LOGGING ===');
        
        const fallbackResults = generateEnhancedFallback(query);
        return res.status(200).json({
          results: fallbackResults,
          query: query,
          timestamp: new Date().toISOString(),
          source: 'rate_limit_fallback',
          note: 'Rate limit exceeded, using enhanced fallback data'
        });
      }
      
      // 🔍 LOG OTHER API ERRORS FOR TESTING
      console.log('🔍 === API ERROR LOGGING ===');
      console.log('🔍 Query:', query);
      console.log('🔍 Response Status:', response.status);
      console.log('🔍 Response Status Text:', response.statusText);
      console.log('🔍 Response Headers:', Object.fromEntries(response.headers.entries()));
      console.log('🔍 === END API ERROR LOGGING ===');
      
      throw new Error(`Brave API returned ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`📊 Brave Search returned ${data.web?.results?.length || 0} results`);
    
    // 🔍 COMPREHENSIVE BRAVE API LOGGING FOR TESTING
    console.log('🔍 === BRAVE API RAW RESPONSE DATA ===');
    console.log('🔍 Query:', query);
    console.log('🔍 Optimized Query:', enhancedQuery);
    console.log('🔍 Response Status:', response.status);
    console.log('🔍 Response Headers:', {
      'X-RateLimit-Remaining': response.headers.get('X-RateLimit-Remaining'),
      'X-RateLimit-Reset': response.headers.get('X-RateLimit-Reset'),
      'Content-Type': response.headers.get('Content-Type'),
      'Content-Length': response.headers.get('Content-Length')
    });
    console.log('🔍 Raw Response Data:', JSON.stringify(data, null, 2));
    console.log('🔍 Web Results Count:', data.web?.results?.length || 0);
    console.log('🔍 Total Results:', data.web?.totalResults || 'N/A');
    console.log('🔍 News Results Count:', data.news?.results?.length || 0);
    console.log('🔍 Discussions Results Count:', data.discussions?.results?.length || 0);
    
    // Log individual results for debugging
    if (data.web?.results && data.web.results.length > 0) {
      console.log('🔍 === INDIVIDUAL SEARCH RESULTS ===');
      data.web.results.forEach((result: any, index: number) => {
        console.log(`🔍 Result ${index + 1}:`);
        console.log(`  Title: ${result.title}`);
        console.log(`  URL: ${result.url}`);
        console.log(`  Description: ${result.description?.substring(0, 200)}...`);
        console.log(`  Age: ${result.age || 'N/A'}`);
        console.log(`  Favicon: ${result.favicon || 'N/A'}`);
        console.log(`  Deep Links: ${result.deepLinks?.length || 0}`);
        console.log('  ---');
      });
    }
    console.log('🔍 === END BRAVE API LOGGING ===');

    if (data.web?.results) {
      // Generate request ID for logging
      const requestId = `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Log successful response to file
      braveLogger.logSuccess({
        query,
        optimizedQuery: enhancedQuery,
        responseStatus: response.status,
        responseData: data,
        rateLimitInfo: {
          remaining: response.headers.get('X-RateLimit-Remaining'),
          reset: response.headers.get('X-RateLimit-Reset')
        },
        requestId
      });
      
      // Return raw Brave Search data without processing
      return res.status(200).json({
        data: data,
        billing: {
          request_id: requestId,
          cost_usd: 0.003,
          timestamp: new Date().toISOString()
        }
      });
    } else {
      console.warn('⚠️ No web results found in Brave API response');
      console.log('🔍 Full response structure:', Object.keys(data));
      throw new Error('No results found');
    }

  } catch (error) {
    console.error('❌ Brave Search API failed:', error);
    console.log('🔄 Using enhanced universal fallback');
    
    // Generate request ID for logging
    const requestId = `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Log error to file
    braveLogger.logError(query, error, requestId);
    
    // 🔍 LOG FALLBACK SCENARIO FOR TESTING
    console.log('🔍 === FALLBACK SCENARIO LOGGING ===');
    console.log('🔍 Original Query:', query);
    console.log('🔍 Error Type:', error instanceof Error ? error.constructor.name : typeof error);
    console.log('🔍 Error Message:', error instanceof Error ? error.message : String(error));
    console.log('🔍 Error Stack:', error instanceof Error ? error.stack : 'N/A');
    console.log('🔍 Timestamp:', new Date().toISOString());
    console.log('🔍 === END FALLBACK LOGGING ===');
    
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
      billing: {
        request_id: requestId,
        cost_usd: 0,
        timestamp: new Date().toISOString()
      }
    });
  }
}

// Enhanced query optimization for better domain finding
function optimizeSearchQuery(query: string): string {
  const queryLower = query.toLowerCase();
  
  // Domain-specific optimization
  if (queryLower.includes('all.art') || queryLower.includes('allart')) {
    return `site:all.art OR "ALL.ART Protocol" OR "all.art blockchain" OR "$AART token" OR "${query}"`;
  }
  
  // Check for other domain patterns
  const domainMatch = query.match(/(\w+\.\w+)/);
  if (domainMatch) {
    const domain = domainMatch[1];
    return `site:${domain} OR "${domain}" OR "${query}"`;
  }
  
  // Crypto/blockchain specific optimization
  if (queryLower.includes('token') || queryLower.includes('crypto') || queryLower.includes('blockchain')) {
    return `${query} OR "${query} cryptocurrency" OR "${query} token project"`;
  }
  
  return query; // Return original if no optimization needed
}

// Check if query should use freshness parameter
function shouldUseFreshness(query: string): boolean {
  const freshnessTriggers = ['latest', 'recent', 'new', 'today', 'current', 'price', 'news'];
  return freshnessTriggers.some(trigger => query.toLowerCase().includes(trigger));
}

// Enhanced quality filtering with domain-specific logic
function enhancedFilterForQuality(results: any[], query: string, options: any = {}): any[] {
  const maxResults = options.maxResults || 5;
  const queryLower = query.toLowerCase();
  
  return results
    .filter(result => {
      // Basic quality checks
      const title = result.title?.toLowerCase() || '';
      const description = result.description?.toLowerCase() || '';
      const url = result.url?.toLowerCase() || '';
      
      if (!title || !description || !url) return false;
      if (!options.includeAdult && result.family_friendly === false) return false;
      if (description.length < 20) return false;
      if (url.includes('malware') || url.includes('phishing')) return false;
      
      return true;
    })
    .sort((a, b) => {
      // Enhanced sorting with domain relevance
      const scoreA = calculateRelevanceScore(a, query);
      const scoreB = calculateRelevanceScore(b, query);
      return scoreB - scoreA;
    })
    .slice(0, maxResults);
}

// Calculate relevance score for better ranking
function calculateRelevanceScore(result: any, query: string): number {
  let score = 0;
  const queryTerms = query.toLowerCase().split(/\s+/);
  const title = result.title?.toLowerCase() || '';
  const description = result.description?.toLowerCase() || '';
  const url = result.url?.toLowerCase() || '';
  
  // Domain match gets highest score
  if (isDomainSpecificQuery(query)) {
    const domain = extractDomain(query);
    if (url.includes(domain)) score += 100;
  }
  
  // Title matches
  queryTerms.forEach(term => {
    if (title.includes(term)) score += 10;
    if (description.includes(term)) score += 5;
    if (url.includes(term)) score += 3;
  });
  
  // Exact phrase match
  if (title.includes(query.toLowerCase())) score += 20;
  if (description.includes(query.toLowerCase())) score += 10;
  
  return score;
}

// Check if query is domain-specific
function isDomainSpecificQuery(query: string): boolean {
  return /\w+\.\w+/.test(query) || query.toLowerCase().includes('site:');
}

// Extract domain from query
function extractDomain(query: string): string {
  const match = query.match(/(\w+\.\w+)/);
  return match ? match[1] : '';
}

// Get domain-specific query type
function getDomainSpecificType(query: string): string {
  if (query.toLowerCase().includes('all.art')) return 'blockchain_nft';
  if (query.toLowerCase().includes('token')) return 'cryptocurrency';
  if (query.toLowerCase().includes('invest')) return 'investment';
  return 'general';
}

// Enhanced fallback with domain-specific information
function generateEnhancedFallback(query: string): FormattedSearchResult[] {
  const queryLower = query.toLowerCase();
  
  // Domain-specific fallbacks
  if (queryLower.includes('all.art')) {
    return [
      {
        title: 'ALL.ART Protocol - Web3 Solutions for Real World Assets',
        description: 'ALL.ART is a collective of builders creating innovative Web3 products including NFT marketplaces, tokenization platforms, and blockchain infrastructure on Solana. Features $AART token ecosystem.',
        url: 'https://all.art'
      },
      {
        title: 'ALL.ART ($AART) Token Information',
        description: 'Learn about the $AART token powering the ALL.ART ecosystem. Used for trading fees, staking, and accessing premium features across ALL.ART products including SolSea marketplace.',
        url: 'https://coinmarketcap.com/currencies/all-art-protocol/'
      },
      {
        title: 'ALL.ART Protocol Documentation',
        description: 'Technical documentation for ALL.ART Protocol covering NFT-PRO standards, embedded license rights, and creator economies on Solana blockchain.',
        url: 'https://docs.all.art'
      },
      {
        title: 'SolSea - NFT Marketplace by ALL.ART',
        description: 'Open NFT marketplace on Solana featuring embedded licenses in NFTs. Create, trade, and collect NFTs with reduced fees when staking $AART tokens.',
        url: 'https://solsea.io'
      },
      {
        title: 'ALL.ART Investment Analysis & Token Research',
        description: 'Comprehensive analysis of ALL.ART Protocol investment potential, tokenomics, partnerships with Coca-Cola HBC, Solana grants, and ecosystem growth prospects.',
        url: 'https://example-analysis.com/all-art-investment'
      }
    ];
  }
  
  // Generic fallback using existing logic
  return generateUniversalMockData(query);
}

// Universal fallback data generator
function generateUniversalMockData(query: string): FormattedSearchResult[] {
  // Generate contextually relevant fallback based on query analysis
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);
  
  // Detect query category for better fallback
  let category = 'general';
  if (queryWords.some(word => ['news', 'latest', 'today', 'breaking'].includes(word))) {
    category = 'news';
  } else if (queryWords.some(word => ['buy', 'shop', 'price', 'product', 'store'].includes(word))) {
    category = 'commerce';
  } else if (queryWords.some(word => ['how', 'tutorial', 'guide', 'learn', 'education'].includes(word))) {
    category = 'educational';
  } else if (queryWords.some(word => ['health', 'medical', 'symptoms', 'treatment'].includes(word))) {
    category = 'health';
  } else if (queryWords.some(word => ['recipe', 'cook', 'food', 'ingredients'].includes(word))) {
    category = 'food';
  }

  // Generate fallback results based on category
  const fallbackTemplates = {
    news: [
      { title: `Breaking: ${query} - Latest Updates`, url: 'https://example-news.com', description: `Latest breaking news and updates about ${query}. Stay informed with real-time coverage.` },
      { title: `${query} News Today`, url: 'https://example-today.com', description: `Today's top stories and developments related to ${query}.` },
      { title: `${query} Analysis & Reports`, url: 'https://example-analysis.com', description: `In-depth analysis and expert reports on ${query}.` }
    ],
    commerce: [
      { title: `${query} - Best Deals & Reviews`, url: 'https://example-shopping.com', description: `Find the best deals, prices, and customer reviews for ${query}.` },
      { title: `Buy ${query} Online`, url: 'https://example-store.com', description: `Shop ${query} with fast delivery and competitive prices.` },
      { title: `${query} Comparison & Buying Guide`, url: 'https://example-guide.com', description: `Compare products and find the perfect ${query} for your needs.` }
    ],
    educational: [
      { title: `How to ${query} - Complete Guide`, url: 'https://example-guide.com', description: `Step-by-step guide and tutorial on ${query}.` },
      { title: `${query} Tutorial & Tips`, url: 'https://example-tutorial.com', description: `Learn ${query} with expert tips and practical examples.` },
      { title: `${query} Course & Training`, url: 'https://example-education.com', description: `Professional training and courses on ${query}.` }
    ],
    health: [
      { title: `${query} - Medical Information`, url: 'https://example-health.com', description: `Reliable medical information and resources about ${query}.` },
      { title: `${query} Symptoms & Treatment`, url: 'https://example-medical.com', description: `Understanding symptoms, treatment options, and care for ${query}.` },
      { title: `${query} Health Guide`, url: 'https://example-wellness.com', description: `Comprehensive health guide and wellness information for ${query}.` }
    ],
    food: [
      { title: `${query} Recipe & Cooking Tips`, url: 'https://example-recipe.com', description: `Delicious ${query} recipes with step-by-step cooking instructions.` },
      { title: `Best ${query} Restaurants & Reviews`, url: 'https://example-dining.com', description: `Top-rated restaurants and dining options for ${query}.` },
      { title: `${query} Nutrition & Health Benefits`, url: 'https://example-nutrition.com', description: `Nutritional information and health benefits of ${query}.` }
    ],
    general: [
      { title: `${query} - Complete Information`, url: 'https://example-info.com', description: `Comprehensive information and resources about ${query}.` },
      { title: `${query} Guide & Resources`, url: 'https://example-resources.com', description: `Helpful guides, tools, and resources related to ${query}.` },
      { title: `Everything About ${query}`, url: 'https://example-complete.com', description: `Complete overview and detailed information on ${query}.` }
    ]
  };

  const templates = fallbackTemplates[category as keyof typeof fallbackTemplates] || fallbackTemplates.general;
  
  return templates.map(template => ({
    title: template.title,
    description: template.description,
    url: template.url
  }));
} 