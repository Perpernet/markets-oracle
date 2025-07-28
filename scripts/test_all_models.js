#!/usr/bin/env node

/**
 * Comprehensive Model Testing Script
 * Tests all available models and identifies tool compatibility
 */

const fetch = require('node-fetch');

// Models that typically don't support tools/function calling
const MODELS_WITHOUT_TOOL_SUPPORT = [
  // Small models (usually < 7B parameters)
  'microsoft/phi-4',
  'openbmb/MiniCPM3-4B',
  'ibm-granite/granite-3.1-8b-instruct',
  'THUDM/glm-4-9b-chat',
  'nvidia/AceMath-7B-Instruct',
  
  // Vision models (may not support function calling)
  'meta-llama/Llama-3.2-90B-Vision-Instruct',
  'Qwen/Qwen2.5-VL-32B-Instruct',
  
  // Some economy models
  'mistralai/Devstral-Small-2505',
  'mistralai/Magistral-Small-2506',
  'mistralai/Ministral-8B-Instruct-2410'
];

// Test message for basic functionality
const TEST_MESSAGE = "Hello! Please respond with 'Model test successful' if you can read this message.";

// Test message for tool compatibility
const TOOL_TEST_MESSAGE = "What's the current weather in New York? Please use any available tools to get real-time information.";

async function testModel(modelId, testType = 'basic') {
  const startTime = Date.now();
  
  try {
    console.log(`🧪 Testing ${modelId} (${testType})...`);
    
    const payload = {
      model: modelId,
      messages: [
        {
          role: 'user',
          content: testType === 'basic' ? TEST_MESSAGE : TOOL_TEST_MESSAGE
        }
      ],
      oracleServices: testType === 'tools' ? ['web-oracle'] : [],
      serviceMode: testType === 'tools' ? 'models-only' : 'models-only'
    };

    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const processingTime = Date.now() - startTime;
    
    if (!response.ok) {
      const errorText = await response.text();
      console.log(`❌ ${modelId} (${testType}): HTTP ${response.status} - ${errorText}`);
      return {
        modelId,
        testType,
        success: false,
        error: `HTTP ${response.status}: ${errorText}`,
        processingTime
      };
    }

    // For basic tests, we just check if it responds
    if (testType === 'basic') {
      console.log(`✅ ${modelId} (basic): Responded successfully (${processingTime}ms)`);
      return {
        modelId,
        testType,
        success: true,
        processingTime
      };
    }

    // For tool tests, we need to check the response content
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let responseContent = '';
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value, { stream: true });
      responseContent += chunk;
    }

    // Check if the response indicates tool usage
    const hasToolUsage = responseContent.includes('weather') || 
                        responseContent.includes('oracle') || 
                        responseContent.includes('web search') ||
                        responseContent.includes('real-time');

    if (hasToolUsage) {
      console.log(`✅ ${modelId} (tools): Tool usage detected (${processingTime}ms)`);
      return {
        modelId,
        testType,
        success: true,
        toolSupport: true,
        processingTime
      };
    } else {
      console.log(`⚠️ ${modelId} (tools): No tool usage detected (${processingTime}ms)`);
      return {
        modelId,
        testType,
        success: true,
        toolSupport: false,
        processingTime
      };
    }

  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.log(`❌ ${modelId} (${testType}): ${error.message} (${processingTime}ms)`);
    return {
      modelId,
      testType,
      success: false,
      error: error.message,
      processingTime
    };
  }
}

async function getAllModels() {
  try {
    const response = await fetch('http://localhost:3000/api/test-models');
    const data = await response.json();
    
    if (data.success && data.models) {
      return data.models.map(model => model.id);
    } else {
      throw new Error('Failed to fetch models');
    }
  } catch (error) {
    console.error('❌ Failed to fetch models:', error.message);
    return [];
  }
}

