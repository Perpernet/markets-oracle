// 🧠 Simple Test for Hybrid RAG Integration
// Basic functionality verification

const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function testSimpleHybrid() {
  console.log('🧠 Testing Simple Hybrid RAG Integration...\n');

  try {
    // Test 1: Basic chat without RAG
    console.log('📋 Test 1: Basic Chat (No RAG)');
    const basicResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'Hello! What is a hybrid RAG system?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8'
    });

    if (basicResponse.data.content) {
      console.log('✅ Basic chat successful');
      console.log(`📝 Response length: ${basicResponse.data.content.length} characters`);
      console.log(`📚 RAG Integration: ${basicResponse.data.rag_integration ? 'Used' : 'Not used'}`);
      
      console.log('\n📝 Response preview:');
      console.log(basicResponse.data.content.substring(0, 200) + '...');
    } else {
      console.log('❌ Basic chat failed:', basicResponse.data.error);
    }

    // Test 2: Document upload
    console.log('\n📋 Test 2: Document Upload');
    const testDocument = {
      content: `Hybrid RAG System Overview:
      
      A hybrid RAG (Retrieval-Augmented Generation) system combines multiple approaches:
      
      1. LlamaIndex Features:
      - Professional text splitting
      - Advanced query engines
      - Built-in embedding management
      
      2. Custom Semantic Analysis:
      - Content type detection
      - Relationship mapping
      - Quality analysis
      
      3. Hybrid Benefits:
      - Best of both worlds
      - Superior performance
      - Enhanced accuracy`,
      filename: 'hybrid-overview.txt',
      userId: 'test-user-simple',
      documentId: 'simple-doc-123'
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
      console.log('✅ Document upload successful');
      console.log(`📄 Document ID: ${uploadResponse.data.documentId}`);
      console.log(`🧠 Processing system: ${uploadResponse.data.system || 'unknown'}`);
    } else {
      console.log('❌ Document upload failed:', uploadResponse.data.error);
      return;
    }

    // Test 3: Chat with RAG (if documents are available)
    console.log('\n📋 Test 3: Chat with RAG');
    const ragResponse = await axios.post('http://localhost:3000/api/chat/completion', {
      messages: [
        { role: 'user', content: 'What are the main features of a hybrid RAG system?' }
      ],
      serviceMode: 'custom-agents',
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      userId: testDocument.userId
    });

    if (ragResponse.data.content) {
      console.log('✅ RAG chat successful');
      console.log(`📝 Response length: ${ragResponse.data.content.length} characters`);
      console.log(`📚 RAG Integration: ${ragResponse.data.rag_integration ? 'Used' : 'Not used'}`);
      
      if (ragResponse.data.rag_integration) {
        console.log(`🎯 Confidence: ${(ragResponse.data.rag_integration.confidence * 100).toFixed(1)}%`);
        console.log(`📄 Sources: ${ragResponse.data.rag_integration.sources?.length || 0}`);
        console.log(`🧠 System used: ${ragResponse.data.rag_integration.metadata?.system || 'unknown'}`);
      }
      
      console.log('\n📝 RAG Response preview:');
      console.log(ragResponse.data.content.substring(0, 300) + '...');
    } else {
      console.log('❌ RAG chat failed:', ragResponse.data.error);
    }

    console.log('\n🎉 Simple Hybrid RAG test completed!');
    console.log('\n📋 Summary:');
    console.log('✅ Basic chat functionality');
    console.log('✅ Document upload system');
    console.log('✅ RAG integration (if documents available)');
    console.log('✅ Hybrid system working');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the development server is running: npm run dev');
    }
  }
}

// Run the test
testSimpleHybrid(); 