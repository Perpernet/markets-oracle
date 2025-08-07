// 🔥 Knowledge Base Upload API
// Platform AI Agents - Industry Standard Document Upload

import { NextApiRequest, NextApiResponse } from 'next';
import { DocumentUploadResponse, DocumentStatus } from '../../../types/knowledgeBase';
import { documentProcessor } from '../../../utils/rag/DocumentProcessor';
import { databaseManager } from '../../../utils/storage/DatabaseManager';

// Global error handler for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Promise Rejection:', reason);
  console.error('🔍 Promise:', promise);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

/**
 * Knowledge Base Upload API
 * Platform AI Agents - Handle document uploads and processing
 *
 * POST /api/knowledge-base/upload - Upload and process document
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DocumentUploadResponse>
) {
  try {
    console.log('🔥 Knowledge Base Upload API called');

    // Neutral upload - no hardcoded service mode restrictions
    // Let users upload in any mode they choose

    // Only allow POST method
    if (req.method !== 'POST') {
      return res.status(405).json({
        success: false,
        status: 'error' as DocumentStatus,
        message: `Method ${req.method} not allowed. Only POST is supported.`,
        error: 'METHOD_NOT_ALLOWED'
      });
    }

    // Get user ID from request
    const userId = req.headers['x-user-id'] as string || 'demo-user';

    if (!userId) {
      return res.status(401).json({
        success: false,
        status: 'error' as DocumentStatus,
        message: 'User ID is required for document upload',
        error: 'USER_ID_REQUIRED'
      });
    }

    console.log(`🔥 Processing upload for user: ${userId}`);

    // Handle file upload
    const uploadResult = await handleFileUpload(req, userId);

    console.log('✅ Upload completed successfully');
    return res.status(200).json(uploadResult);

  } catch (error) {
    console.error('❌ Knowledge Base Upload API Error:', error);

    return res.status(500).json({
      success: false,
      status: 'error' as DocumentStatus,
      message: 'An error occurred during document upload',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Handle file upload and processing
 */
async function handleFileUpload(
  req: NextApiRequest,
  userId: string
): Promise<DocumentUploadResponse> {
  const startTime = Date.now();

  try {
    console.log('📄 Parsing request body...');

    // Parse request body
    const { file, metadata } = req.body || {};

    if (!file) {
      console.log('❌ No file in request body');
      return {
        success: false,
        status: 'error' as DocumentStatus,
        message: 'No file provided',
        error: 'File is required for upload'
      };
    }

    console.log(`📄 Processing upload for user: ${userId}, file: ${file.name}`);

    // Validate file
    if (!file.name || !file.content) {
      console.log('❌ Invalid file data');
      return {
        success: false,
        status: 'error' as DocumentStatus,
        message: 'Invalid file data',
        error: 'File name and content are required'
      };
    }

    console.log('📄 Creating file object for processing...');

    // Create a file object for the document processor
    const fileObject = {
      name: file.name,
      content: file.content,
      type: file.type || 'text/plain',
      size: file.size || file.content.length,
    };

    console.log('🚀 Processing document with advanced processor...');

    // Process document with advanced processor
    const processingResult = await documentProcessor.processDocument(
      fileObject,
      userId,
      {
        extractMetadata: true,
        generateSummary: true,
        preserveFormatting: true,
      }
    );

    if (!processingResult.success) {
      console.log('❌ Document processing failed:', processingResult.error);
      return {
        success: false,
        status: 'error' as DocumentStatus,
        message: 'Document processing failed',
        error: processingResult.error || 'PROCESSING_FAILED'
      };
    }

    console.log('💾 Storing document in database...');

    // Store in database
    await databaseManager.storeDocument(processingResult.document!);

    const processingTime = Date.now() - startTime;

    console.log(`✅ File uploaded and processed successfully: ${file.name} (${processingTime}ms)`);

    return {
      success: true,
      status: 'indexed' as DocumentStatus,
      message: 'File uploaded and processed successfully',
      document: {
        id: processingResult.document!.id,
        filename: processingResult.document!.metadata.filename,
        status: 'indexed' as DocumentStatus,
        uploadDate: processingResult.document!.createdAt,
        metadata: processingResult.metadata,
        processingTime,
      }
    };

  } catch (error) {
    console.error('❌ File upload processing error:', error);
    return {
      success: false,
      status: 'error' as DocumentStatus,
      message: 'An error occurred during file processing',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Generate a unique document ID
 */
function generateDocumentId(filename: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  const sanitizedFilename = filename.replace(/[^a-zA-Z0-9]/g, '_');
  return `doc_${timestamp}_${random}_${sanitizedFilename}`;
}

/**
 * Configure API for file uploads
 */
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb', // Allow large file uploads
    },
    responseLimit: false,
  },
}; 