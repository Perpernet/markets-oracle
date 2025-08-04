const axios = require('axios');

// Test oracle detection with Node.js compatible approach
async function testOracleDetection() {
  console.log('🧪 Testing Oracle Detection (Node.js Compatible)\n');
  
  const baseUrl = 'http://localhost:3000';
  
  // Test queries that should trigger oracles
  const testQueries = [
    "What's the weather like in New York today?",
    "What's the current price of AAPL stock?",
    "What are the latest tech news?",
    "How is Tesla performing in the market?"
  ];
  
  for (let i = 0; i < testQueries.length; i++) {
    const query = testQueries[i];
    console.log(`\n${i + 1}. Testing: "${query}"`);
    console.log('─'.repeat(50));
    
    try {
      // Test Platform AI Agents mode (should trigger automatic oracle detection)
      const response = await axios.post(`${baseUrl}/api/chat/completion`, {
        messages: [{ role: 'user', content: query }],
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
      console.log(`📝 Oracle Detection:`, data.oracle_detection);
      
      if (data.oracle_detection) {
        console.log(`🎯 Automatic: ${data.oracle_detection.wasAutomatic ? 'Yes' : 'No'}`);
        console.log(`🔮 Should Use Oracles: ${data.oracle_detection.shouldUseOracles}`);
        console.log(`📝 Reason: ${data.oracle_detection.reason || 'N/A'}`);
        console.log(`🔮 Selected Oracles: ${data.oracle_detection.selectedOracles?.join(', ') || 'None'}`);
        
        if (data.oracle_detection.analysis) {
          console.log(`📊 Analysis: Domain=${data.oracle_detection.analysis.domain}, Confidence=${data.oracle_detection.analysis.confidence}`);
        }
      } else {
        console.log('❌ No oracle detection data in response');
      }
      
      // Check if oracle data is included
      if (data.oracleData && Object.keys(data.oracleData).length > 0) {
        console.log('✅ Oracle data found:', Object.keys(data.oracleData));
      } else {
        console.log('❌ No oracle data in response');
      }
      
    } catch (error) {
      console.log('❌ Error:', error.message);
      if (error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
      }
    }
    
    // Wait between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n🎉 Oracle Detection Test Complete!');
}

// Run the test
testOracleDetection().catch(console.error); 