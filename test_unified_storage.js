// Test Unified Document Storage
const { unifiedDocumentStorage } = require('./utils/knowledgeBase/unifiedDocumentStorage.ts');

async function testUnifiedStorage() {
  try {
    console.log('🧪 Testing Unified Document Storage...');
    
    const userId = 'demo-user';
    
    // Test hasDocuments
    const hasDocs = unifiedDocumentStorage.hasDocuments(userId);
    console.log(`📚 Has documents: ${hasDocs}`);
    
    // Test getDocuments
    const documents = await unifiedDocumentStorage.getDocuments(userId);
    console.log(`📚 Documents found: ${documents.length}`);
    
    // Test getStats
    const stats = unifiedDocumentStorage.getStats();
    console.log(`📊 Stats:`, stats);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testUnifiedStorage(); 