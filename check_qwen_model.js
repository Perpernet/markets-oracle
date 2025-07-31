const fetch = require('node-fetch');

async function checkQwenModel() {
  const targetModel = 'Qwen3-Coder-480B-A35B-Instruct-int4-mixed-ar';
  
  console.log(`🔍 Checking if model "${targetModel}" is available on io.net...`);
  
  try {
    // Check if API token is available
    const apiToken = process.env.IO_NET_API_TOKEN;
    if (!apiToken) {
      console.error('❌ IO_NET_API_TOKEN environment variable is not set');
      console.log('💡 Please set your io.net API token in the environment variables');
      return;
    }

    // Fetch all available models from io.net
    const response = await fetch('https://api.intelligence.io.solutions/api/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ API Error: ${response.status} - ${errorText}`);
      return;
    }

    const data = await response.json();
    const models = data.data || [];
    
    console.log(`📊 Total models available: ${models.length}`);
    
    // Search for the specific model
    const foundModel = models.find(model => 
      model.id === targetModel || 
      model.id.includes('Qwen3-Coder-480B') ||
      model.id.includes('Qwen3-Coder-480B-A35B')
    );
    
    if (foundModel) {
      console.log(`✅ Model found!`);
      console.log(`   ID: ${foundModel.id}`);
      console.log(`   Object: ${foundModel.object}`);
      console.log(`   Created: ${new Date(foundModel.created * 1000).toISOString()}`);
      console.log(`   Owned by: ${foundModel.owned_by}`);
      console.log(`   Max model length: ${foundModel.max_model_len || 'N/A'}`);
    } else {
      console.log(`❌ Model "${targetModel}" not found`);
      
      // Show similar models
      const similarModels = models.filter(model => 
        model.id.toLowerCase().includes('qwen') || 
        model.id.toLowerCase().includes('coder')
      );
      
      if (similarModels.length > 0) {
        console.log(`\n🔍 Similar models found:`);
        similarModels.forEach(model => {
          console.log(`   - ${model.id}`);
        });
      }
    }
    
    // Show all Qwen models for reference
    const qwenModels = models.filter(model => 
      model.id.toLowerCase().includes('qwen')
    );
    
    if (qwenModels.length > 0) {
      console.log(`\n📋 All Qwen models available:`);
      qwenModels.forEach(model => {
        console.log(`   - ${model.id}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking model:', error.message);
  }
}

// Run the check
checkQwenModel(); 