// 🗄️ Knowledge Base Documents API
// Platform AI Agents - Document Management Endpoint

import { NextApiRequest, NextApiResponse } from 'next';
import { documentStore } from '../../../utils/knowledgeBase/documentStore';
import { 
  KnowledgeBaseDocument, 
  DocumentListResponse,
  KnowledgeBaseError 
} from '../../../types/knowledgeBase';

/**
 * Knowledge Base Documents API
 * Platform AI Agents - CRUD operations for user documents
 * 
 * GET    /api/knowledge-base/documents     - List user documents
 * GET    /api/knowledge-base/documents/:id - Get specific document
 * DELETE /api/knowledge-base/documents/:id - Delete document
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<KnowledgeBaseDocument | KnowledgeBaseDocument[] | DocumentListResponse | KnowledgeBaseError>
) {
  try {
    // Only allow Platform AI Agents mode
    const serviceMode = req.headers['x-service-mode'] || req.query.serviceMode;
    if (serviceMode !== 'custom-agents') {
      return res.status(403).json({
        code: 'SERVICE_MODE_REQUIRED',
        message: 'Knowledge base features are only available in Platform AI Agents mode',
        timestamp: new Date()
      });
    }

    // Get user ID from request (placeholder - will be implemented with auth)
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    if (!userId) {
      return res.status(401).json({
        code: 'USER_ID_REQUIRED',
        message: 'User ID is required for knowledge base operations',
        timestamp: new Date()
      });
    }

    const { method } = req;

    switch (method) {
      case 'GET':
        return await handleGetDocuments(req, res, userId);
      
      case 'DELETE':
        return await handleDeleteDocument(req, res, userId);
      
      default:
        return res.status(405).json({
          code: 'METHOD_NOT_ALLOWED',
          message: `Method ${method} not allowed`,
          timestamp: new Date()
        });
    }

  } catch (error) {
    console.error('❌ Knowledge Base Documents API Error:', error);
    
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An error occurred while processing the request',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date()
    });
  }
}

/**
 * Handle GET requests - List documents or get specific document
 */
async function handleGetDocuments(
  req: NextApiRequest,
  res: NextApiResponse<KnowledgeBaseDocument | KnowledgeBaseDocument[] | DocumentListResponse | KnowledgeBaseError>,
  userId: string
) {
  const { id, page = '1', limit = '20' } = req.query;

  // Get specific document
  if (id && typeof id === 'string') {
    try {
      const document = await documentStore.getDocument(id, userId);
      
      if (!document) {
        return res.status(404).json({
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
          timestamp: new Date()
        });
      }

      return res.status(200).json(document);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Access denied')) {
        return res.status(403).json({
          code: 'ACCESS_DENIED',
          message: 'Access denied: Document does not belong to user',
          timestamp: new Date()
        });
      }
      throw error;
    }
  }

  // List documents
  try {
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    
    // Validate pagination parameters
    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        code: 'INVALID_PAGINATION',
        message: 'Invalid pagination parameters. Page must be >= 1, limit must be between 1 and 100',
        timestamp: new Date()
      });
    }

    const documents = await documentStore.getUserDocuments(userId, pageNum, limitNum);
    const total = await documentStore.getUserDocumentCount(userId);

    const response: DocumentListResponse = {
      documents,
      total,
      page: pageNum,
      limit: limitNum
    };

    return res.status(200).json(response);
  } catch (error) {
    throw error;
  }
}

/**
 * Handle DELETE requests - Delete document
 */
async function handleDeleteDocument(
  req: NextApiRequest,
  res: NextApiResponse<{ success: boolean; message: string } | KnowledgeBaseError>,
  userId: string
) {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      code: 'DOCUMENT_ID_REQUIRED',
      message: 'Document ID is required for deletion',
      timestamp: new Date()
    });
  }

  try {
    await documentStore.deleteDocument(id, userId);
    
    return res.status(200).json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Document not found')) {
        return res.status(404).json({
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
          timestamp: new Date()
        });
      }
      
      if (error.message.includes('Access denied')) {
        return res.status(403).json({
          code: 'ACCESS_DENIED',
          message: 'Access denied: Document does not belong to user',
          timestamp: new Date()
        });
      }
    }
    
    throw error;
  }
}

/**
 * Configure API response size limits
 */
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb', // Limit for any potential body parsing
    },
    responseLimit: false, // No limit on response size
  },
}; 