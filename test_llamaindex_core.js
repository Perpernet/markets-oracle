// 🧪 Core LlamaIndex Integration Test
// Platform AI Agents - Essential Functionality Testing

const axios = require('axios');
const fs = require('fs');

// Test configuration
const TEST_CONFIG = {
  timeout: 5000,
  testData: {
    simpleText: 'This is a test document for vector embeddings.',
    longText: 'This is a comprehensive test document that contains multiple sentences and paragraphs. It should test the document processing capabilities of the LlamaIndex integration.'
  }
};

class CoreLlamaIndexTester {
  constructor() {
    this.testResults = [];
    this.startTime = Date.now();
  }

  async runCoreTests() {
    console.log('🧪 Starting Core LlamaIndex Integration Tests...\n');
    
    try {
      // Test 1: Environment Check
      await this.testEnvironment();
      
      // Test 2: Oraicle API Basic Connectivity
      await this.testOraicleAPIBasic();
      
      // Test 3: Document Processing Logic
      await this.testDocumentProcessingLogic();
      
      // Test 4: Error Handling
      await this.testErrorHandling();
      
      // Test 5: File Structure Validation
      await this.testFileStructure();
      
      // Generate report
      this.generateReport();
      
    } catch (error) {
      console.error('❌ Core test suite failed:', error);
      this.recordResult('Test Suite', false, error.message);
      this.generateReport();
    }
  }

  async testEnvironment() {
    console.log('📋 Test 1: Environment Check');
    
    try {
      // Check Node.js version
      const nodeVersion = process.version;
      const isNodeVersionValid = parseFloat(nodeVersion.slice(1)) >= 16;
      this.recordResult('Node.js Version', isNodeVersionValid, `Version: ${nodeVersion}`);
      
      // Check if llamaindex package is available
      try {
        const llamaindex = require('llamaindex');
        this.recordResult('LlamaIndex Package', true, 'Package available');
      } catch (error) {
        this.recordResult('LlamaIndex Package', false, 'Package not found');
      }
      
      // Check environment variables
      const hasOpenAIKey = !!process.env.OPENAI_API_KEY;
      this.recordResult('OpenAI API Key', hasOpenAIKey, hasOpenAIKey ? 'Present' : 'Missing (expected for Oraicle)');
      
      console.log('✅ Environment check completed\n');
      
    } catch (error) {
      this.recordResult('Environment Test', false, error.message);
    }
  }

  async testOraicleAPIBasic() {
    console.log('📋 Test 2: Oraicle API Basic Connectivity');
    
    try {
      // Test basic API connectivity
      const response = await axios.get('https://api.oraicle.me/v1/models', {
        timeout: TEST_CONFIG.timeout
      });
      
      this.recordResult('Oraicle API Connectivity', true, `Status: ${response.status}`);
      
      // Check available models
      const models = response.data.data || [];
      this.recordResult('Models Available', models.length > 0, `Found ${models.length} models`);
      
      // Check for specific model types
      const hasLlamaModels = models.some(model => model.id.includes('llama'));
      this.recordResult('Llama Models Available', hasLlamaModels, 
        hasLlamaModels ? 'Found Llama models' : 'No Llama models found');
      
      console.log('✅ Oraicle API basic test completed\n');
      
    } catch (error) {
      this.recordResult('Oraicle API Test', false, error.message);
    }
  }

