// 🐛 Debug Shared Storage

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function debugStorage() {
  console.log('🐛 DEBUGGING SHARED STORAGE');
  console.log('============================');
  
  // 1. Clear any existing documents
  console.log('\n🧹 Step 1: Clearing storage...');
  
  // 2. Upload a test document
  console.log('\n📤 Step 2: Uploading test document...');
  
  const testDocument = {
    file: {
      name: 'debug_test.txt',
      type: 'text/plain',
      content: 'This is a debug test document with specific content for testing search functionality.'
    }
  };
  
  try {
    const uploadResponse = await axios.post(`${BASE_URL}/api/knowledge-base/upload`, testDocument, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Upload response:', uploadResponse.data);
    
    // 3. Immediately check documents API
    console.log('\n📋 Step 3: Checking documents API...');
    
    const documentsResponse = await axios.get(`${BASE_URL}/api/knowledge-base/documents`, {
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Documents API response:', documentsResponse.data);
    
    // 4. Test search with exact content
    console.log('\n🔍 Step 4: Testing search with exact content...');
    
    const searchResponse = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'debug test document' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Search API response:', searchResponse.data);
    
    // 5. Test search with partial content
    console.log('\n🔍 Step 5: Testing search with partial content...');
    
    const searchResponse2 = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'specific content' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Search API response 2:', searchResponse2.data);
    
    // 6. Test search with single word
    console.log('\n🔍 Step 6: Testing search with single word...');
    
    const searchResponse3 = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'debug' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Search API response 3:', searchResponse3.data);
    
    // 7. Test chat with RAG
    console.log('\n💬 Step 7: Testing chat with RAG...');
    
    const chatResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: 'What does the debug test document contain?' }
      ],
      model: 'llama-3.3',
      temperature: 0.7,
      maxTokens: 500
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Chat API response received');
    console.log('🤖 AI Response:', chatResponse.data.content || 'No response');
    console.log('📊 Usage:', chatResponse.data.usage);
    
  } catch (error) {
    console.error('❌ Debug failed:', error.response?.data || error.message);
  }
  
  console.log('\n🎉 DEBUG COMPLETED');
  console.log('============================');
}

debugStorage().catch(console.error); 