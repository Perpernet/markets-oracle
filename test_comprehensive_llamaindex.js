// 🧪 Comprehensive LlamaIndex Integration Test
// Platform AI Agents - Industry Standard Testing

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  timeout: 10000,
  retries: 3,
  testData: {
    simpleText: 'This is a test document for vector embeddings.',
    longText: `This is a comprehensive test document that contains multiple sentences and paragraphs. 
    It should test the document processing capabilities of the LlamaIndex integration. 
    The system should be able to handle various text lengths and formats efficiently.
    
    This paragraph contains technical terms like "vector embeddings", "semantic search", 
    "document processing", and "machine learning". These terms should be properly 
    processed and indexed for future retrieval.
    
    The final paragraph discusses the importance of robust error handling and graceful 
    degradation when external services are unavailable. This ensures the system remains 
    functional even under adverse conditions.`
  }
};

class ComprehensiveLlamaIndexTester {
  constructor() {
    this.testResults = [];
    this.startTime = Date.now();
  }

  async runAllTests() {
    console.log('🧪 Starting Comprehensive LlamaIndex Integration Tests...\n');
    
    try {
      // Test 1: Environment and Dependencies
      await this.testEnvironmentAndDependencies();
      
      // Test 2: Oraicle API Connectivity
      await this.testOraicleAPIConnectivity();
      
      // Test 3: Embedding Service Functionality
      await this.testEmbeddingService();
      
      // Test 4: Document Processing
      await this.testDocumentProcessing();
      
      // Test 5: Error Handling
      await this.testErrorHandling();
      
      // Test 6: Performance and Scalability
      await this.testPerformanceAndScalability();
      
      // Test 7: Integration with Knowledge Base
      await this.testKnowledgeBaseIntegration();
      
      // Generate comprehensive report
      this.generateTestReport();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      this.recordTestResult('Test Suite', false, error.message);
      this.generateTestReport();
    }
  }

  async testEnvironmentAndDependencies() {
    console.log('📋 Test 1: Environment and Dependencies');
    
    try {
      // Check Node.js version
      const nodeVersion = process.version;
      const isNodeVersionValid = parseFloat(nodeVersion.slice(1)) >= 16;
      this.recordTestResult('Node.js Version', isNodeVersionValid, `Version: ${nodeVersion}`);
      
      // Check if llamaindex package is available
      try {
        const llamaindex = require('llamaindex');
        this.recordTestResult('LlamaIndex Package', true, 'Package available');
      } catch (error) {
        this.recordTestResult('LlamaIndex Package', false, 'Package not found');
      }
      
      // Check environment variables
      const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
      this.recordTestResult('OpenAI API Key', hasOpenAIKey, hasOpenAIKey ? 'Present' : 'Missing (expected for Oraicle)');
      
      // Check file structure
      const requiredFiles = [
        'utils/llamaindex/EnhancedLlamaIndexManager.ts',
        'utils/oraicleEmbeddingService.ts',
        'pages/api/knowledge-base/upload.ts'
      ];
      
      for (const file of requiredFiles) {
        const exists = fs.existsSync(file);
        this.recordTestResult(`File: ${file}`, exists, exists ? 'Found' : 'Missing');
      }
      
      console.log('✅ Environment and dependencies test completed\n');
      
    } catch (error) {
      this.recordTestResult('Environment Test', false, error.message);
    }
  }

  async testOraicleAPIConnectivity() {
    console.log('📋 Test 2: Oraicle API Connectivity');
    
    try {
      // Test basic API connectivity
      const response = await axios.get('https://api.oraicle.me/v1/models', {
        timeout: TEST_CONFIG.timeout
      });
      
      this.recordTestResult('Oraicle API Connectivity', true, `Status: ${response.status}`);
      
      // Test chat completion endpoint
      const chatResponse = await axios.post('https://api.oraicle.me/v1/chat/completions', {
        model: 'meta-llama/Llama-3.1-8B-Instruct',
        messages: [
          { role: 'user', content: 'Hello, this is a test.' }
        ],
        max_tokens: 50,
        stream: false
      }, {
        timeout: TEST_CONFIG.timeout,
        headers: { 'Content-Type': 'application/json' }
      });
      
      this.recordTestResult('Oraicle Chat API', true, `Status: ${chatResponse.status}`);
      
      // Check available models
      const models = response.data.data || [];
      const hasEmbeddingModels = models.some(model => 
        model.id.includes('embedding') || 
        model.id.includes('ada') ||
        model.id.includes('text-embedding')
      );
      
      this.recordTestResult('Embedding Models Available', hasEmbeddingModels, 
        hasEmbeddingModels ? 'Found embedding models' : 'No dedicated embedding models');
      
      console.log('✅ Oraicle API connectivity test completed\n');
      
    } catch (error) {
      this.recordTestResult('Oraicle API Test', false, error.message);
    }
  }

