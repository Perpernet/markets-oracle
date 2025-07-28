#!/usr/bin/env node

/**
 * Quick Model Testing Script
 * Tests a few key models to validate functionality
 */

const fetch = require('node-fetch');

// Test a few key models
const TEST_MODELS = [
  'deepseek-ai/DeepSeek-R1-0528',
  'meta-llama/Llama-3.3-70B-Instruct',
  'mistralai/Mistral-Large-Instruct-2411',
  'microsoft/phi-4', // Small model that might not support tools
  'Qwen/Qwen3-235B-A22B-FP8'
];

async function quickTest(modelId) {
  console.log(`🧪 Testing ${modelId}...`);
  
  try {
    const payload = {
      model: modelId,
      messages: [{ role: 'user', content: 'Hello! Please respond with "Test successful" if you can read this.' }],
      oracleServices: [],
      serviceMode: 'models-only'
    };

    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      console.log(`✅ ${modelId}: Working`);
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ ${modelId}: HTTP ${response.status} - ${errorText}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ ${modelId}: ${error.message}`);
    return false;
  }
}

async function runQuickTest() {
  console.log('🚀 Quick Model Test\n');
  
  const results = [];
  
  for (const modelId of TEST_MODELS) {
    const success = await quickTest(modelId);
    results.push({ modelId, success });
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  console.log('\n📊 Results:');
  console.log('='.repeat(40));
  
  const working = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  console.log(`✅ Working: ${working.length}/${results.length}`);
  working.forEach(r => console.log(`  • ${r.modelId}`));
  
  if (failed.length > 0) {
    console.log(`\n❌ Failed: ${failed.length}/${results.length}`);
    failed.forEach(r => console.log(`  • ${r.modelId}`));
  }
  
  console.log('\n🎉 Quick test complete!');
}

// Run if called directly
if (require.main === module) {
  runQuickTest().catch(console.error);
} 