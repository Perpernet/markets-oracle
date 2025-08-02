// 🧪 Test Oraicle API Models Check
// Platform AI Agents - Verify Oraicle API models across all chat modes

const axios = require('axios');

async function checkOraicleModels() {
  console.log('🧪 Checking Oraicle API Models...\n');
  
  try {
    // Test 1: Get all available models
    console.log('📋 Test 1: Fetching all Oraicle models');
    
    const response = await axios.get('https://api.oraicle.me/v1/models', {
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 200) {
      const models = response.data.data || [];
      console.log(`✅ Successfully fetched ${models.length} models from Oraicle API`);
      
      // Display model categories
      const modelCategories = {};
      models.forEach(model => {
        const category = model.id.split('/')[0] || 'unknown';
        if (!modelCategories[category]) {
          modelCategories[category] = [];
        }
        modelCategories[category].push({
          id: model.id,
          name: model.name || model.id,
          type: model.type || 'unknown'
        });
      });
      
      console.log('\n📊 Model Categories:');
      Object.keys(modelCategories).forEach(category => {
        console.log(`\n${category.toUpperCase()}:`);
        modelCategories[category].forEach(model => {
          console.log(`  - ${model.id} (${model.type})`);
        });
      });
      
      // Test 2: Check specific model types
      console.log('\n📋 Test 2: Checking specific model types');
      
      const llamaModels = models.filter(m => m.id.includes('llama'));
      const qwenModels = models.filter(m => m.id.includes('qwen'));
      const gemmaModels = models.filter(m => m.id.includes('gemma'));
      const mistralModels = models.filter(m => m.id.includes('mistral'));
      
      console.log(`Llama Models: ${llamaModels.length}`);
      console.log(`Qwen Models: ${qwenModels.length}`);
      console.log(`Gemma Models: ${gemmaModels.length}`);
      console.log(`Mistral Models: ${mistralModels.length}`);
      
      // Test 3: Check model mapping in the system
      console.log('\n📋 Test 3: Checking model mapping in system');
      
      const fs = require('fs');
      const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
      
      // Extract model mapping function
      const modelMappingMatch = completionContent.match(/function mapModelToEndpoint\([^)]*\)[^{]*{[\s\S]*?}/);
      if (modelMappingMatch) {
        console.log('✅ Model mapping function found');
        console.log('Model mapping function:');
        console.log(modelMappingMatch[0]);
      } else {
        console.log('❌ Model mapping function not found');
      }
      
      // Test 4: Check for hardcoded models
      console.log('\n📋 Test 4: Checking for hardcoded model references');
      
      const hardcodedModels = [
        'meta-llama/Llama-3.1-8B-Instruct',
        'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
        'qwen/Qwen3-235B-A22B-Thinking',
        'microsoft/DialoGPT-medium'
      ];
      
      hardcodedModels.forEach(model => {
        const count = (completionContent.match(new RegExp(model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
        console.log(`${model}: ${count} references`);
      });
      
      // Test 5: Check service mode model usage
      console.log('\n📋 Test 5: Checking service mode model usage');
      
      const serviceModes = [
        'custom-agents', // Platform AI Agents
        'raw-response',  // RAW Response
        'data-extraction', // Data Extraction
        'analytical'     // Analytical
      ];
      
      serviceModes.forEach(mode => {
        const modeCount = (completionContent.match(new RegExp(mode, 'g')) || []).length;
        console.log(`${mode}: ${modeCount} references`);
      });
      
      // Test 6: Check if models are properly mapped
      console.log('\n📋 Test 6: Checking model endpoint mapping');
      
      const endpointMapping = {
        'meta-llama/Llama-3.1-8B-Instruct': 'https://api.oraicle.me/v1/chat/completions',
        'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8': 'https://api.oraicle.me/v1/chat/completions',
        'qwen/Qwen3-235B-A22B-Thinking': 'https://api.oraicle.me/v1/chat/completions'
      };
      
      Object.keys(endpointMapping).forEach(model => {
        const hasMapping = completionContent.includes(model) && completionContent.includes(endpointMapping[model]);
        console.log(`${model}: ${hasMapping ? '✅ Mapped' : '❌ Not mapped'}`);
      });
      
    } else {
      console.log(`❌ Failed to fetch models: ${response.status}`);
    }
    
  } catch (error) {
    console.error('❌ Error checking Oraicle models:', error.message);
  }
}

async function checkModelImplementation() {
  console.log('\n🧪 Checking Model Implementation Across All Chat Modes...\n');
  
  try {
    const fs = require('fs');
    const completionContent = fs.readFileSync('pages/api/chat/completion.ts', 'utf8');
    
    // Check 1: Model selection logic
    console.log('📋 Check 1: Model selection logic');
    
    const hasModelSelection = completionContent.includes('modelEndpoint') || completionContent.includes('mapModelToEndpoint');
    console.log(`Model selection logic: ${hasModelSelection ? '✅ Present' : '❌ Missing'}`);
    
    // Check 2: Service mode specific models
    console.log('\n📋 Check 2: Service mode specific models');
    
    const platformAgentModels = completionContent.match(/custom-agents.*model/g) || [];
    const rawResponseModels = completionContent.match(/raw-response.*model/g) || [];
    const dataExtractionModels = completionContent.match(/data-extraction.*model/g) || [];
    const analyticalModels = completionContent.match(/analytical.*model/g) || [];
    
    console.log(`Platform AI Agents models: ${platformAgentModels.length} references`);
    console.log(`RAW Response models: ${rawResponseModels.length} references`);
    console.log(`Data Extraction models: ${dataExtractionModels.length} references`);
    console.log(`Analytical models: ${analyticalModels.length} references`);
    
    // Check 3: Default model fallbacks
    console.log('\n📋 Check 3: Default model fallbacks');
    
    const hasDefaultModels = completionContent.includes('default') && completionContent.includes('model');
    console.log(`Default model fallbacks: ${hasDefaultModels ? '✅ Present' : '❌ Missing'}`);
    
    // Check 4: Model validation
    console.log('\n📋 Check 4: Model validation');
    
    const hasModelValidation = completionContent.includes('validate') || completionContent.includes('check');
    console.log(`Model validation: ${hasModelValidation ? '✅ Present' : '❌ Missing'}`);
    
    // Check 5: Error handling for invalid models
    console.log('\n📋 Check 5: Error handling for invalid models');
    
    const hasModelErrorHandling = completionContent.includes('catch') && completionContent.includes('model');
    console.log(`Model error handling: ${hasModelErrorHandling ? '✅ Present' : '❌ Missing'}`);
    
  } catch (error) {
    console.error('❌ Error checking model implementation:', error.message);
  }
}

async function runCompleteCheck() {
  await checkOraicleModels();
  await checkModelImplementation();
  
  console.log('\n🎉 Oraicle API Models Check Complete!');
}

// Run the complete check
runCompleteCheck().catch(console.error); 