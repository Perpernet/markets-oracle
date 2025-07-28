import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { query } = req.body;
  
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
    
    const response = await axios.get('https://api.search.brave.com/res/v1/web/search', {
      params: {
        q: processedQuery,
        count: 10 // Increased count for better results
      },
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY
      },
      timeout: 5000
    });
    
    console.log('🌐 Brave Search API Response Status:', response.status);
    console.log('🌐 Brave Search API Response Data:', {
      hasResults: !!response.data?.results,
      resultCount: response.data?.results?.length || 0,
      hasQuery: !!response.data?.query,
      query: response.data?.query
    });

    return res.status(200).json({
      data: response.data,
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0.003,
        timestamp: new Date().toISOString()
      }
    });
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