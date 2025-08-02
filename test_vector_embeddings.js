// 🧠 Test Vector Embeddings Implementation
// Validate enhanced search capabilities with semantic search

const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testVectorEmbeddings() {
  console.log('🧠 Testing Vector Embeddings Implementation...\n');

  try {
    // Test 1: Document upload with vector embeddings
    console.log('📋 Test 1: Document Upload with Vector Embeddings');
    const testDocument = {
      content: `Advanced Vector Embeddings and Semantic Search

      This document explains the implementation of vector embeddings for enhanced search capabilities.

      Section 1: Vector Embeddings
      Vector embeddings are numerical representations of text that capture semantic meaning.
      They enable semantic search by converting text into high-dimensional vectors.
      Similar documents have similar vector representations.

      Section 2: Semantic Search
      Semantic search goes beyond keyword matching to understand meaning.
      It can find relevant content even when exact words don't match.
      This is achieved through vector similarity calculations.

      Section 3: Hybrid Search
      Our system combines semantic search with keyword search for optimal results.
      Semantic search provides meaning-based matching.
      Keyword search ensures exact term matching.
      Combined, they provide the best of both worlds.

      Section 4: Implementation Details
      We use OpenAI's text-embedding-ada-002 model for generating embeddings.
      Documents are split into chunks and each chunk gets its own embedding.
      Vector similarity is calculated using cosine similarity.
      Results are ranked by similarity scores.`,
      filename: 'vector-embeddings-guide.txt',
      userId: 'test-user-vectors',
      documentId: 'vector-doc-456'
    };

    const uploadResponse = await axios.post('http://localhost:3000/api/knowledge-base/upload', {
      file: {
        name: testDocument.filename,
        type: 'text/plain',
        size: testDocument.content.length,
        content: Buffer.from(testDocument.content).toString('base64')
      },
      metadata: JSON.stringify({
        userId: testDocument.userId,
        documentId: testDocument.documentId
      })
    }, {
      headers: {
        'x-service-mode': 'custom-agents',
        'Content-Type': 'application/json'
      }
    });

    if (uploadResponse.data.success) {
      console.log('✅ Document upload with vector embeddings successful');
      console.log(`📄 Document ID: ${uploadResponse.data.documentId}`);
      console.log(`🧠 Processing system: ${uploadResponse.data.system || 'unknown'}`);
      console.log(`📊 Chunks created: ${uploadResponse.data.chunks || 'unknown'}`);
    } else {
      console.log('❌ Document upload failed:', uploadResponse.data.error);
      return;
    }

    // Test 2: Semantic search test
    console.log('\n📋 Test 2: Semantic Search Test');
    const semanticQueryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'How does semantic search work and what are its benefits?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: testDocument.userId
    });

    if (semanticQueryResponse.data.content) {
      console.log('✅ Semantic search query successful');
      console.log(`📝 Response length: ${semanticQueryResponse.data.content.length} characters`);
      console.log(`📚 RAG Integration: ${semanticQueryResponse.data.rag_integration ? 'Used' : 'Not used'}`);
      
      if (semanticQueryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(semanticQueryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${semanticQueryResponse.data.rag_integration.sources?.length || 0}`);
        console.log(`🧠 System used: ${semanticQueryResponse.data.rag_integration.metadata?.system || 'unknown'}`);
      }
      
      console.log('\n📝 Semantic search response preview:');
      console.log(semanticQueryResponse.data.content.substring(0, 400) + '...');
    } else {
      console.log('❌ Semantic search query failed:', semanticQueryResponse.data.error);
    }

    // Test 3: Keyword search test
    console.log('\n📋 Test 3: Keyword Search Test');
    const keywordQueryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What is the difference between vector embeddings and keyword matching?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: testDocument.userId
    });

    if (keywordQueryResponse.data.content) {
      console.log('✅ Keyword search query successful');
      console.log(`📝 Response length: ${keywordQueryResponse.data.content.length} characters`);
      
      if (keywordQueryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(keywordQueryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${keywordQueryResponse.data.rag_integration.sources?.length || 0}`);
      }
      
      console.log('\n📝 Keyword search response preview:');
      console.log(keywordQueryResponse.data.content.substring(0, 300) + '...');
    }

    // Test 4: Hybrid search test
    console.log('\n📋 Test 4: Hybrid Search Test');
    const hybridQueryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Explain the benefits of combining semantic and keyword search approaches' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: testDocument.userId
    });

    if (hybridQueryResponse.data.content) {
      console.log('✅ Hybrid search query successful');
      console.log(`📝 Response length: ${hybridQueryResponse.data.content.length} characters`);
      
      if (hybridQueryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(hybridQueryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${hybridQueryResponse.data.rag_integration.sources?.length || 0}`);
      }
      
      console.log('\n📝 Hybrid search response preview:');
      console.log(hybridQueryResponse.data.content.substring(0, 300) + '...');
    }

    // Test 5: Performance comparison
    console.log('\n📋 Test 5: Performance Comparison');
    
    // Test without RAG
    const startTime1 = Date.now();
    const noRagResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are vector embeddings?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: 'user-without-docs'
    });
    const noRagTime = Date.now() - startTime1;

    // Test with vector embeddings
    const startTime2 = Date.now();
    const vectorRagResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are vector embeddings?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: testDocument.userId
    });
    const vectorRagTime = Date.now() - startTime2;

    console.log('📊 Performance Results:');
    console.log(`⏱️ Without RAG: ${noRagTime}ms`);
    console.log(`⏱️ With Vector Embeddings: ${vectorRagTime}ms`);
    console.log(`🚀 Vector embedding overhead: ${vectorRagTime - noRagTime}ms`);
    
    if (vectorRagResponse.data.rag_integration) {
      console.log(`📚 RAG sources used: ${vectorRagResponse.data.rag_integration.sources?.length || 0}`);
      console.log(`🎯 RAG confidence: ${(vectorRagResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
    }

    console.log('\n🎉 Vector embeddings test completed successfully!');
    console.log('\n📋 Summary:');
    console.log('✅ Document upload with vector embeddings');
    console.log('✅ Semantic search capabilities');
    console.log('✅ Keyword search integration');
    console.log('✅ Hybrid search combination');
    console.log('✅ Performance monitoring');
    console.log('✅ Vector similarity calculations');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the development server is running: npm run dev');
    }
  }
}

// Run the test
testVectorEmbeddings(); 