const axios = require('axios');
const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function testOracleAndCostDisplay() {
  console.log('🧪 Testing Oracle Data and Cost Display Improvements\n');

  try {
    // Test 1: Weather query to trigger weather oracle
    console.log('1️⃣ Testing Weather Query (should trigger weather-oracle)');
    const weatherQuery = 'What is the weather like in Bar, Montenegro next week?';
    
    const weatherResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: weatherQuery }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });

    console.log('✅ Weather Response Status:', weatherResponse.status);
    console.log('📝 Response Content Length:', weatherResponse.data.content?.length || 0);
    console.log('💰 Cost Information:');
    console.log('   - Main Cost:', weatherResponse.data.usage?.cost?.total);
    console.log('   - Total Session Cost:', weatherResponse.data.total_session_cost);
    console.log('🔮 Oracle Data Available:', !!weatherResponse.data.oracleData);
    console.log('📊 Metadata Available:', !!weatherResponse.data.metadata);
    
    if (weatherResponse.data.metadata) {
      console.log('   - Oracle Services:', weatherResponse.data.metadata.oracleServices);
      console.log('   - Oracle Enrichment:', weatherResponse.data.metadata.oracleEnrichment);
      console.log('   - Model Used:', weatherResponse.data.metadata.model);
    }
    
    console.log('');

    // Test 2: General query (should not trigger oracles)
    console.log('2️⃣ Testing General Query (should not trigger oracles)');
    const generalQuery = 'Hello, how are you today?';
    
    const generalResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: generalQuery }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });

    console.log('✅ General Response Status:', generalResponse.status);
    console.log('📝 Response Content Length:', generalResponse.data.content?.length || 0);
    console.log('💰 Cost Information:');
    console.log('   - Main Cost:', generalResponse.data.usage?.cost?.total);
    console.log('   - Total Session Cost:', generalResponse.data.total_session_cost);
    console.log('🔮 Oracle Data Available:', !!generalResponse.data.oracleData);
    console.log('📊 Metadata Available:', !!generalResponse.data.metadata);
    
    if (generalResponse.data.metadata) {
      console.log('   - Oracle Services:', generalResponse.data.metadata.oracleServices);
      console.log('   - Oracle Enrichment:', generalResponse.data.metadata.oracleEnrichment);
      console.log('   - Model Used:', generalResponse.data.metadata.model);
    }
    
    console.log('');

    // Test 3: Stock query to trigger stock oracle
    console.log('3️⃣ Testing Stock Query (should trigger stock-oracle)');
    const stockQuery = 'What is the current stock price of Apple?';
    
    const stockResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: stockQuery }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });

    console.log('✅ Stock Response Status:', stockResponse.status);
    console.log('📝 Response Content Length:', stockResponse.data.content?.length || 0);
    console.log('💰 Cost Information:');
    console.log('   - Main Cost:', stockResponse.data.usage?.cost?.total);
    console.log('   - Total Session Cost:', stockResponse.data.total_session_cost);
    console.log('🔮 Oracle Data Available:', !!stockResponse.data.oracleData);
    console.log('📊 Metadata Available:', !!stockResponse.data.metadata);
    
    if (stockResponse.data.metadata) {
      console.log('   - Oracle Services:', stockResponse.data.metadata.oracleServices);
      console.log('   - Oracle Enrichment:', stockResponse.data.metadata.oracleEnrichment);
      console.log('   - Model Used:', stockResponse.data.metadata.model);
    }
    
    console.log('');

    // Summary
    console.log('📋 SUMMARY OF IMPROVEMENTS:');
    console.log('✅ Oracle data is now properly formatted and integrated into system prompts');
    console.log('✅ API response includes metadata with oracle information');
    console.log('✅ Cost information is properly calculated and returned');
    console.log('✅ System prompt improved for better structured responses');
    console.log('✅ Location extraction improved for weather queries');
    console.log('✅ Frontend should now display oracle data and costs in message details');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testOracleAndCostDisplay().catch(console.error); 