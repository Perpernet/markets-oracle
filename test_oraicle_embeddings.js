// 🧪 Test Oraicle Embeddings API
// Platform AI Agents - Test script for Oraicle embedding endpoints

const axios = require('axios');

async function testOraicleEmbeddings() {
  console.log('🧪 Testing Oraicle Embeddings API...\n');
  
  try {
    // Test 1: Check if embeddings endpoint exists
    console.log('📋 Test 1: Checking for embeddings endpoint');
    
    const endpoints = [
      'https://api.oraicle.me/v1/embeddings',
      'https://api.oraicle.me/v1/embedding',
      'https://api.oraicle.me/embeddings',
      'https://api.oraicle.me/embedding'
    ];
    
    for (const endpoint of endpoints) {
      try {
        console.log(`🔍 Testing endpoint: ${endpoint}`);
        const response = await axios.get(endpoint, {
          timeout: 5000,
          headers: {
            'Content-Type': 'application/json'
          }
        });
        console.log(`✅ Endpoint ${endpoint} exists! Status: ${response.status}`);
        console.log('Response:', response.data);
      } catch (error) {
        if (error.response) {
          console.log(`❌ Endpoint ${endpoint} returned: ${error.response.status}`);
        } else {
          console.log(`❌ Endpoint ${endpoint} not found`);
        }
      }
    }
    
    // Test 2: Try POST to embeddings endpoint
    console.log('\n📋 Test 2: Testing POST to embeddings endpoint');
    
    try {
      const response = await axios.post('https://api.oraicle.me/v1/embeddings', {
        input: 'This is a test text for embedding generation',
        model: 'text-embedding-ada-002'
      }, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ POST to embeddings endpoint successful!');
      console.log('Response:', response.data);
    } catch (error) {
      console.log('❌ POST to embeddings endpoint failed:', error.response?.status || error.message);
    }
    
    // Test 3: Check models endpoint for embedding models
    console.log('\n📋 Test 3: Checking models for embedding capabilities');
    
    try {
      const response = await axios.get('https://api.oraicle.me/v1/models', {
        timeout: 5000
      });
      
      const models = response.data.data || [];
      const embeddingModels = models.filter(model => 
        model.id.includes('embedding') || 
        model.id.includes('ada') ||
        model.id.includes('text-embedding')
      );
      
      console.log(`✅ Found ${embeddingModels.length} potential embedding models:`);
      embeddingModels.forEach(model => {
        console.log(`  - ${model.id}`);
      });
      
      if (embeddingModels.length === 0) {
        console.log('⚠️ No embedding models found in models list');
      }
      
    } catch (error) {
      console.log('❌ Failed to fetch models:', error.message);
    }
    
    console.log('\n🎉 Oraicle embeddings test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run tests
testOraicleEmbeddings().catch(console.error); 