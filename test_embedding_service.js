// 🧪 Test Embedding Service
// Check if Oraicle embedding service is working

const { oraicleEmbeddingService } = require('./utils/oraicleEmbeddingService.ts');

async function testEmbeddingService() {
  console.log('🧪 TESTING EMBEDDING SERVICE');
  console.log('============================');
  
  try {
    // 1. Test service initialization
    console.log('\n📋 Step 1: Checking service initialization...');
    const stats = oraicleEmbeddingService.getStats();
    console.log('Service stats:', stats);
    
    // 2. Test embedding generation
    console.log('\n📋 Step 2: Testing embedding generation...');
    const testText = 'This is a test text for embedding generation.';
    
    console.log('Generating embedding for:', testText);
    const embedding = await oraicleEmbeddingService.generateEmbedding(testText);
    
    if (embedding) {
      console.log('✅ Embedding generated successfully!');
      console.log(`📊 Embedding length: ${embedding.length} dimensions`);
      console.log(`📊 First 5 values: [${embedding.slice(0, 5).join(', ')}]`);
    } else {
      console.log('❌ Failed to generate embedding');
    }
    
    // 3. Test service health
    console.log('\n📋 Step 3: Testing service health...');
    const healthTest = await oraicleEmbeddingService.testService();
    console.log('Health test result:', healthTest);
    
    if (healthTest.success) {
      console.log('✅ Embedding service is working properly!');
    } else {
      console.log('❌ Embedding service has issues:', healthTest.error);
    }
    
  } catch (error) {
    console.error('❌ Error testing embedding service:', error.message);
  }
}

testEmbeddingService().catch(console.error); 