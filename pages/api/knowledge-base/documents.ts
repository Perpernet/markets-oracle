// 📋 Knowledge Base Documents API
// Platform AI Agents - List uploaded documents

import { NextApiRequest, NextApiResponse } from 'next';
import { getUserDocuments } from './upload';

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

    // Get user documents
    const documents = await getUserDocuments(userId);

    console.log(`✅ Found ${documents.length} documents for user: ${userId}`);

    return res.status(200).json({
      success: true,
      documents: documents,
      total: documents.length,
      storage: 'memory' // Will be 'vercel' in production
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