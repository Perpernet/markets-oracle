const fetch = require('node-fetch');

// Test cases for automatic oracle detection
const testQueries = [
  // Weather queries
  "What's the weather like in New York today?",
  "Is it going to rain tomorrow?",
  
  // Stock/Finance queries
  "What's the current price of AAPL?",
  "How is Tesla stock performing?",
  
  // News/Current events
  "What are the latest tech news?",
  "Breaking news today",
  
  // General queries (should not trigger oracles)
  "What is machine learning?",
  "How do I cook pasta?",
];

// Test both service modes
const serviceModes = ['models-only', 'custom-agents'];

console.log('🧪 Testing Automatic Oracle Detection via API\n');

async function testQuery(query, index, serviceMode) {
  console.log(`\n${index + 1}. Query: "${query}" (${serviceMode === 'custom-agents' ? 'Platform AI Agents' : 'RAW Response'})`);
  console.log('─'.repeat(70));
  
  try {
    const response = await fetch('http://localhost:3000/api/chat/completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: query }],
        model: 'deepseek-ai/DeepSeek-R1',
        temperature: 0.7,
        serviceMode: serviceMode,
        // No oracleServices specified - should trigger automatic detection in Platform AI Agents mode
      })
    });

    if (response.ok) {
      const data = await response.json();
      
      console.log(`✅ Response received`);
      console.log(`🎯 Service Mode: ${serviceMode}`);
      console.log(`📝 Oracle detection:`, data.oracle_detection);
      console.log(`🔮 Oracle data:`, data.oracleData ? Object.keys(data.oracleData) : 'None');
      console.log(`💰 Total cost: $${data.total_session_cost}`);
      
      if (data.oracle_detection) {
        console.log(`🎯 Automatic detection: ${data.oracle_detection.wasAutomatic ? 'Yes' : 'No'}`);
        if (data.oracle_detection.wasAutomatic) {
          console.log(`📊 Analysis:`, {
            domain: data.oracle_detection.analysis?.domain,
            intent: data.oracle_detection.analysis?.intent,
            confidence: data.oracle_detection.analysis?.confidence,
            reason: data.oracle_detection.reason
          });
        } else if (data.oracle_detection.reason) {
          console.log(`📝 Reason: ${data.oracle_detection.reason}`);
        }
      }
      
    } else {
      const errorText = await response.text();
      console.error(`❌ API Error: ${response.status} - ${errorText}`);
    }
    
  } catch (error) {
    console.error(`❌ Error testing query: ${error.message}`);
  }
}

async function runTests() {
  let testIndex = 1;
  
  for (const serviceMode of serviceModes) {
    console.log(`\n🔧 Testing ${serviceMode === 'custom-agents' ? 'Platform AI Agents' : 'RAW Response'} Mode`);
    console.log('='.repeat(70));
    
    for (let i = 0; i < testQueries.length; i++) {
      await testQuery(testQueries[i], testIndex, serviceMode);
      testIndex++;
      // Wait a bit between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n🎉 Automatic Oracle Detection Test Complete!');
  console.log('\n📊 Expected Results:');
  console.log('- Platform AI Agents mode: Should show automatic oracle detection');
  console.log('- RAW Response mode: Should show "manual oracle selection required"');
}

runTests().catch(console.error); 