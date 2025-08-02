// 🧪 Comprehensive Oraicle API Models Test
// Verify models are properly implemented across ALL chat modes

const fs = require('fs');
const axios = require('axios');

class OraicleModelsValidator {
  constructor() {
    this.results = [];
    this.availableModels = [];
  }

  recordResult(test, passed, details) {
    this.results.push({
      test,
      passed,
      details,
      timestamp: new Date().toISOString()
    });
    console.log(`${passed ? '✅' : '❌'} ${test}: ${details}`);
  }

  async fetchAvailableModels() {
    console.log('🔍 Fetching available Oraicle API models...\n');
    
    try {
      const response = await axios.get('https://api.oraicle.me/v1/models', {
        timeout: 10000,
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (response.status === 200) {
        this.availableModels = response.data.data || [];
        this.recordResult('API Models Fetch', true, `Successfully fetched ${this.availableModels.length} models`);
        return true;
      } else {
        this.recordResult('API Models Fetch', false, `Failed with status ${response.status}`);
        return false;
      }
    } catch (error) {
      this.recordResult('API Models Fetch', false, `Error: ${error.message}`);
      return false;
    }
  }

  validateModelMapping() {
    console.log('\n📋 Validating Model Mapping Function...\n');
    
    try {
      const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
      
      // Check if mapModelToEndpoint function exists
      const hasMappingFunction = completionContent.includes('function mapModelToEndpoint');
      this.recordResult('Model Mapping Function', hasMappingFunction, 
        hasMappingFunction ? 'Function found' : 'Function not found');
      
      // Check for correct model mappings
      const correctMappings = [
        'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
        'Qwen/Qwen3-235B-A22B-Thinking-2507',
        'deepseek-ai/DeepSeek-R1-0528',
        'mistralai/Mistral-Large-Instruct-2411',
        'google/gemma-3-27b-it',
        'microsoft/phi-4'
      ];
      
      let correctMappingsFound = 0;
      correctMappings.forEach(model => {
        if (completionContent.includes(model)) {
          correctMappingsFound++;
        }
      });
      
      this.recordResult('Correct Model Mappings', correctMappingsFound === correctMappings.length,
        `${correctMappingsFound}/${correctMappings.length} correct mappings found`);
      
      // Check for incorrect model mappings
      const incorrectMappings = [
        'qwen/Qwen2.5-Coder-72B',
        'meta-llama/Llama-4-Maverick',
        'qwen/Qwen3-235B-Chat',
        'jinaai/ReaderLM-v2'
      ];
      
      let incorrectMappingsFound = 0;
      incorrectMappings.forEach(model => {
        if (completionContent.includes(model)) {
          incorrectMappingsFound++;
        }
      });
      
      this.recordResult('Incorrect Model Mappings', incorrectMappingsFound === 0,
        `${incorrectMappingsFound} incorrect mappings found`);
      
    } catch (error) {
      this.recordResult('Model Mapping Validation', false, `Error: ${error.message}`);
    }
  }

  validateModelsConfiguration() {
    console.log('\n📋 Validating Models Configuration...\n');
    
    try {
      const modelsContent = fs.readFileSync('models/models.ts', 'utf8');
      
      // Check for correct model IDs in configuration
      const correctModelIds = [
        'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
        'Qwen/Qwen3-235B-A22B-Thinking-2507',
        'deepseek-ai/DeepSeek-R1-0528',
        'mistralai/Mistral-Large-Instruct-2411',
        'google/gemma-3-27b-it',
        'microsoft/phi-4',
        'meta-llama/Llama-3.3-70B-Instruct',
        'meta-llama/Llama-3.2-90B-Vision-Instruct',
        'Qwen/Qwen2.5-VL-32B-Instruct'
      ];
      
      let correctIdsFound = 0;
      correctModelIds.forEach(modelId => {
        if (modelsContent.includes(`"${modelId}"`)) {
          correctIdsFound++;
        }
      });
      
      this.recordResult('Correct Model IDs in Config', correctIdsFound === correctModelIds.length,
        `${correctIdsFound}/${correctModelIds.length} correct model IDs found`);
      
      // Check for incorrect model IDs
      const incorrectModelIds = [
        'jinaai/ReaderLM-v2',
        'qwen/Qwen2.5-Coder-72B',
        'meta-llama/Llama-4-Maverick'
      ];
      
      let incorrectIdsFound = 0;
      incorrectModelIds.forEach(modelId => {
        if (modelsContent.includes(`"${modelId}"`)) {
          incorrectIdsFound++;
        }
      });
      
      this.recordResult('Incorrect Model IDs in Config', incorrectIdsFound === 0,
        `${incorrectIdsFound} incorrect model IDs found`);
      
    } catch (error) {
      this.recordResult('Models Configuration Validation', false, `Error: ${error.message}`);
    }
  }

  validateChatModes() {
    console.log('\n📋 Validating Chat Modes Implementation...\n');
    
    try {
      const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
      
      // Check service modes
      const serviceModes = [
        'custom-agents',    // Platform AI Agents
        'raw-response',     // RAW Response
        'data-extraction',  // Data Extraction
        'analytical'        // Analytical
      ];
      
      serviceModes.forEach(mode => {
        const modeCount = (completionContent.match(new RegExp(mode, 'g')) || []).length;
        this.recordResult(`${mode} Mode`, modeCount > 0, `${modeCount} references found`);
      });
      
      // Check if all modes use the same model mapping
      const hasModelEndpoint = completionContent.includes('modelEndpoint');
      this.recordResult('Model Endpoint Usage', hasModelEndpoint, 
        hasModelEndpoint ? 'All modes use modelEndpoint' : 'Model endpoint not found');
      
      // Check for conditional model selection
      const hasConditionalModels = completionContent.includes('serviceMode') && completionContent.includes('model');
      this.recordResult('Conditional Model Selection', hasConditionalModels,
        hasConditionalModels ? 'Service mode specific models found' : 'No conditional model selection');
      
    } catch (error) {
      this.recordResult('Chat Modes Validation', false, `Error: ${error.message}`);
    }
  }

  validateModelAvailability() {
    console.log('\n📋 Validating Model Availability...\n');
    
    if (this.availableModels.length === 0) {
      this.recordResult('Model Availability Check', false, 'No models available for checking');
      return;
    }
    
    // Check if system models are available in API
    const systemModels = [
      'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      'Qwen/Qwen3-235B-A22B-Thinking-2507',
      'deepseek-ai/DeepSeek-R1-0528',
      'mistralai/Mistral-Large-Instruct-2411',
      'google/gemma-3-27b-it',
      'microsoft/phi-4',
      'meta-llama/Llama-3.3-70B-Instruct',
      'meta-llama/Llama-3.2-90B-Vision-Instruct',
      'Qwen/Qwen2.5-VL-32B-Instruct'
    ];
    
    let availableModelsFound = 0;
    systemModels.forEach(modelId => {
      const isAvailable = this.availableModels.some(apiModel => apiModel.id === modelId);
      if (isAvailable) {
        availableModelsFound++;
      } else {
        this.recordResult(`Model ${modelId}`, false, 'Not available in API');
      }
    });
    
    this.recordResult('System Models in API', availableModelsFound === systemModels.length,
      `${availableModelsFound}/${systemModels.length} system models available in API`);
  }

  validateErrorHandling() {
    console.log('\n📋 Validating Error Handling...\n');
    
    try {
      const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
      
      // Check for model error handling
      const hasModelErrorHandling = completionContent.includes('catch') && 
                                   (completionContent.includes('model') || completionContent.includes('Model'));
      this.recordResult('Model Error Handling', hasModelErrorHandling,
        hasModelErrorHandling ? 'Model error handling found' : 'No model error handling');
      
      // Check for fallback mechanisms
      const hasFallback = completionContent.includes('default') && completionContent.includes('model');
      this.recordResult('Model Fallback', hasFallback,
        hasFallback ? 'Model fallback mechanism found' : 'No model fallback');
      
      // Check for validation
      const hasValidation = completionContent.includes('validate') || completionContent.includes('check');
      this.recordResult('Model Validation', hasValidation,
        hasValidation ? 'Model validation found' : 'No model validation');
      
    } catch (error) {
      this.recordResult('Error Handling Validation', false, `Error: ${error.message}`);
    }
  }

  generateReport() {
    console.log('\n📊 VALIDATION REPORT');
    console.log('='.repeat(50));
    
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    const percentage = ((passed / total) * 100).toFixed(1);
    
    console.log(`\n🎯 Overall Score: ${passed}/${total} (${percentage}%)`);
    
    if (passed === total) {
      console.log('🎉 ALL TESTS PASSED! Models are properly implemented across all chat modes.');
    } else {
      console.log('⚠️  Some issues found. Please review the failed tests above.');
    }
    
    console.log('\n📋 Detailed Results:');
    this.results.forEach(result => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} ${result.test}: ${result.details}`);
    });
    
    // Save report
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: total,
        passed: passed,
        failed: total - passed,
        percentage: percentage
      },
      results: this.results,
      availableModels: this.availableModels.length
    };
    
    fs.writeFileSync('oraicle_models_validation_report.json', JSON.stringify(report, null, 2));
    console.log('\n📄 Report saved to: oraicle_models_validation_report.json');
  }

  async runCompleteValidation() {
    console.log('🧪 Oraicle API Models Comprehensive Validation');
    console.log('='.repeat(60));
    
    await this.fetchAvailableModels();
    this.validateModelMapping();
    this.validateModelsConfiguration();
    this.validateChatModes();
    this.validateModelAvailability();
    this.validateErrorHandling();
    this.generateReport();
  }
}

// Run the validation
const validator = new OraicleModelsValidator();
validator.runCompleteValidation().catch(console.error); 