// 🔍 Knowledge Base Search API
// Platform AI Agents - Search uploaded documents

import { NextApiRequest, NextApiResponse } from 'next';

// Simple in-memory storage for documents (shared with documents API)
const documentStorage = new Map<string, any[]>();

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
        message: 'User ID is required',
        error: 'USER_ID_REQUIRED'
      });
    }

    // Get search query
    const { query } = req.query;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required',
        error: 'QUERY_REQUIRED'
      });
    }

    console.log(`🔍 Searching documents for user: ${userId}, query: "${query}"`);

    // Get user documents
    const userDocuments = documentStorage.get(userId) || [];
    
    if (userDocuments.length === 0) {
      return res.status(200).json({
        success: true,
        results: [],
        total: 0,
        message: 'No documents found for user'
      });
    }

    // Perform simple keyword search
    const searchResults = performKeywordSearch(userDocuments, query);
    
    console.log(`✅ Search completed: ${searchResults.length} results found`);

    return res.status(200).json({
      success: true,
      results: searchResults,
      total: searchResults.length,
      query: query
    });

  } catch (error) {
    console.error('❌ Knowledge Base Search API Error:', error);
    
    return res.status(500).json({
      success: false,
      message: 'An error occurred while searching documents',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Perform keyword-based search on documents
 */
function performKeywordSearch(documents: any[], query: string): any[] {
  const results = [];
  const lowerQuery = query.toLowerCase();
  const queryWords = lowerQuery.split(/\s+/).filter(word => word.length > 2);
  
  for (const document of documents) {
    let score = 0;
    let matchedContent = '';
    
    // Search in document name
    if (document.name && document.name.toLowerCase().includes(lowerQuery)) {
      score += 10;
      matchedContent += `Document name: ${document.name}\n`;
    }
    
    // Search in document content (if available)
    if (document.content) {
      const lowerContent = document.content.toLowerCase();
      
      // Check for exact phrase match
      if (lowerContent.includes(lowerQuery)) {
        score += 20;
        const startIndex = lowerContent.indexOf(lowerQuery);
        const endIndex = Math.min(startIndex + 200, document.content.length);
        matchedContent += `Content: ${document.content.substring(startIndex, endIndex)}...\n`;
      }
      
      // Check for individual word matches
      for (const word of queryWords) {
        if (lowerContent.includes(word)) {
          score += 5;
          const wordIndex = lowerContent.indexOf(word);
          const startIndex = Math.max(0, wordIndex - 100);
          const endIndex = Math.min(wordIndex + 200, document.content.length);
          matchedContent += `Keyword "${word}": ${document.content.substring(startIndex, endIndex)}...\n`;
        }
      }
    }
    
    // If we found matches, add to results
    if (score > 0) {
      results.push({
        documentId: document.id,
        filename: document.name,
        score: score,
        matchedContent: matchedContent.trim(),
        fileType: document.type,
        fileSize: document.size
      });
    }
  }
  
  // Sort by score (highest first) and limit results
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// Export function to add documents to storage (called by upload API)
export function addDocumentToSearchStorage(userId: string, document: any) {
  if (!documentStorage.has(userId)) {
    documentStorage.set(userId, []);
  }
  
  const userDocs = documentStorage.get(userId)!;
  userDocs.push(document);
  
  console.log(`📚 Added document to search storage for user ${userId}: ${document.name}`);
} 