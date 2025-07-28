import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { oracleId, operation, metadata } = req.body;
  const timestamp = new Date().toISOString();

  try {
    // Simple logging for now - could be enhanced later
    console.log('Oracle Usage Tracked:', {
      oracleId,
      operation,
      timestamp,
      metadata
    });
    
    // You could also write to a file or external service here
    // For now, just return success
    
    return res.status(200).json({ 
      success: true,
      recorded: { oracleId, operation, timestamp }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Unknown error occurred';
      
    console.error('Error tracking oracle usage:', errorMessage);
    
    return res.status(500).json({ 
      error: 'Failed to track oracle usage',
      details: errorMessage
    });
  }
} 