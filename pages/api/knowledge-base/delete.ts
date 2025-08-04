// 🗑️ Knowledge Base Delete API
// Platform AI Agents - Bulk document deletion

import { NextApiRequest, NextApiResponse } from 'next';
import { getDocumentsForUser, removeDocumentFromStorage, clearUserStorage } from '../../../utils/persistentDocumentStorage';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    console.log('🗑️ Knowledge Base Delete API called');

    // Only allow Platform AI Agents mode
    const serviceMode = req.headers['x-service-mode'] || req.query.serviceMode;
    if (serviceMode !== 'custom-agents') {
      return res.status(403).json({
        success: false,
        status: 'error',
        message: 'Knowledge base deletion is only available in Platform AI Agents mode',
        error: 'SERVICE_MODE_REQUIRED'
      });
    }

    // Only allow DELETE method
    if (req.method !== 'DELETE') {
      return res.status(405).json({
        success: false,
        status: 'error',
        message: `Method ${req.method} not allowed. Only DELETE is supported.`,
        error: 'METHOD_NOT_ALLOWED'
      });
    }

    // Get user ID from request
    const userId = req.headers['x-user-id'] as string || 'demo-user';
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        status: 'error',
        message: 'User ID is required for document deletion',
        error: 'USER_ID_REQUIRED'
      });
    }

    console.log(`🗑️ Processing deletion for user: ${userId}`);

    // Parse request body
    const { documentIds, deleteAll } = req.body || {};

    if (deleteAll) {
      // Delete all documents for the user
      console.log(`🗑️ Deleting all documents for user: ${userId}`);
      
      try {
        clearUserStorage(userId);
        
        console.log(`✅ All documents deleted for user: ${userId}`);
        
        return res.status(200).json({
          success: true,
          message: 'All documents deleted successfully',
          deletedCount: 'all',
          remainingCount: 0
        });
      } catch (error) {
        console.error('❌ Error deleting all documents:', error);
        return res.status(500).json({
          success: false,
          status: 'error',
          message: 'Failed to delete all documents',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    // Delete specific documents
    if (!documentIds || !Array.isArray(documentIds) || documentIds.length === 0) {
      return res.status(400).json({
        success: false,
        status: 'error',
        message: 'Document IDs array is required for deletion',
        error: 'DOCUMENT_IDS_REQUIRED'
      });
    }

    console.log(`🗑️ Deleting ${documentIds.length} documents:`, documentIds);

    // Get current documents
    const currentDocuments = getDocumentsForUser(userId);
    const documentsToDelete = currentDocuments.filter(doc => documentIds.includes(doc.id));
    
    if (documentsToDelete.length === 0) {
      return res.status(404).json({
        success: false,
        status: 'error',
        message: 'No documents found with the provided IDs',
        error: 'DOCUMENTS_NOT_FOUND'
      });
    }

    // Delete each document
    let deletedCount = 0;
    const errors: string[] = [];

    for (const document of documentsToDelete) {
      try {
        removeDocumentFromStorage(userId, document.id);
        deletedCount++;
        console.log(`✅ Deleted document: ${document.name} (${document.id})`);
      } catch (error) {
        const errorMsg = `Failed to delete ${document.name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(`❌ ${errorMsg}`);
      }
    }

    // Get remaining documents count
    const remainingDocuments = getDocumentsForUser(userId);
    const remainingCount = remainingDocuments.length;

    console.log(`✅ Deletion completed: ${deletedCount} deleted, ${remainingCount} remaining`);

    if (errors.length > 0) {
      return res.status(207).json({
        success: true,
        message: `Deletion completed with ${errors.length} errors`,
        deletedCount,
        remainingCount,
        errors
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Documents deleted successfully',
      deletedCount,
      remainingCount
    });

  } catch (error) {
    console.error('❌ Knowledge Base Delete API Error:', error);
    
    return res.status(500).json({
      success: false,
      status: 'error',
      message: 'An error occurred during document deletion',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 