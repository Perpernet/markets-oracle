// 🧪 Knowledge Base Test API
// Platform AI Agents - Test endpoint for debugging

import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    console.log('🧪 Knowledge Base Test API called');
    
    return res.status(200).json({
      success: true,
      message: 'Knowledge Base API is working!',
      timestamp: new Date().toISOString(),
      headers: {
        'x-service-mode': req.headers['x-service-mode'],
        'x-user-id': req.headers['x-user-id']
      }
    });
  } catch (error) {
    console.error('❌ Test API Error:', error);
    
    return res.status(500).json({
      success: false,
      message: 'Test API error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 