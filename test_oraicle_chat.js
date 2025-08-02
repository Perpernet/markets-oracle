const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testOraicleChat() {
  console.log('🧪 Testing Oraicle.me Chat API...\n');

  try {
    // Test the chat completion with oraicle.me API
    console.log('📋 Test: Chat completion with Oraicle.me API');
    const response = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Hello! Please introduce yourself and tell me what makes you special.' }
      ],
      serviceMode: 'custom-agents',
      model: 'deepseek-ai/DeepSeek-R1-0528'
    });

    console.log('✅ Response received');
    console.log('📝 Content length:', response.data.content?.length || 0);
    console.log('🤖 Model used:', response.data.model);
    console.log('📊 Token usage:', response.data.usage);
    console.log('📚 RAG Integration:', response.data.rag_integration ? 'Used' : 'Not used');
    console.log('🔗 Source:', response.data.source || 'Unknown');
    
    // Show first 200 characters of response
    if (response.data.content) {
      console.log('\n📝 Response preview:');
      console.log(response.data.content.substring(0, 200) + '...');
    }

    console.log('\n🎉 Oraicle.me chat test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testOraicleChat(); 