// Semantic Document Search API (AI Architect's Approach)
import { NextApiRequest, NextApiResponse } from 'next';
import { vectorDatabase } from '../../utils/vectorDatabase';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { query, filters, documentId } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    console.log(`🔍 Semantic document search: "${query}"`);
    console.log(`📄 Document ID: ${documentId || 'All documents'}`);
    console.log(`🔧 Filters:`, filters || 'None');

    // Perform semantic search
    const searchResults = await vectorDatabase.search(query, filters);

    // Filter by document ID if specified
    const filteredResults = documentId 
      ? searchResults.filter(result => result.metadata.documentId === documentId)
      : searchResults;

    // Format results for response
    const formattedResults = filteredResults.map(result => ({
      id: result.id,
      content: result.content,
      similarity: result.similarity,
      type: result.metadata.type,
      documentId: result.metadata.documentId,
      pageId: result.metadata.pageId,
      sectionId: result.metadata.sectionId,
      semanticTags: result.metadata.semanticTags
    }));

    // Get vector database statistics
    const stats = vectorDatabase.getStats();

    console.log(`✅ Search completed: ${formattedResults.length} results`);
    console.log(`📊 Database stats: ${stats.totalEmbeddings} embeddings, ${stats.documentCount} documents`);

    res.status(200).json({
      query,
      results: formattedResults,
      totalResults: formattedResults.length,
      databaseStats: stats,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error in semantic document search:', error);
    
    res.status(500).json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
} 