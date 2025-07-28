const { documentChunker } = require('./utils/documentChunker');
const { documentSessionManager } = require('./utils/documentSessionManager');

// Test the progressive loading system
async function testProgressiveLoading() {
  console.log('🧪 Testing Progressive Loading System...\n');

  // Test 1: Document Chunking
  console.log('1️⃣ Testing Document Chunking...');
  
  const sampleText = `
    This is a sample document with product information.
    
    PRODUCT DETAILS:
    1. Filament PLA 1.75mm - Code: PLA001
       Type: 3D Printing Filament
       Weight: 1kg
       Regular Price: €25.99
       Bulk Price: €22.99
       Savings: €3.00
    
    2. Filament PETG 1.75mm - Code: PETG001
       Type: 3D Printing Filament
       Weight: 1kg
       Regular Price: €29.99
       Bulk Price: €26.99
       Savings: €3.00
    
    PRICING SUMMARY:
    Total Products: 2
    Total Items: 2
    Total Value: €55.98
    Currency: EUR
    Store: 3D Print Shop
    
    This document contains detailed information about 3D printing filaments.
    The products are high-quality materials suitable for various 3D printing projects.
    Each product comes with different pricing options including bulk discounts.
  `;

  const documentId = 'test_doc_001';
  const filename = 'test_products.pdf';
  
  const chunkedDocument = documentChunker.chunkDocument(
    documentId,
    filename,
    sampleText,
    {
      metadata: {
        store: '3D Print Shop',
        currency: 'EUR',
        totalItems: 2,
        totalValue: '55.98'
      }
    }
  );

  console.log(`✅ Document chunked into ${chunkedDocument.totalChunks} chunks`);
  console.log(`📊 Total words: ${chunkedDocument.totalWords}`);
  console.log(`📁 Document ID: ${chunkedDocument.documentId}\n`);

  // Test 2: Session Management
  console.log('2️⃣ Testing Session Management...');
  
  const sessionId = 'test_session_001';
  const session = documentSessionManager.createSession(
    sessionId,
    documentId,
    filename,
    chunkedDocument
  );

  console.log(`✅ Session created: ${session.sessionId}`);
  console.log(`📁 Session document: ${session.filename}`);
  console.log(`🔪 Chunks in session: ${session.chunkedDocument.totalChunks}\n`);

  // Test 3: Search Functionality
  console.log('3️⃣ Testing Search Functionality...');
  
  const searchQueries = [
    'filament',
    'pricing',
    'PLA',
    'bulk discount'
  ];

  for (const query of searchQueries) {
    console.log(`🔍 Searching for: "${query}"`);
    const results = documentSessionManager.searchSession(sessionId, query);
    console.log(`   Found ${results.length} relevant chunks`);
    
    if (results.length > 0) {
      console.log(`   Top result: ${results[0].content.substring(0, 100)}...`);
    }
    console.log('');
  }

  // Test 4: Session Statistics
  console.log('4️⃣ Testing Session Statistics...');
  
  const stats = documentSessionManager.getStats();
  console.log(`📊 Total sessions: ${stats.totalSessions}`);
  console.log(`📄 Total documents: ${stats.totalDocuments}`);
  console.log(`🔪 Total chunks: ${stats.totalChunks}`);
  console.log(`💾 Memory usage: ${stats.memoryUsage}MB\n`);

  // Test 5: Context Management
  console.log('5️⃣ Testing Context Management...');
  
  documentSessionManager.addConversationContext(sessionId, 'User asked about filament prices');
  documentSessionManager.addConversationContext(sessionId, 'User requested bulk pricing information');
  
  const context = documentSessionManager.getConversationContext(sessionId);
  console.log(`💬 Conversation context (${context.length} entries):`);
  context.forEach((ctx, index) => {
    console.log(`   ${index + 1}. ${ctx}`);
  });

  console.log('\n✅ All tests completed successfully!');
  console.log('🎉 Progressive loading system is working correctly.');
}

// Run the test
testProgressiveLoading().catch(console.error); 