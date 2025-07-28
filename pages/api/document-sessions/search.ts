import { NextApiRequest, NextApiResponse } from 'next';
import { documentSessionManager } from '../../../utils/documentSessionManager';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { sessionId, query } = req.body;

    if (!sessionId || !query) {
      return res.status(400).json({ error: 'Session ID and query are required' });
    }

    console.log(`🔍 Searching session ${sessionId} for: "${query}"`);

    // Search for relevant chunks in the session
    const results = documentSessionManager.searchSession(sessionId, query);
    
    // Add conversation context
    documentSessionManager.addConversationContext(sessionId, `User searched for: ${query}`);

    console.log(`🔍 Found ${results.length} relevant chunks`);

    res.status(200).json({
      sessionId,
      query,
      results: results.map(chunk => ({
        id: chunk.id,
        content: chunk.content,
        wordCount: chunk.wordCount,
        sectionType: chunk.metadata.sectionType,
        keywords: chunk.metadata.keywords,
        relevance: 'high' // This would be calculated based on search relevance
      })),
      totalResults: results.length
    });

  } catch (error) {
    console.error('Error searching session:', error);
    res.status(500).json({
      error: 'Failed to search session',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 