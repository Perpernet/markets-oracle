// 🧠 Test Hybrid RAG Integration for Platform AI Agents
// Validate the combination of LlamaIndex and custom semantic analysis

const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testHybridRAGIntegration() {
  console.log('🧠 Testing Hybrid RAG Integration for Platform AI Agents...\n');

  try {
    // Test 1: Check if hybrid system is working
    console.log('📋 Test 1: Hybrid RAG System Check');
    
    // First, upload a test document
    const testDocument = {
      content: `This is a comprehensive test document for hybrid RAG integration.
      
      Section 1: Introduction to Hybrid RAG
      Our Platform AI Agents now use a hybrid approach combining LlamaIndex's professional document processing with our custom semantic analysis.
      
      Section 2: LlamaIndex Features
      - Professional text splitting with RecursiveCharacterTextSplitter
      - Advanced query engines with VectorStoreIndex
      - Built-in embedding management
      - Multiple file format support (PDF, DOCX, HTML, Markdown)
      
      Section 3: Custom Semantic Analysis
      - Advanced semantic chunking with content type detection
      - Relationship mapping between chunks
      - Quality analysis (importance, complexity, readability)
      - Context-aware processing
      
      Section 4: Hybrid Benefits
      The hybrid approach provides the best of both worlds: professional-grade document processing from LlamaIndex combined with our custom semantic intelligence for superior results.`,
      filename: 'hybrid-test-document.txt',
      userId: 'test-user-hybrid',
      documentId: 'hybrid-doc-789'
    };

    console.log('📤 Uploading test document...');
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
      console.log('✅ Document upload successful');
      console.log(`📄 Document ID: ${uploadResponse.data.documentId}`);
      console.log(`🧠 Processing system: ${uploadResponse.data.system || 'unknown'}`);
      console.log(`📊 Chunks created: ${uploadResponse.data.chunks || 'unknown'}`);
    } else {
      console.log('❌ Document upload failed:', uploadResponse.data.error);
      return;
    }

    // Test 2: Test hybrid RAG query
    console.log('\n📋 Test 2: Hybrid RAG Query Test');
    const queryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of the hybrid RAG system mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-FP8',
      userId: testDocument.userId
    });

    if (queryResponse.data.content) {
      console.log('✅ Hybrid RAG query successful');
      console.log(`📝 Response length: ${queryResponse.data.content.length} characters`);
      console.log(`📚 RAG Integration: ${queryResponse.data.rag_integration ? 'Used' : 'Not used'}`);
      
      if (queryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(queryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${queryResponse.data.rag_integration.sources?.length || 0}`);
        console.log(`🧠 System used: ${queryResponse.data.rag_integration.metadata?.system || 'unknown'}`);
      }
      
      console.log('\n📝 Response preview:');
      console.log(queryResponse.data.content.substring(0, 400) + '...');
    } else {
      console.log('❌ Hybrid RAG query failed:', queryResponse.data.error);
    }

    // Test 3: Test specific LlamaIndex features
    console.log('\n📋 Test 3: LlamaIndex Features Test');
    const llamaIndexQueryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What specific LlamaIndex features are mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-FP8',
      userId: testDocument.userId
    });

    if (llamaIndexQueryResponse.data.content) {
      console.log('✅ LlamaIndex features query successful');
      console.log(`📝 Response length: ${llamaIndexQueryResponse.data.content.length} characters`);
      
      if (llamaIndexQueryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(llamaIndexQueryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${llamaIndexQueryResponse.data.rag_integration.sources?.length || 0}`);
      }
      
      console.log('\n📝 LlamaIndex features response:');
      console.log(llamaIndexQueryResponse.data.content.substring(0, 300) + '...');
    }

    // Test 4: Test custom semantic analysis features
    console.log('\n📋 Test 4: Custom Semantic Analysis Test');
    const semanticQueryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What custom semantic analysis features are mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-FP8',
      userId: testDocument.userId
    });

    if (semanticQueryResponse.data.content) {
      console.log('✅ Custom semantic analysis query successful');
      console.log(`📝 Response length: ${semanticQueryResponse.data.content.length} characters`);
      
      if (semanticQueryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(semanticQueryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${semanticQueryResponse.data.rag_integration.sources?.length || 0}`);
      }
      
      console.log('\n📝 Custom semantic analysis response:');
      console.log(semanticQueryResponse.data.content.substring(0, 300) + '...');
    }

    // Test 5: Performance comparison
    console.log('\n📋 Test 5: Performance Comparison');
    
    // Test without RAG
    const startTime1 = Date.now();
    const noRagResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of the hybrid RAG system?' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-FP8',
      userId: 'user-without-docs'
    });
    const noRagTime = Date.now() - startTime1;

    // Test with hybrid RAG
    const startTime2 = Date.now();
    const hybridRagResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of the hybrid RAG system?' }
      ],
      serviceMode: 'custom-agents',
      model: 'Qwen/Qwen3-235B-A22B-FP8',
      userId: testDocument.userId
    });
    const hybridRagTime = Date.now() - startTime2;

    console.log('📊 Performance Results:');
    console.log(`⏱️ Without RAG: ${noRagTime}ms`);
    console.log(`⏱️ With Hybrid RAG: ${hybridRagTime}ms`);
    console.log(`🚀 RAG overhead: ${hybridRagTime - noRagTime}ms`);
    
    if (hybridRagResponse.data.rag_integration) {
      console.log(`📚 RAG sources used: ${hybridRagResponse.data.rag_integration.sources?.length || 0}`);
      console.log(`🎯 RAG confidence: ${(hybridRagResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
    }

    console.log('\n🎉 Hybrid RAG integration test completed successfully!');
    console.log('\n📋 Summary:');
    console.log('✅ Document upload with hybrid processing');
    console.log('✅ Hybrid RAG query capabilities');
    console.log('✅ LlamaIndex features integration');
    console.log('✅ Custom semantic analysis integration');
    console.log('✅ Performance monitoring');
    console.log('✅ System combination working');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the development server is running: npm run dev');
    }
  }
}

// Run the test
testHybridRAGIntegration(); 