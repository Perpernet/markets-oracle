const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testOraicleModels() {
  console.log('🔍 Testing Oraicle.me API Models...\n');

  try {
    // Test 1: Get all available models from oraicle.me API
    console.log('📋 Test 1: Getting all available models from oraicle.me API');
    const oraicleResponse = await axios.get('https://api.oraicle.me/v1/models', {
      headers: {
        'Authorization': `Bearer oai-live-764856fe74a2f7d27500886e37d59c5dfe173afc1621ff8df605404a80b5935c3bbc5e1a8a1728af3b0e6bea2297b3319cb2df6bd838f16c37792c0714e423ef`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Oraicle.me API response received');
    console.log(`📊 Total models available: ${oraicleResponse.data.data?.length || 0}`);
    
    if (oraicleResponse.data.data && oraicleResponse.data.data.length > 0) {
      console.log('\n📋 Available Models from Oraicle.me:');
      oraicleResponse.data.data.forEach((model, index) => {
        console.log(`${index + 1}. ${model.id}`);
        if (model.object) console.log(`   Object: ${model.object}`);
        if (model.created) console.log(`   Created: ${model.created}`);
        if (model.owned_by) console.log(`   Owned by: ${model.owned_by}`);
        console.log('');
      });
    }

    // Test 2: Get models from io.net API for comparison
    console.log('📋 Test 2: Getting models from io.net API for comparison');
    const ioNetResponse = await axios.get('https://api.intelligence.io.solutions/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.IO_NET_API_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    console.log(`📊 Total models from io.net: ${ioNetResponse.data.data?.length || 0}`);
    
    const oraicleModels = oraicleResponse.data.data || [];
    const ioNetModels = ioNetResponse.data.data || [];
    
    const oraicleModelIds = oraicleModels.map(m => m.id);
    const ioNetModelIds = ioNetModels.map(m => m.id);

    // Test 3: Compare models
    console.log('\n📋 Test 3: Comparing models between APIs');
    console.log('\n🔍 Models in Oraicle.me but NOT in io.net:');
    const onlyInOraicle = oraicleModelIds.filter(id => !ioNetModelIds.includes(id));
    onlyInOraicle.forEach(modelId => {
      console.log(`❌ ${modelId}`);
    });

    console.log('\n🔍 Models in io.net but NOT in Oraicle.me:');
    const onlyInIoNet = ioNetModelIds.filter(id => !oraicleModelIds.includes(id));
    onlyInIoNet.forEach(modelId => {
      console.log(`❌ ${modelId}`);
    });

    console.log('\n🔍 Models in BOTH APIs:');
    const inBoth = oraicleModelIds.filter(id => ioNetModelIds.includes(id));
    inBoth.forEach(modelId => {
      console.log(`✅ ${modelId}`);
    });

    console.log('\n📊 Summary:');
    console.log(`- Oraicle.me models: ${oraicleModelIds.length}`);
    console.log(`- io.net models: ${ioNetModelIds.length}`);
    console.log(`- Models in both: ${inBoth.length}`);
    console.log(`- Only in Oraicle.me: ${onlyInOraicle.length}`);
    console.log(`- Only in io.net: ${onlyInIoNet.length}`);

    console.log('\n🎉 Oraicle.me API test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 This might be an authentication issue. Please check your API token.');
    } else if (error.response?.status === 403) {
      console.log('\n💡 This might be a permission issue. Please check your API token permissions.');
    }
  }
}

// Run the test
testOraicleModels(); 