async function runComprehensiveTest() {
  console.log('🚀 Starting comprehensive model testing...\n');
  
  const models = await getAllModels();
  
  if (models.length === 0) {
    console.error('❌ No models available for testing');
    return;
  }

  console.log(`📊 Found ${models.length} models to test\n`);
  
  const results = {
    basic: [],
    tools: [],
    summary: {
      total: models.length,
      basicSuccess: 0,
      basicFailed: 0,
      toolSuccess: 0,
      toolFailed: 0,
      toolSupported: 0,
      toolNotSupported: 0
    }
  };

  // Test each model with basic functionality
  console.log('🔍 Phase 1: Testing basic functionality...\n');
  for (const modelId of models) {
    const result = await testModel(modelId, 'basic');
    results.basic.push(result);
    
    if (result.success) {
      results.summary.basicSuccess++;
    } else {
      results.summary.basicFailed++;
    }
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n🔧 Phase 2: Testing tool compatibility...\n');
  for (const modelId of models) {
    const result = await testModel(modelId, 'tools');
    results.tools.push(result);
    
    if (result.success) {
      results.summary.toolSuccess++;
      if (result.toolSupport) {
        results.summary.toolSupported++;
      } else {
        results.summary.toolNotSupported++;
      }
    } else {
      results.summary.toolFailed++;
    }
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Generate comprehensive report
  console.log('\n📋 COMPREHENSIVE TEST RESULTS\n');
  console.log('=' .repeat(50));
  
  console.log(`\n📊 SUMMARY:`);
  console.log(`Total Models: ${results.summary.total}`);
  console.log(`Basic Tests - Success: ${results.summary.basicSuccess}, Failed: ${results.summary.basicFailed}`);
  console.log(`Tool Tests - Success: ${results.summary.toolSuccess}, Failed: ${results.summary.toolFailed}`);
  console.log(`Tool Support - Supported: ${results.summary.toolSupported}, Not Supported: ${results.summary.toolNotSupported}`);

  console.log(`\n✅ WORKING MODELS (Basic):`);
  results.basic
    .filter(r => r.success)
    .forEach(r => console.log(`  • ${r.modelId} (${r.processingTime}ms)`));

  console.log(`\n❌ FAILED MODELS (Basic):`);
  results.basic
    .filter(r => !r.success)
    .forEach(r => console.log(`  • ${r.modelId}: ${r.error}`));

  console.log(`\n🔧 TOOL-COMPATIBLE MODELS:`);
  results.tools
    .filter(r => r.success && r.toolSupport)
    .forEach(r => console.log(`  • ${r.modelId} (${r.processingTime}ms)`));

  console.log(`\n⚠️ TOOL-INCOMPATIBLE MODELS:`);
  const toolIncompatible = results.tools
    .filter(r => r.success && !r.toolSupport)
    .map(r => r.modelId);
  
  toolIncompatible.forEach(modelId => {
    const isExpected = MODELS_WITHOUT_TOOL_SUPPORT.includes(modelId);
    console.log(`  • ${modelId}${isExpected ? ' (expected)' : ' (unexpected)'}`);
  });

  console.log(`\n❌ TOOL TEST FAILED MODELS:`);
  results.tools
    .filter(r => !r.success)
    .forEach(r => console.log(`  • ${r.modelId}: ${r.error}`));

  // Generate configuration for tool warnings
  console.log(`\n🔧 CONFIGURATION FOR TOOL WARNINGS:`);
  console.log('Add these models to your tool warning system:');
  console.log('const MODELS_WITHOUT_TOOL_SUPPORT = [');
  toolIncompatible.forEach(modelId => {
    console.log(`  '${modelId}',`);
  });
  console.log('];');

  console.log('\n' + '='.repeat(50));
  console.log('🎉 Testing complete!');
}

// Run the test if this script is executed directly
if (require.main === module) {
  runComprehensiveTest().catch(console.error);
}

module.exports = { testModel, getAllModels, runComprehensiveTest }; 