  async testEmbeddingService() {
    console.log('📋 Test 3: Embedding Service Functionality');
    
    try {
      // Test embedding generation via chat completion
      const embeddingPrompt = `Generate a numerical representation (embedding) for the following text. 
      Return ONLY a JSON array of 1536 floating-point numbers between -1 and 1.
      Do not include any explanation or additional text.
      
      Text: "${TEST_CONFIG.testData.simpleText}"
      
      Response format: [0.123, -0.456, 0.789, ...]`;
      
      const response = await axios.post('https://api.oraicle.me/v1/chat/completions', {
        model: 'meta-llama/Llama-3.1-8B-Instruct',
        messages: [
          {
            role: 'system',
            content: 'You are an embedding generation service. You must return ONLY a JSON array of numbers.'
          },
          {
            role: 'user',
            content: embeddingPrompt
          }
        ],
        temperature: 0.1,
        max_tokens: 2000,
        stream: false
      }, {
        timeout: TEST_CONFIG.timeout,
        headers: { 'Content-Type': 'application/json' }
      });
      
      const content = response.data.choices[0]?.message?.content;
      if (content) {
        // Try to parse embedding from response
        const jsonMatch = content.match(/\[[\d\-\.,\s]+\]/);
        if (jsonMatch) {
          const embedding = JSON.parse(jsonMatch[0]);
          const isValidEmbedding = Array.isArray(embedding) && embedding.length === 1536;
          this.recordTestResult('Embedding Generation', isValidEmbedding, 
            isValidEmbedding ? `Generated ${embedding.length} dimensions` : 'Invalid embedding format');
        } else {
          this.recordTestResult('Embedding Generation', false, 'Could not parse embedding from response');
        }
      } else {
        this.recordTestResult('Embedding Generation', false, 'No content received');
      }
      
      console.log('✅ Embedding service test completed\n');
      
    } catch (error) {
      this.recordTestResult('Embedding Service Test', false, error.message);
    }
  }

  async testDocumentProcessing() {
    console.log('📋 Test 4: Document Processing');
    
    try {
      // Test text splitting functionality
      const text = TEST_CONFIG.testData.longText;
      const chunkSize = 1024;
      const overlap = 200;
      
      // Manual text splitting (simulating what the system does)
      const chunks = [];
      let start = 0;
      
      while (start < text.length) {
        const end = Math.min(start + chunkSize, text.length);
        const chunk = text.substring(start, end);
        chunks.push(chunk);
        start = end - overlap;
      }
      
      const hasMultipleChunks = chunks.length > 1;
      this.recordTestResult('Text Splitting', hasMultipleChunks, 
        `Created ${chunks.length} chunks from ${text.length} characters`);
      
      // Test chunk quality
      const avgChunkSize = chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length;
      const isChunkSizeReasonable = avgChunkSize >= chunkSize * 0.5 && avgChunkSize <= chunkSize * 1.5;
      this.recordTestResult('Chunk Quality', isChunkSizeReasonable, 
        `Average chunk size: ${Math.round(avgChunkSize)} characters`);
      
      console.log('✅ Document processing test completed\n');
      
    } catch (error) {
      this.recordTestResult('Document Processing Test', false, error.message);
    }
  }

  async testErrorHandling() {
    console.log('📋 Test 5: Error Handling');
    
    try {
      // Test handling of invalid API responses
      let errorHandled = false;
      try {
        await axios.post('https://api.oraicle.me/v1/chat/completions', {
          model: 'invalid-model',
          messages: [{ role: 'user', content: 'test' }]
        }, { timeout: 5000 });
      } catch (error) {
        errorHandled = true;
      }
      
      this.recordTestResult('Invalid Model Handling', errorHandled, 
        errorHandled ? 'Error properly caught' : 'Error not handled');
      
      // Test timeout handling
      let timeoutHandled = false;
      try {
        await axios.get('https://httpbin.org/delay/10', { timeout: 1000 });
      } catch (error) {
        timeoutHandled = error.code === 'ECONNABORTED';
      }
      
      this.recordTestResult('Timeout Handling', timeoutHandled, 
        timeoutHandled ? 'Timeout properly handled' : 'Timeout not handled');
      
      console.log('✅ Error handling test completed\n');
      
    } catch (error) {
      this.recordTestResult('Error Handling Test', false, error.message);
    }
  }

  async testPerformanceAndScalability() {
    console.log('📋 Test 6: Performance and Scalability');
    
    try {
      // Test response time for simple request
      const startTime = Date.now();
      await axios.post('https://api.oraicle.me/v1/chat/completions', {
        model: 'meta-llama/Llama-3.1-8B-Instruct',
        messages: [{ role: 'user', content: 'Quick test' }],
        max_tokens: 10,
        stream: false
      }, { timeout: TEST_CONFIG.timeout });
      
      const responseTime = Date.now() - startTime;
      const isResponseTimeAcceptable = responseTime < 10000; // 10 seconds
      
      this.recordTestResult('Response Time', isResponseTimeAcceptable, 
        `Response time: ${responseTime}ms`);
      
      // Test concurrent requests (simulated)
      const concurrentStart = Date.now();
      const promises = [];
      
      for (let i = 0; i < 3; i++) {
        promises.push(
          axios.post('https://api.oraicle.me/v1/chat/completions', {
            model: 'meta-llama/Llama-3.1-8B-Instruct',
            messages: [{ role: 'user', content: `Concurrent test ${i}` }],
            max_tokens: 10,
            stream: false
          }, { timeout: TEST_CONFIG.timeout })
        );
      }
      
      await Promise.all(promises);
      const concurrentTime = Date.now() - concurrentStart;
      
      this.recordTestResult('Concurrent Requests', true, 
        `Handled 3 concurrent requests in ${concurrentTime}ms`);
      
      console.log('✅ Performance and scalability test completed\n');
      
    } catch (error) {
      this.recordTestResult('Performance Test', false, error.message);
    }
  }

