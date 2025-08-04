// 🔍 Check Server Logs and Test API Endpoints

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function checkServerStatus() {
  console.log('🔍 CHECKING SERVER STATUS...');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/models/list`);
    console.log('✅ Server is running');
    console.log('📊 Available models:', response.data);
  } catch (error) {
    console.error('❌ Server check failed:', error.message);
  }
}

async function testDocumentStorage() {
  console.log('\n📚 TESTING DOCUMENT STORAGE...');
  
  try {
    // Test documents API
    const response = await axios.get(`${BASE_URL}/api/knowledge-base/documents`, {
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': 'demo-user'
      }
    });
    
    console.log('✅ Documents API response:', response.data);
  } catch (error) {
    console.error('❌ Documents API failed:', error.response?.data || error.message);
  }
}

async function testSearchAPI() {
  console.log('\n🔍 TESTING SEARCH API...');
  
  try {
    const response = await axios.get(`${BASE_URL}/api/knowledge-base/search`, {
      params: { query: 'test' },
      headers: {
        'x-service-mode': 'custom-agents',
        'x-user-id': 'demo-user'
      }
    });
    
    console.log('✅ Search API response:', response.data);
  } catch (error) {
    console.error('❌ Search API failed:', error.response?.data || error.message);
  }
}

async function testChatAPI() {
  console.log('\n💬 TESTING CHAT API...');
  
  try {
    const response = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [
        { role: 'user', content: 'Hello, test message' }
      ],
      model: 'llama-3.3',
      temperature: 0.7,
      maxTokens: 100
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': 'demo-user'
      }
    });
    
    console.log('✅ Chat API response received');
    console.log('🤖 AI Response:', response.data.choices?.[0]?.message?.content || 'No response');
    console.log('📊 Usage:', response.data.usage);
  } catch (error) {
    console.error('❌ Chat API failed:', error.response?.data || error.message);
  }
}

async function runDiagnostics() {
  console.log('🚀 RUNNING SERVER DIAGNOSTICS');
  console.log('================================');
  
  await checkServerStatus();
  await testDocumentStorage();
  await testSearchAPI();
  await testChatAPI();
  
  console.log('\n🎉 DIAGNOSTICS COMPLETED');
  console.log('================================');
  console.log('\n📋 Next steps:');
  console.log('1. Check the terminal where npm run dev is running for detailed logs');
  console.log('2. Look for any error messages in the server output');
  console.log('3. Test the web interface at http://localhost:3000');
}

runDiagnostics().catch(console.error); 