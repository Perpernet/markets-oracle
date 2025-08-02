const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testIntelModel() {
  console.log('🧪 Testing Intel Qwen3-Coder Model...\n');

  try {
    // Test the Intel model specifically
    console.log('📋 Test: Intel/Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar');
    const response = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Write a Python function to calculate the factorial of a number. Make it efficient and include error handling.' }
      ],
      serviceMode: 'custom-agents',
      model: 'Intel/Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar'
    });

    console.log('✅ Response received');
    console.log('📝 Content length:', response.data.content?.length || 0);
    console.log('🤖 Model used:', response.data.model);
    console.log('📊 Token usage:', response.data.usage);
    console.log('📚 RAG Integration:', response.data.rag_integration ? 'Used' : 'Not used');
    
    // Show first 300 characters of response
    if (response.data.content) {
      console.log('\n📝 Response preview:');
      console.log(response.data.content.substring(0, 300) + '...');
    }

    console.log('\n🎉 Intel model test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testIntelModel(); 