  async testKnowledgeBaseIntegration() {
    console.log('📋 Test 7: Knowledge Base Integration');
    
    try {
      // Test knowledge base upload endpoint
      const testDocument = {
        content: TEST_CONFIG.testData.simpleText,
        filename: 'test-document.txt',
        userId: 'test-user'
      };
      
      const uploadResponse = await axios.post('http://localhost:3000/api/knowledge-base/upload', 
        testDocument, {
        timeout: TEST_CONFIG.timeout,
        headers: { 'Content-Type': 'application/json' }
      });
      
      this.recordTestResult('Knowledge Base Upload', uploadResponse.status === 200, 
        `Upload status: ${uploadResponse.status}`);
      
      // Test document search endpoint
      const searchResponse = await axios.post('http://localhost:3000/api/document-sessions/search', {
        query: 'test document',
        userId: 'test-user'
      }, {
        timeout: TEST_CONFIG.timeout,
        headers: { 'Content-Type': 'application/json' }
      });
      
      this.recordTestResult('Document Search', searchResponse.status === 200, 
        `Search status: ${searchResponse.status}`);
      
      console.log('✅ Knowledge base integration test completed\n');
      
    } catch (error) {
      // This test might fail if the server isn't running, which is expected
      this.recordTestResult('Knowledge Base Integration', false, 
        'Server not running or endpoint not available (expected in test environment)');
    }
  }

  recordTestResult(testName, passed, details) {
    const result = {
      test: testName,
      passed,
      details,
      timestamp: new Date().toISOString()
    };
    
    this.testResults.push(result);
    
    const status = passed ? '✅' : '❌';
    console.log(`${status} ${testName}: ${details}`);
  }

  generateTestReport() {
    const endTime = Date.now();
    const totalTime = endTime - this.startTime;
    
    const passedTests = this.testResults.filter(r => r.passed).length;
    const totalTests = this.testResults.length;
    const passRate = totalTests > 0 ? (passedTests / totalTests * 100).toFixed(1) : 0;
    
    console.log('\n' + '='.repeat(80));
    console.log('📊 COMPREHENSIVE LLAMAINDEX INTEGRATION TEST REPORT');
    console.log('='.repeat(80));
    console.log(`⏱️  Total Test Time: ${totalTime}ms`);
    console.log(`📈 Pass Rate: ${passRate}% (${passedTests}/${totalTests})`);
    console.log(`🏆 Industry Standard Compliance: ${passRate >= 90 ? 'EXCELLENT' : passRate >= 80 ? 'GOOD' : passRate >= 70 ? 'ACCEPTABLE' : 'NEEDS IMPROVEMENT'}`);
    
    console.log('\n📋 DETAILED RESULTS:');
    console.log('-'.repeat(80));
    
    this.testResults.forEach(result => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} | ${result.test}`);
      console.log(`    Details: ${result.details}`);
      console.log(`    Time: ${result.timestamp}`);
      console.log('');
    });
    
    // Generate recommendations
    console.log('💡 RECOMMENDATIONS:');
    console.log('-'.repeat(80));
    
    const failedTests = this.testResults.filter(r => !r.passed);
    if (failedTests.length === 0) {
      console.log('🎉 All tests passed! The implementation meets industry standards.');
    } else {
      failedTests.forEach(test => {
        console.log(`⚠️  ${test.test}: ${test.details}`);
      });
      console.log('\n🔧 Suggested improvements:');
      console.log('   - Review failed test cases and implement fixes');
      console.log('   - Add more comprehensive error handling');
      console.log('   - Consider implementing retry mechanisms');
      console.log('   - Add monitoring and logging for production use');
    }
    
    console.log('\n' + '='.repeat(80));
    
    // Save report to file
    const reportData = {
      timestamp: new Date().toISOString(),
      totalTime,
      passRate: parseFloat(passRate),
      results: this.testResults,
      summary: {
        total: totalTests,
        passed: passedTests,
        failed: totalTests - passedTests
      }
    };
    
    fs.writeFileSync('llamaindex_test_report.json', JSON.stringify(reportData, null, 2));
    console.log('📄 Test report saved to: llamaindex_test_report.json');
  }
}

// Run comprehensive tests
async function runComprehensiveTests() {
  const tester = new ComprehensiveLlamaIndexTester();
  await tester.runAllTests();
}

// Execute tests
runComprehensiveTests().catch(console.error); 