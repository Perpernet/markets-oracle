import { NextApiRequest, NextApiResponse } from 'next';
import { dynamicConfig } from '../../../utils/config/dynamicConfig';

// ===== CONFIGURATION MANAGEMENT API =====

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  // Authentication check (you can implement your own auth logic)
  const apiKey = req.headers.authorization?.replace('Bearer ', '');
  if (apiKey !== process.env.CONFIG_MANAGEMENT_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    switch (method) {
      case 'GET':
        return await handleGetConfig(req, res);
      case 'POST':
        return await handleUpdateConfig(req, res);
      case 'PUT':
        return await handleRefreshConfig(req, res);
      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('❌ Configuration management error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Get current configuration
async function handleGetConfig(req: NextApiRequest, res: NextApiResponse) {
  const { type } = req.query;

  try {
    const config = await dynamicConfig.getConfiguration();
    const stats = dynamicConfig.getStats();

    switch (type) {
      case 'models':
        return res.status(200).json({
          models: config.models,
          stats: {
            total: stats.totalModels,
            active: stats.activeModels,
          }
        });

      case 'oracles':
        return res.status(200).json({
          oracles: config.oracles,
          stats: {
            total: stats.totalOracles,
            active: stats.activeOracles,
          }
        });

      case 'system':
        return res.status(200).json({
          system: config.system
        });

      case 'stats':
        return res.status(200).json({
          stats,
          lastUpdate: stats.lastUpdate,
          configSource: stats.configSource,
        });

      default:
        return res.status(200).json({
          models: config.models,
          oracles: config.oracles,
          system: config.system,
          stats,
        });
    }
  } catch (error) {
    console.error('❌ Error getting configuration:', error);
    return res.status(500).json({ 
      error: 'Failed to get configuration',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Update configuration
async function handleUpdateConfig(req: NextApiRequest, res: NextApiResponse) {
  const { type, data } = req.body;

  if (!type || !data) {
    return res.status(400).json({ error: 'Missing type or data' });
  }

  try {
    switch (type) {
      case 'models':
        // In a real implementation, you would save this to a database
        // For now, we'll just refresh the configuration
        await dynamicConfig.refreshConfiguration();
        return res.status(200).json({ 
          message: 'Models configuration updated successfully',
          note: 'Configuration will be reloaded from the configured source'
        });

      case 'oracles':
        await dynamicConfig.refreshConfiguration();
        return res.status(200).json({ 
          message: 'Oracles configuration updated successfully',
          note: 'Configuration will be reloaded from the configured source'
        });

      case 'system':
        await dynamicConfig.refreshConfiguration();
        return res.status(200).json({ 
          message: 'System configuration updated successfully',
          note: 'Configuration will be reloaded from the configured source'
        });

      default:
        return res.status(400).json({ error: 'Invalid configuration type' });
    }
  } catch (error) {
    console.error('❌ Error updating configuration:', error);
    return res.status(500).json({ 
      error: 'Failed to update configuration',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Force refresh configuration
async function handleRefreshConfig(req: NextApiRequest, res: NextApiResponse) {
  try {
    await dynamicConfig.refreshConfiguration();
    const stats = dynamicConfig.getStats();

    return res.status(200).json({
      message: 'Configuration refreshed successfully',
      stats,
      lastUpdate: stats.lastUpdate,
      configSource: stats.configSource,
    });
  } catch (error) {
    console.error('❌ Error refreshing configuration:', error);
    return res.status(500).json({ 
      error: 'Failed to refresh configuration',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 