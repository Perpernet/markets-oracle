// 🧪 Test Oraicle Embedding Service
// Platform AI Agents - Test script for Oraicle embedding service

const { OraicleEmbeddingService } = require('./utils/oraicleEmbeddingService.ts');

async function testOraicleEmbeddingService() {
  console.log('🧪 Testing Oraicle Embedding Service...\n');
  
  try {
    // Test 1: Initialize the service
    console.log('📋 Test 1: Service initialization');
    
    const embeddingService = OraicleEmbeddingService.getInstance();
    console.log('✅ Oraicle embedding service initialized successfully');
    
    // Test 2: Generate embedding for simple text
    console.log('\n📋 Test 2: Simple text embedding');
    
    const testText = 'This is a test document for vector embeddings.';
    const result = await embeddingService.generateEmbedding(testText);
    
    console.log('✅ Embedding generated successfully:');
    console.log(`  - Model: ${result.model}`);
    console.log(`  - Dimensions: ${result.embedding.length}`);
    console.log(`  - Cost: $${result.cost.toFixed(6)}`);
    console.log(`  - Tokens: ${result.usage.promptTokens}`);
    
    // Test 3: Generate embedding for longer text
    console.log('\n📋 Test 2: Longer text embedding');
    
    const longerText = `This is a longer test document that contains multiple sentences. 
    It should generate a different embedding vector. The embedding service should handle 
    longer texts efficiently and provide consistent results.`;
    
    const result2 = await embeddingService.generateEmbedding(longerText);
    
    console.log('✅ Longer text embedding generated:');
    console.log(`  - Model: ${result2.model}`);
    console.log(`  - Dimensions: ${result2.embedding.length}`);
    console.log(`  - Cost: $${result2.cost.toFixed(6)}`);
    console.log(`  - Tokens: ${result2.usage.promptTokens}`);
    
    // Test 4: Test caching
    console.log('\n📋 Test 4: Caching functionality');
    
    const cachedResult = await embeddingService.generateEmbedding(testText);
    console.log('✅ Cached embedding retrieved (should be faster)');
    
    // Test 5: Get cache statistics
    console.log('\n📋 Test 5: Cache statistics');
    
    const cacheStats = embeddingService.getCacheStats();
    console.log('✅ Cache statistics:');
    console.log(`  - Cache size: ${cacheStats.size}`);
    console.log(`  - Hit rate: ${cacheStats.hitRate}`);
    
    // Test 6: Test configuration update
    console.log('\n📋 Test 6: Configuration update');
    
    embeddingService.updateConfig({
      model: 'meta-llama/Llama-3.1-8B-Instruct',
      dimensions: 1536
    });
    console.log('✅ Configuration updated successfully');
    
    console.log('\n🎉 All Oraicle embedding service tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests
testOraicleEmbeddingService().catch(console.error); 