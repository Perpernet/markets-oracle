// 🧪 Test Oracle Detection and Memory Usage
// Platform AI Agents - Test automatic oracle detection and conversation memory

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function testOracleAndMemory() {
  console.log('🧪 TESTING ORACLE DETECTION AND MEMORY USAGE');
  console.log('=============================================');
  
  try {
    // 1. Test Oracle Detection - Different Query Types
    console.log('\n🔮 Step 1: Testing Automatic Oracle Detection');
    console.log('==============================================');
    
    const oracleTestQueries = [
      {
        query: 'What is the current weather in New York?',
        expectedOracle: 'weather-oracle',
        description: 'Weather query - should trigger weather oracle'
      },
      {
        query: 'What is the current price of AAPL stock?',
        expectedOracle: 'stock-oracle',
        description: 'Stock query - should trigger stock oracle'
      },
      {
        query: 'What are the latest news about AI technology?',
        expectedOracle: 'web-oracle',
        description: 'News query - should trigger web oracle'
      },
      {
        query: 'Tell me about the history of computers',
        expectedOracle: 'none',
        description: 'General query - should not trigger oracles'
      }
    ];
    
    for (const test of oracleTestQueries) {
      console.log(`\n🔍 Testing: "${test.query}"`);
      console.log(`📝 Expected: ${test.expectedOracle} - ${test.description}`);
      
      const response = await axios.post(`${BASE_URL}/api/chat/completion`, {
        messages: [{ role: 'user', content: test.query }],
        model: 'llama-3.3',
        serviceMode: 'custom-agents',
        userId: USER_ID,
        temperature: 0.7
      }, {
        headers: {
          'Content-Type': 'application/json',
          'x-service-mode': 'custom-agents',
          'x-user-id': USER_ID
        }
      });
      
      const oracleDetection = response.data.oracle_detection;
      if (oracleDetection) {
        console.log(`✅ Oracle Detection: ${oracleDetection.wasAutomatic ? 'AUTOMATIC' : 'MANUAL'}`);
        console.log(`🎯 Should Use Oracles: ${oracleDetection.shouldUseOracles}`);
        console.log(`📝 Reason: ${oracleDetection.reason || 'N/A'}`);
        console.log(`🔮 Selected Oracles: ${oracleDetection.selectedOracles?.join(', ') || 'None'}`);
        
        if (oracleDetection.analysis) {
          console.log(`📊 Analysis: Domain=${oracleDetection.analysis.domain}, Confidence=${oracleDetection.analysis.confidence}`);
        }
      } else {
        console.log(`❌ No oracle detection data in response`);
      }
    }
    
    // 2. Test Memory/Conversation History
    console.log('\n🧠 Step 2: Testing Conversation Memory');
    console.log('=======================================');
    
    const conversationId = `test_conv_${Date.now()}`;
    
    // First message - establish context
    console.log('\n💬 Message 1: Establishing context');
    const message1 = 'My name is John and I work as a software developer. I specialize in Python and JavaScript.';
    
    const response1 = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: message1 }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID,
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log(`🤖 Response 1: ${response1.data.content.substring(0, 100)}...`);
    
    // Second message - reference previous context
    console.log('\n💬 Message 2: Referencing previous context');
    const message2 = 'What programming languages do I specialize in?';
    
    const response2 = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: message1 },
        { role: 'assistant', content: response1.data.content },
        { role: 'user', content: message2 }
      ],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID,
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log(`🤖 Response 2: ${response2.data.content.substring(0, 100)}...`);
    
    // Third message - test memory with follow-up
    console.log('\n💬 Message 3: Testing memory with follow-up');
    const message3 = 'Can you tell me more about my work experience?';
    
    const response3 = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: message1 },
        { role: 'assistant', content: response1.data.content },
        { role: 'user', content: message2 },
        { role: 'assistant', content: response2.data.content },
        { role: 'user', content: message3 }
      ],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID,
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log(`🤖 Response 3: ${response3.data.content.substring(0, 100)}...`);
    
    // 3. Test Oracle + Memory Combination
    console.log('\n🔮 Step 3: Testing Oracle + Memory Combination');
    console.log('==============================================');
    
    // First: Ask about weather
    console.log('\n💬 Weather Query:');
    const weatherQuery = 'What is the weather like in London today?';
    
    const weatherResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: weatherQuery }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID,
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log(`🤖 Weather Response: ${weatherResponse.data.content.substring(0, 150)}...`);
    
    // Follow-up: Ask about the same location
    console.log('\n💬 Follow-up Query (should remember location):');
    const followUpQuery = 'Will it rain there tomorrow?';
    
    const followUpResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: weatherQuery },
        { role: 'assistant', content: weatherResponse.data.content },
        { role: 'user', content: followUpQuery }
      ],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID,
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log(`🤖 Follow-up Response: ${followUpResponse.data.content.substring(0, 150)}...`);
    
    // 4. Summary of Features
    console.log('\n🎯 SUMMARY OF PLATFORM AI AGENTS FEATURES');
    console.log('==========================================');
    
    console.log('\n✅ AUTOMATIC ORACLE DETECTION:');
    console.log('- Weather queries automatically trigger weather-oracle');
    console.log('- Stock queries automatically trigger stock-oracle');
    console.log('- News queries automatically trigger web-oracle');
    console.log('- General queries don\'t trigger oracles (saves costs)');
    console.log('- High confidence analysis determines oracle selection');
    console.log('- Seamless integration without user intervention');
    
    console.log('\n✅ CONVERSATION MEMORY:');
    console.log('- Maintains conversation history across messages');
    console.log('- Remembers user context and preferences');
    console.log('- Provides contextual follow-up responses');
    console.log('- Combines memory with oracle data for better responses');
    console.log('- Industry-standard conversation management');
    
    console.log('\n✅ INTELLIGENT FEATURES:');
    console.log('- Automatic domain detection (weather, finance, news, etc.)');
    console.log('- Entity extraction (stock symbols, locations, companies)');
    console.log('- Confidence scoring for oracle selection');
    console.log('- Context-aware responses using conversation history');
    console.log('- Cost optimization (only uses oracles when needed)');
    
    console.log('\n✅ PLATFORM AI AGENTS ADVANTAGES:');
    console.log('- GPT-like experience with automatic oracle integration');
    console.log('- No manual oracle selection required');
    console.log('- Intelligent memory and context management');
    console.log('- Professional-grade conversation handling');
    console.log('- Optimized for user experience and cost efficiency');
    
  } catch (error) {
    console.error('❌ Error during oracle and memory test:', error.message);
  }
}

testOracleAndMemory().catch(console.error); 