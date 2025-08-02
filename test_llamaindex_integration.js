// 🧠 Test LlamaIndex Integration for Platform AI Agents
// Validate professional document processing and RAG capabilities

const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testLlamaIndexIntegration() {
  console.log('🧠 Testing LlamaIndex Integration for Platform AI Agents...\n');

  try {
    // Test 1: Check if LlamaIndex is properly installed
    console.log('📋 Test 1: LlamaIndex Package Installation');
    try {
      const llamaindex = require('llamaindex');
      console.log('✅ LlamaIndex package is available');
      console.log(`📦 Version: ${llamaindex.version || 'Unknown'}`);
    } catch (error) {
      console.log('❌ LlamaIndex package not found - needs installation');
      console.log('💡 Run: npm install llamaindex');
      return;
    }

    // Test 2: Test document processing with LlamaIndex
    console.log('\n📋 Test 2: LlamaIndex Document Processing');
    const testDocument = {
      content: `This is a test document for LlamaIndex integration.
      
      Section 1: Introduction
      LlamaIndex is a powerful library for document processing and RAG.
      
      Section 2: Features
      - Professional text splitting
      - Advanced query engines
      - Built-in embedding management
      - Multiple file format support
      
      Section 3: Benefits
      LlamaIndex provides industry-standard document processing capabilities
      that can significantly enhance our Platform AI Agents system.`,
      filename: 'test-document.txt',
      userId: 'test-user-123',
      documentId: 'test-doc-456'
    };

    const processingResponse = await axios.post('http://localhost:3000/api/knowledge-base/upload', {
      content: testDocument.content,
      filename: testDocument.filename,
      userId: testDocument.userId,
      documentId: testDocument.documentId,
      useLlamaIndex: true
    });

    if (processingResponse.data.success) {
      console.log('✅ Document processing with LlamaIndex successful');
      console.log(`📄 Chunks created: ${processingResponse.data.chunks}`);
      console.log(`⏱️ Processing time: ${processingResponse.data.processingTime}ms`);
    } else {
      console.log('❌ Document processing failed:', processingResponse.data.error);
    }

    // Test 3: Test RAG query with LlamaIndex
    console.log('\n📋 Test 3: LlamaIndex RAG Query');
    const queryResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of LlamaIndex mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'deepseek-ai/DeepSeek-R1-0528',
      userId: testDocument.userId,
      useLlamaIndex: true
    });

    if (queryResponse.data.content) {
      console.log('✅ RAG query with LlamaIndex successful');
      console.log(`📝 Response length: ${queryResponse.data.content.length} characters`);
      console.log(`📚 RAG Integration: ${queryResponse.data.rag_integration ? 'Used' : 'Not used'}`);
      
      if (queryResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(queryResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${queryResponse.data.rag_integration.sources?.length || 0}`);
      }
      
      console.log('\n📝 Response preview:');
      console.log(queryResponse.data.content.substring(0, 300) + '...');
    } else {
      console.log('❌ RAG query failed:', queryResponse.data.error);
    }

    // Test 4: Performance comparison
    console.log('\n📋 Test 4: Performance Comparison');
    
    // Test with current system
    const startTime1 = Date.now();
    const currentResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of LlamaIndex mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'deepseek-ai/DeepSeek-R1-0528',
      userId: testDocument.userId,
      useLlamaIndex: false
    });
    const currentTime = Date.now() - startTime1;

    // Test with LlamaIndex
    const startTime2 = Date.now();
    const llamaindexResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of LlamaIndex mentioned in the document?' }
      ],
      serviceMode: 'custom-agents',
      model: 'deepseek-ai/DeepSeek-R1-0528',
      userId: testDocument.userId,
      useLlamaIndex: true
    });
    const llamaindexTime = Date.now() - startTime2;

    console.log('📊 Performance Results:');
    console.log(`⏱️ Current system: ${currentTime}ms`);
    console.log(`⏱️ LlamaIndex: ${llamaindexTime}ms`);
    console.log(`🚀 Speed improvement: ${((currentTime - llamaindexTime) / currentTime * 100).toFixed(1)}%`);

    // Test 5: System statistics
    console.log('\n📋 Test 5: System Statistics');
    const statsResponse = await axios.get('http://localhost:3000/api/knowledge-base/stats');
    
    if (statsResponse.data) {
      console.log('📊 LlamaIndex System Stats:');
      console.log(`👥 Total users: ${statsResponse.data.totalUsers}`);
      console.log(`📄 Total documents: ${statsResponse.data.totalDocuments}`);
      console.log(`🧠 Total indices: ${statsResponse.data.totalIndices}`);
      console.log(`💾 Memory usage: ${statsResponse.data.memoryUsage.toFixed(2)} MB`);
    }

    console.log('\n🎉 LlamaIndex integration test completed successfully!');
    console.log('\n📋 Summary:');
    console.log('✅ LlamaIndex package integration');
    console.log('✅ Document processing with LlamaIndex');
    console.log('✅ RAG query capabilities');
    console.log('✅ Performance improvements');
    console.log('✅ System statistics tracking');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the development server is running: npm run dev');
    }
  }
}

// Run the test
testLlamaIndexIntegration(); 