// 🧪 Test Persistence After Server Restart

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function testPersistenceAfterRestart() {
  console.log('🧪 TESTING PERSISTENCE AFTER SERVER RESTART');
  console.log('============================================');
  
  try {
    // 1. Check if documents are still available
    console.log('\n📋 Step 1: Checking documents after server restart...');
    
    const documentsResponse = await axios.get(`${BASE_URL}/api/knowledge-base/documents`, {
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Documents API response after restart:', documentsResponse.data);
    console.log(`📊 Found ${documentsResponse.data.documents.length} documents after restart`);
    
    // 2. Test search still works
    console.log('\n🔍 Step 2: Testing search after restart...');
    
    const searchResponse = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'persistent storage' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });
    
    console.log('✅ Search API response after restart:', searchResponse.data);
    console.log(`📊 Found ${searchResponse.data.results.length} search results after restart`);
    
    // 3. Test chat with RAG still works
    console.log('\n💬 Step 3: Testing chat with RAG after restart...');
    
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
    
    console.log('✅ Chat API response after restart received');
    console.log('🤖 AI Response after restart:', chatResponse.data.content);
    console.log('📊 Usage after restart:', chatResponse.data.usage);
    
    // 4. Show storage file info
    console.log('\n📁 Step 4: Storage File Information...');
    const fs = require('fs');
    const path = require('path');
    
    const storageFile = path.join(process.cwd(), 'data', 'documents', 'documents.json');
    
    if (fs.existsSync(storageFile)) {
      const stats = fs.statSync(storageFile);
      const data = fs.readFileSync(storageFile, 'utf8');
      const documents = JSON.parse(data);
      
      console.log('📁 Storage file exists:', storageFile);
      console.log('📁 File size:', stats.size, 'bytes');
      console.log('📁 Users with documents:', Object.keys(documents).length);
      console.log('📁 Total documents:', Object.values(documents).reduce((sum, docs) => sum + docs.length, 0));
    } else {
      console.log('❌ Storage file not found:', storageFile);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
  
  console.log('\n🎉 PERSISTENCE TEST COMPLETED');
  console.log('============================================');
}

testPersistenceAfterRestart().catch(console.error); 