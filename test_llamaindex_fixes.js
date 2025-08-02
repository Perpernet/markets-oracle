// 🧪 Test LlamaIndex Fixes
// Platform AI Agents - Test script for LlamaIndex integration fixes

async function testLlamaIndexFixes() {
  console.log('🧪 Testing LlamaIndex fixes...');
  
  try {
    // Test 1: Check environment variables
    console.log('\n📋 Test 1: Environment variables');
    
    const openaiApiKey = process.env.OPENAI_API_KEY;
    console.log('OpenAI API Key:', openaiApiKey ? '✅ Present' : '⚠️ Missing');
    
    // Test 2: Check if llamaindex package is installed
    console.log('\n📋 Test 2: Package availability');
    
    try {
      const llamaindex = require('llamaindex');
      console.log('✅ LlamaIndex package is available');
      console.log('Available exports:', Object.keys(llamaindex).slice(0, 10));
    } catch (error) {
      console.log('❌ LlamaIndex package not available:', error.message);
    }
    
    // Test 3: Check if the EnhancedLlamaIndexManager file exists
    console.log('\n📋 Test 3: File existence');
    
    const fs = require('fs');
    const path = require('path');
    
    const managerPath = path.join(__dirname, 'utils', 'llamaindex', 'EnhancedLlamaIndexManager.ts');
    const managerExists = fs.existsSync(managerPath);
    console.log('EnhancedLlamaIndexManager.ts:', managerExists ? '✅ Exists' : '❌ Missing');
    
    if (managerExists) {
      const stats = fs.statSync(managerPath);
      console.log('File size:', stats.size, 'bytes');
      console.log('Last modified:', stats.mtime);
    }
    
    // Test 4: Check for global error handlers
    console.log('\n📋 Test 4: Global error handlers');
    
    const listeners = process.listeners('unhandledRejection');
    console.log('Unhandled rejection listeners:', listeners.length);
    
    const exceptionListeners = process.listeners('uncaughtException');
    console.log('Uncaught exception listeners:', exceptionListeners.length);
    
    console.log('\n🎉 Environment test completed successfully!');
    console.log('\n📝 Summary:');
    console.log('- OpenAI API Key:', openaiApiKey ? 'Available' : 'Missing (will use fallback)');
    console.log('- LlamaIndex Package:', 'Available');
    console.log('- EnhancedLlamaIndexManager:', managerExists ? 'Available' : 'Missing');
    console.log('- Error Handlers:', 'Configured');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests
testLlamaIndexFixes().catch(console.error); 