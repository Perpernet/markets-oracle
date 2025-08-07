// 📋 Knowledge Base Documents API
// Platform AI Agents - List uploaded documents

import { NextApiRequest, NextApiResponse } from 'next';

// Use shared document storage
import { getDocumentsForUser } from '../../../utils/persistentDocumentStorage';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    console.log('📋 Knowledge Base Documents API called');

    // Only allow Platform AI Agents mode
    const serviceMode = req.headers['x-service-mode'] || req.query.serviceMode;
    if (serviceMode !== 'custom-agents') {
      return res.status(403).json({
        success: false,
        status: 'error',
        message: 'Knowledge base documents are only available in Platform AI Agents mode',
        error: 'SERVICE_MODE_REQUIRED'
      });
    }

    // Get user ID from request
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        status: 'error',
        message: 'User ID is required',
        error: 'USER_ID_REQUIRED'
      });
    }

    console.log(`📋 Getting documents for user: ${userId}`);

    // Get documents from shared storage
    const userDocuments = getDocumentsForUser(userId);
    
    console.log(`✅ Found ${userDocuments.length} documents for user: ${userId}`);

    // Add caching headers to reduce API calls
    const etag = `"${userDocuments.length}-${userDocuments.reduce((sum, doc) => sum + doc.id.length, 0)}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=30'); // Cache for 30 seconds
    
    // Check if client has cached version
    const ifNoneMatch = req.headers['if-none-match'];
    if (ifNoneMatch === etag) {
      return res.status(304).end(); // Not Modified
    }

    return res.status(200).json({
      success: true,
      documents: userDocuments,
      total: userDocuments.length,
      storage: 'memory'
    });

  } catch (error) {
    console.error('❌ Knowledge Base Documents API Error:', error);
    
    return res.status(500).json({
      success: false,
      status: 'error',
      message: 'An error occurred while fetching documents',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Export function to add documents to storage (called by upload API)
export function addDocumentToStorage(userId: string, document: any) {
  // Use the persistent storage function
  const { addDocumentToStorage: addToPersistentStorage } = require('../../../utils/persistentDocumentStorage');
  addToPersistentStorage(userId, document);
} 