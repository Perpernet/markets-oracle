const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testNewDefaultModel() {
  console.log('🧪 Testing New Default Model...\n');

  try {
    // Test the new default model
    console.log('📋 Test: New Default Model (Qwen3-235B-A22B-Thinking)');
    const response = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Hello! Please introduce yourself and tell me what makes you special.' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-Thinking-2507'
    });

    console.log('✅ Response received');
    console.log('📝 Content length:', response.data.content?.length || 0);
    console.log('🤖 Model used:', response.data.model);
    console.log('📊 Token usage:', response.data.usage);
    console.log('📚 RAG Integration:', response.data.rag_integration ? 'Used' : 'Not used');
    
    // Show first 200 characters of response
    if (response.data.content) {
      console.log('\n📝 Response preview:');
      console.log(response.data.content.substring(0, 200) + '...');
    }

    console.log('\n🎉 New default model test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testNewDefaultModel(); 