import { NextApiRequest, NextApiResponse } from 'next';

// Configure body size limits for testing
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb', // Allow up to 50MB for testing
    },
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const bodySize = JSON.stringify(req.body).length;
    const bodySizeMB = (bodySize / 1024 / 1024).toFixed(2);
    
    console.log(`📊 Test API received payload: ${bodySizeMB}MB (${bodySize.toLocaleString()} bytes)`);
    
    return res.status(200).json({
      success: true,
      message: 'Body size test successful',
      bodySize: bodySize,
      bodySizeMB: bodySizeMB,
      hasFiles: req.body.files ? req.body.files.length : 0,
      fileCount: req.body.files ? req.body.files.length : 0
    });
  } catch (error) {
    console.error('❌ Body size test failed:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 