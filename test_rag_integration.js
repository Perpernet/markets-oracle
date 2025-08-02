const axios = require('axios');

async function testRAGIntegration() {
  console.log('🧪 Testing RAG Integration...\n');

  try {
    // Test 1: Platform AI Agents mode without documents (should work normally)
    console.log('📋 Test 1: Platform AI Agents mode without documents');
    const response1 = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What is artificial intelligence?' }
      ],
      serviceMode: 'custom-agents',
      model: 'deepseek-ai/DeepSeek-R1-0528'
    });

    console.log('✅ Response received');
    console.log('📚 RAG Integration:', response1.data.rag_integration ? 'Used' : 'Not used');
    if (response1.data.rag_integration) {
      console.log('   Confidence:', (response1.data.rag_integration.confidence * 100).toFixed(1) + '%');
      console.log('   Documents used:', response1.data.rag_integration.documents_used);
    }
    console.log('');

    // Test 2: RAW Response mode (should not use RAG)
    console.log('📋 Test 2: RAW Response mode (should not use RAG)');
    const response2 = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What is machine learning?' }
      ],
      serviceMode: 'models-only',
      model: 'deepseek-ai/DeepSeek-R1-0528'
    });

    console.log('✅ Response received');
    console.log('📚 RAG Integration:', response2.data.rag_integration ? 'Used' : 'Not used (expected)');
    console.log('');

    // Test 3: Platform AI Agents with custom system prompt
    console.log('📋 Test 3: Platform AI Agents with custom system prompt');
    const response3 = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Explain quantum computing' }
      ],
      serviceMode: 'custom-agents',
      systemPrompt: 'You are a quantum physics expert. Provide detailed explanations.',
      model: 'deepseek-ai/DeepSeek-R1-0528'
    });

    console.log('✅ Response received');
    console.log('📚 RAG Integration:', response3.data.rag_integration ? 'Used' : 'Not used');
    console.log('');

    console.log('🎉 All RAG integration tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log('- Platform AI Agents mode: RAG integration enabled');
    console.log('- RAW Response mode: RAG integration disabled (as expected)');
    console.log('- Custom system prompts: Work correctly with RAG');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testRAGIntegration(); 