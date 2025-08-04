// 🧪 Test Persistent Document Storage

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function testPersistentStorage() {
  console.log('🧪 TESTING PERSISTENT DOCUMENT STORAGE');
  console.log('=======================================');
  
  // 1. Upload a test document
  console.log('\n📤 Step 1: Uploading test document...');
  
  const testDocument = {
    file: {
      name: 'persistent_test.txt',
      type: 'text/plain',
      content: 'This is a test document to verify persistent storage. This document should survive server restarts.'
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
    
    console.log('✅ Upload successful:', uploadResponse.data.documentId);
    
    // 2. Check if document appears in documents API
    console.log('\n📋 Step 2: Checking documents API...');
    
    const documentsResponse = await axios.get(`${BASE_URL}/api/knowledge-base/documents`, {
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Documents API response:', documentsResponse.data);
    console.log(`📊 Found ${documentsResponse.data.documents.length} documents`);
    
    // 3. Test search API
    console.log('\n🔍 Step 3: Testing search API...');
    
    const searchResponse = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'persistent storage' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Search API response:', searchResponse.data);
    console.log(`📊 Found ${searchResponse.data.results.length} search results`);
    
    // 4. Test chat with RAG
    console.log('\n💬 Step 4: Testing chat with RAG...');
    
    const chatResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: 'What does the persistent test document contain?' }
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
    console.log('🤖 AI Response:', chatResponse.data.content);
    console.log('📊 Usage:', chatResponse.data.usage);
    
    // 5. Show storage info
    console.log('\n📁 Step 5: Storage Information...');
    console.log('📁 Documents are now stored in: data/documents/documents.json');
    console.log('📁 This file will persist even if the server restarts');
    console.log('📁 You can restart the server and the documents will still be available');
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
  
  console.log('\n🎉 PERSISTENT STORAGE TEST COMPLETED');
  console.log('=======================================');
  console.log('\n📋 Next steps:');
  console.log('1. Check the data/documents/documents.json file');
  console.log('2. Restart the server (npm run dev)');
  console.log('3. Run this test again to verify documents persist');
}

testPersistentStorage().catch(console.error); 