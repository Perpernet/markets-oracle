// 🔍 Knowledge Base Search API
// Platform AI Agents - Industry Standard Document Search

import { NextApiRequest, NextApiResponse } from 'next';
import { searchEngine } from '../../../utils/rag/SearchEngine';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    console.log('🔍 Knowledge Base Search API called');

    // Only allow Platform AI Agents mode
    const serviceMode = req.headers['x-service-mode'] || req.query.serviceMode;
    if (serviceMode !== 'custom-agents') {
      return res.status(403).json({
        success: false,
        message: 'Knowledge base search is only available in Platform AI Agents mode',
        error: 'SERVICE_MODE_REQUIRED'
      });
    }

    // Get user ID from request
    const userId = req.headers['x-user-id'] as string || 'demo-user';

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User ID is required for document search',
        error: 'USER_ID_REQUIRED'
      });
    }

    // Get search query from query params or request body
    let query = req.query.query as string;
    
    // If not in query params, try request body
    if (!query && req.body && req.body.query) {
      query = req.body.query;
    }

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required',
        error: 'QUERY_REQUIRED'
      });
    }

    console.log(`🔍 Performing search for user: ${userId}, query: "${query}"`);

    // Get search parameters
    const limit = parseInt(req.query.limit as string) || 5;
    const filters = {
      userId,
      ...req.body.filters,
    };

    // Perform advanced search
    const searchResponse = await searchEngine.search(query, filters, {
      limit,
      includeMetadata: true,
      sortBy: 'relevance',
    });

    console.log(`✅ Search completed: ${searchResponse.results.length} results found`);

    // Ensure we have a valid response structure
    const safeResults = searchResponse.results || [];
    const safeMetrics = searchResponse.metrics || {
      totalResults: 0,
      searchTime: 0,
      semanticResults: 0,
      keywordResults: 0,
      filteredResults: 0,
      cacheHit: false,
    };

    return res.status(200).json({
      success: true,
      results: safeResults.map(result => ({
        id: result.id,
        content: result.content,
        matchedContent: result.matchedContent,
        documentName: result.documentName,
        score: result.score,
        metadata: result.metadata,
      })),
      metrics: safeMetrics,
      suggestions: searchResponse.suggestions || [],
      facets: searchResponse.facets || {},
    });

  } catch (error) {
    console.error('❌ Knowledge Base Search API Error:', error);

    return res.status(500).json({
      success: false,
      message: 'An error occurred during document search',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 