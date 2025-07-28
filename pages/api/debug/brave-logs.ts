import { NextApiRequest, NextApiResponse } from 'next';
import { braveLogger } from '../../../utils/braveLogger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { limit = '10', stats = 'false' } = req.query;
    const limitNum = parseInt(limit as string, 10);
    
    if (stats === 'true') {
      // Return log statistics
      const stats = braveLogger.getLogStats();
      return res.status(200).json({
        success: true,
        stats,
        timestamp: new Date().toISOString()
      });
    } else {
      // Return recent logs
      const logs = braveLogger.getRecentLogs(limitNum);
      return res.status(200).json({
        success: true,
        logs,
        count: logs.length,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('❌ Error retrieving Brave logs:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
} 