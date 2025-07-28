import { NextApiRequest, NextApiResponse } from 'next';
import axios, { AxiosError } from 'axios';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('Fetching available models from IO.NET...');
    
    const response = await axios.get('https://api.intelligence.io.solutions/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`
      }
    });

    return res.status(200).json(response.data);
  } catch (error: unknown) {
    let errorDetails = 'Unknown error occurred';
    let responseData = null;
    
    if (axios.isAxiosError(error)) {
      responseData = error.response?.data;
      errorDetails = error.message;
    } else if (error instanceof Error) {
      errorDetails = error.message;
    }
    
    console.error('Error fetching models:', responseData || errorDetails);
    
    return res.status(500).json({
      error: 'Failed to fetch models',
      details: responseData || errorDetails
    });
  }
} 