const axios = require('axios');

async function testOracleDisplay() {
  console.log('🧪 Testing Oracle Display in API Response\n');
  
  const baseUrl = 'http://localhost:3000';
  
  // Test with a weather query that should trigger oracles
  const testQuery = "What's the weather like in New York today?";
  
  try {
    console.log(`Testing: "${testQuery}"`);
    console.log('─'.repeat(50));
    
    const response = await axios.post(`${baseUrl}/api/chat/completion`, {
      messages: [{ role: 'user', content: testQuery }],
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      serviceMode: 'custom-agents',
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const data = response.data;
    
    console.log('✅ Response received');
    console.log('\n📊 FULL API RESPONSE STRUCTURE:');
    console.log('Keys in response:', Object.keys(data));
    
    console.log('\n🔮 ORACLE DETECTION:');
    console.log(data.oracle_detection);
    
    console.log('\n📦 ORACLE DATA:');
    if (data.oracleData) {
      console.log('✅ Oracle data found:', Object.keys(data.oracleData));
      console.log('Oracle data structure:', JSON.stringify(data.oracleData, null, 2));
    } else {
      console.log('❌ No oracle data in response');
    }
    
    console.log('\n📝 MESSAGE CONTENT:');
    console.log('Content length:', data.content?.length || 0);
    console.log('Content preview:', data.content?.substring(0, 200) + '...');
    
    console.log('\n💰 COST INFO:');
    console.log('Cost:', data.cost);
    console.log('Tokens:', data.tokens);
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testOracleDisplay().catch(console.error); 