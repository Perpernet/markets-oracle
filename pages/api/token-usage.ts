import { NextApiRequest, NextApiResponse } from 'next';

// Server-side token management using Next.js API routes
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Get user from session/JWT
  const userId = req.headers.authorization?.split(' ')[1]; // Example, you'd use proper auth
  
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    // Mock function to get user tier and usage
    const { tier, usage } = await getUserTierAndUsage(userId);
    
    if (tier === 'free' && usage >= 500) {
      return res.status(402).json({
        error: 'Token limit exceeded',
        message: 'You have reached your free tier limit of 500 tokens. Please upgrade to continue.',
        code: 'token_limit_exceeded'
      });
    }
    
    // Return usage info
    return res.status(200).json({ 
      tier, 
      usage,
      remaining: tier === 'free' ? 500 - usage : null,
      unlimited: tier === 'premium'
    });
  } catch (error) {
    console.error('Error checking token usage:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Mock function - would connect to your database
async function getUserTierAndUsage(userId: string) {
  // This would query your database in a real implementation
  return { tier: 'free', usage: 250 };
} 