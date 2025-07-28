
import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('🧪 Testing Raw Oracle Response Format...');
    
    // Test 1: Test web oracle raw response
    const testQuery = 'artificial intelligence news today';
    console.log('🔍 Testing web oracle with query:', testQuery);
    
    const webResponse = await fetch('http://localhost:4500/api/oracle/raw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        oracle: 'web-oracle',
        query: testQuery,
        userTier: 'basic'
      })
    });
    
    console.log('📡 Web oracle response status:', webResponse.status);
    const webData = await webResponse.json();
    console.log('📊 Web oracle response format:', {
      hasData: !!webData.data,
      hasBilling: !!webData.billing,
      billingKeys: webData.billing ? Object.keys(webData.billing) : [],
      dataKeys: webData.data ? Object.keys(webData.data) : []
    });
    
    // Test 2: Test weather oracle raw response
    const weatherQuery = 'weather in London';
    console.log('🌤️ Testing weather oracle with query:', weatherQuery);
    
    const weatherResponse = await fetch('http://localhost:4500/api/oracle/raw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        oracle: 'weather-oracle',
        query: weatherQuery,
        userTier: 'basic'
      })
    });
    
    console.log('📡 Weather oracle response status:', weatherResponse.status);
    const weatherData = await weatherResponse.json();
    console.log('📊 Weather oracle response format:', {
      hasData: !!weatherData.data,
      hasBilling: !!weatherData.billing,
      billingKeys: weatherData.billing ? Object.keys(weatherData.billing) : [],
      dataKeys: weatherData.data ? Object.keys(weatherData.data) : []
    });
    
    return res.status(200).json({
      success: true,
      tests: {
        webOracle: {
          status: webResponse.status,
          format: {
            hasData: !!webData.data,
            hasBilling: !!webData.billing,
            billingKeys: webData.billing ? Object.keys(webData.billing) : [],
            dataKeys: webData.data ? Object.keys(webData.data) : []
          },
          sampleData: webData.data ? Object.keys(webData.data).slice(0, 5) : []
        },
        weatherOracle: {
          status: weatherResponse.status,
          format: {
            hasData: !!weatherData.data,
            hasBilling: !!weatherData.billing,
            billingKeys: weatherData.billing ? Object.keys(weatherData.billing) : [],
            dataKeys: weatherData.data ? Object.keys(weatherData.data) : []
          },
          sampleData: weatherData.data ? Object.keys(weatherData.data).slice(0, 5) : []
        }
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
} 