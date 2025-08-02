const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testIONetModels() {
  console.log('🔍 Testing io.net API Models...\n');

  try {
    // Check if API token is available
    if (!process.env.IO_NET_API_TOKEN) {
      console.log('⚠️ IO_NET_API_TOKEN not found in environment variables');
      console.log('Please set IO_NET_API_TOKEN in your .env.local file');
      return;
    }

    console.log('✅ IO_NET_API_TOKEN found');

    // Test 1: Get all available models
    console.log('📋 Test 1: Getting all available models');
    const modelsResponse = await axios.get('https://api.intelligence.io.solutions/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Models response received');
    console.log(`📊 Total models available: ${modelsResponse.data.data?.length || 0}`);
    
    if (modelsResponse.data.data && modelsResponse.data.data.length > 0) {
      console.log('\n📋 Available Models:');
      modelsResponse.data.data.forEach((model, index) => {
        console.log(`${index + 1}. ${model.id}`);
        if (model.object) console.log(`   Object: ${model.object}`);
        if (model.created) console.log(`   Created: ${model.created}`);
        if (model.owned_by) console.log(`   Owned by: ${model.owned_by}`);
        console.log('');
      });
    }

    // Test 2: Check specific models we're interested in
    console.log('📋 Test 2: Checking specific models of interest');
    const modelsOfInterest = [
      'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
      'deepseek-ai/DeepSeek-R1-0528',
      'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      'meta-llama/Llama-3.3-70B-Instruct',
      'mistralai/Mistral-Large-Instruct-2411',
      'Qwen/Qwen3-235B-A22B-Thinking-2507',
      'Intel/Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar'
    ];

    const availableModels = modelsResponse.data.data || [];
    const modelIds = availableModels.map(m => m.id);

    console.log('\n🔍 Checking models of interest:');
    modelsOfInterest.forEach(modelId => {
      const isAvailable = modelIds.includes(modelId);
      console.log(`${isAvailable ? '✅' : '❌'} ${modelId}: ${isAvailable ? 'Available' : 'Not available'}`);
    });

    // Test 3: Test a simple chat completion with an available model
    console.log('\n📋 Test 3: Testing chat completion with available model');
    const testModel = modelIds.find(id => id.includes('deepseek') || id.includes('llama') || id.includes('mistral'));
    
    if (testModel) {
      console.log(`🧪 Testing with model: ${testModel}`);
      
      const chatResponse = await axios.post('https://api.intelligence.io.solutions/api/v1/chat/completions', {
        model: testModel,
        messages: [
          { role: 'user', content: 'Hello! Please respond with "Test successful" if you can see this message.' }
        ],
        max_tokens: 50,
        temperature: 0.1
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ Chat completion test successful');
      console.log(`📝 Response: ${chatResponse.data.choices?.[0]?.message?.content || 'No content'}`);
      console.log(`📊 Usage: ${JSON.stringify(chatResponse.data.usage || {})}`);
    } else {
      console.log('❌ No suitable test model found');
    }

    console.log('\n🎉 io.net API test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 This might be an authentication issue. Please check your IO_NET_API_TOKEN.');
    } else if (error.response?.status === 403) {
      console.log('\n💡 This might be a permission issue. Please check your API token permissions.');
    }
  }
}

// Run the test
testIONetModels(); 