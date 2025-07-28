import { NextApiRequest, NextApiResponse } from 'next';
import { documentSessionManager } from '../../../utils/documentSessionManager';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const stats = documentSessionManager.getStats();
    
    res.status(200).json(stats);
  } catch (error) {
    console.error('Error getting session stats:', error);
    res.status(500).json({
      error: 'Failed to get session statistics',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 