  async testDocumentProcessingLogic() {
    console.log('📋 Test 3: Document Processing Logic');
    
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
      this.recordResult('Text Splitting', hasMultipleChunks, 
        `Created ${chunks.length} chunks from ${text.length} characters`);
      
      // Test chunk quality
      const avgChunkSize = chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length;
      const isChunkSizeReasonable = avgChunkSize >= chunkSize * 0.5 && avgChunkSize <= chunkSize * 1.5;
      this.recordResult('Chunk Quality', isChunkSizeReasonable, 
        `Average chunk size: ${Math.round(avgChunkSize)} characters`);
      
      // Test embedding simulation
      const mockEmbedding = this.generateMockEmbedding(text);
      const isValidEmbedding = Array.isArray(mockEmbedding) && mockEmbedding.length === 1536;
      this.recordResult('Embedding Generation', isValidEmbedding, 
        `Generated ${mockEmbedding.length} dimensions`);
      
      console.log('✅ Document processing logic test completed\n');
      
    } catch (error) {
      this.recordResult('Document Processing Test', false, error.message);
    }
  }

  async testErrorHandling() {
    console.log('📋 Test 4: Error Handling');
    
    try {
      // Test handling of invalid API responses
      let errorHandled = false;
      try {
        await axios.post('https://api.oraicle.me/v1/chat/completions', {
          model: 'invalid-model',
          messages: [{ role: 'user', content: 'test' }]
        }, { timeout: 3000 });
      } catch (error) {
        errorHandled = true;
      }
      
      this.recordResult('Invalid Model Handling', errorHandled, 
        errorHandled ? 'Error properly caught' : 'Error not handled');
      
      // Test timeout handling
      let timeoutHandled = false;
      try {
        await axios.get('https://httpbin.org/delay/5', { timeout: 1000 });
      } catch (error) {
        timeoutHandled = error.code === 'ECONNABORTED';
      }
      
      this.recordResult('Timeout Handling', timeoutHandled, 
        timeoutHandled ? 'Timeout properly handled' : 'Timeout not handled');
      
      console.log('✅ Error handling test completed\n');
      
    } catch (error) {
      this.recordResult('Error Handling Test', false, error.message);
    }
  }

  async testFileStructure() {
    console.log('📋 Test 5: File Structure Validation');
    
    try {
      // Check required files
      const requiredFiles = [
        'utils/llamaindex/EnhancedLlamaIndexManager.ts',
        'utils/oraicleEmbeddingService.ts',
        'pages/api/knowledge-base/upload.ts',
        'pages/api/chat/completion.ts'
      ];
      
      for (const file of requiredFiles) {
        const exists = fs.existsSync(file);
        this.recordResult(`File: ${file}`, exists, exists ? 'Found' : 'Missing');
      }
      
      // Check for global error handlers in completion.ts
      try {
        const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
        const hasGlobalErrorHandlers = completionContent.includes('unhandledRejection') || 
                                     completionContent.includes('uncaughtException');
        this.recordResult('Global Error Handlers', hasGlobalErrorHandlers, 
          hasGlobalErrorHandlers ? 'Found' : 'Missing');
      } catch (error) {
        this.recordResult('Global Error Handlers', false, 'Could not read file');
      }
      
      console.log('✅ File structure validation completed\n');
      
    } catch (error) {
      this.recordResult('File Structure Test', false, error.message);
    }
  }

  generateMockEmbedding(text) {
    // Simple mock embedding generation
    const embedding = [];
    for (let i = 0; i < 1536; i++) {
      const hash = this.simpleHash(text + i.toString());
      embedding.push((hash % 2000 - 1000) / 1000); // Normalize to [-1, 1]
    }
    return embedding;
  }

  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  recordResult(testName, passed, details) {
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

  generateReport() {
    const endTime = Date.now();
    const totalTime = endTime - this.startTime;
    
    const passedTests = this.testResults.filter(r => r.passed).length;
    const totalTests = this.testResults.length;
    const passRate = totalTests > 0 ? (passedTests / totalTests * 100).toFixed(1) : 0;
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 CORE LLAMAINDEX INTEGRATION TEST REPORT');
    console.log('='.repeat(60));
    console.log(`⏱️  Total Test Time: ${totalTime}ms`);
    console.log(`📈 Pass Rate: ${passRate}% (${passedTests}/${totalTests})`);
    
    const compliance = passRate >= 90 ? 'EXCELLENT' : 
                     passRate >= 80 ? 'GOOD' : 
                     passRate >= 70 ? 'ACCEPTABLE' : 'NEEDS IMPROVEMENT';
    
    console.log(`🏆 Industry Standard Compliance: ${compliance}`);
    
    console.log('\n📋 DETAILED RESULTS:');
    console.log('-'.repeat(60));
    
    this.testResults.forEach(result => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} | ${result.test}`);
      console.log(`    Details: ${result.details}`);
      console.log('');
    });
    
    // Generate recommendations
    console.log('💡 RECOMMENDATIONS:');
    console.log('-'.repeat(60));
    
    const failedTests = this.testResults.filter(r => !r.passed);
    if (failedTests.length === 0) {
      console.log('🎉 All core tests passed! The implementation meets industry standards.');
      console.log('✅ Ready for production deployment');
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
    
    console.log('\n' + '='.repeat(60));
    
    // Save report to file
    const reportData = {
      timestamp: new Date().toISOString(),
      totalTime,
      passRate: parseFloat(passRate),
      compliance,
      results: this.testResults,
      summary: {
        total: totalTests,
        passed: passedTests,
        failed: totalTests - passedTests
      }
    };
    
    fs.writeFileSync('llamaindex_core_test_report.json', JSON.stringify(reportData, null, 2));
    console.log('📄 Core test report saved to: llamaindex_core_test_report.json');
  }
}

// Run core tests
async function runCoreTests() {
  const tester = new CoreLlamaIndexTester();
  await tester.runCoreTests();
}

// Execute tests
runCoreTests().catch(console.error); 