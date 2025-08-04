const axios = require('axios');

async function testFormattingImprovement() {
  console.log('🧪 Testing Response Formatting Improvements\n');
  
  const baseUrl = 'http://localhost:3001';
  
  // Test with a travel query that should trigger proper formatting
  const testQuery = "I'm in Bar, tell me what to do here next 5 days. Also, send me weather forecast for next 5 days now";
  
  try {
    console.log(`Testing: "${testQuery}"`);
    console.log('─'.repeat(50));
    
    const response = await axios.post(`${baseUrl}/api/chat/completion`, {
      messages: [{ role: 'user', content: testQuery }],
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      serviceMode: 'custom-agents',
      oracleServices: ['weather-oracle', 'web-oracle'],
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const data = response.data;
    
    console.log('✅ Response received');
    console.log('\n📊 RESPONSE ANALYSIS:');
    console.log('Content length:', data.content?.length || 0);
    
    // Check for formatting improvements
    console.log('\n🎯 FORMATTING ANALYSIS:');
    
    const content = data.content || '';
    
    // Check for markdown headers
    const hasHeaders = content.includes('##') || content.includes('###');
    console.log('✅ Headers (##/###):', hasHeaders ? 'YES' : 'NO');
    
    // Check for bold text
    const hasBold = content.includes('**');
    console.log('✅ Bold text (**):', hasBold ? 'YES' : 'NO');
    
    // Check for bullet points
    const hasBullets = content.includes('- ') || content.includes('• ') || content.includes('* ');
    console.log('✅ Bullet points (-/•/*):', hasBullets ? 'YES' : 'NO');
    
    // Check for tables
    const hasTables = content.includes('|');
    console.log('✅ Tables (|):', hasTables ? 'YES' : 'NO');
    
    // Check for emojis
    const hasEmojis = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u.test(content);
    console.log('✅ Emojis:', hasEmojis ? 'YES' : 'NO');
    
    // Check for proper spacing
    const hasProperSpacing = content.includes('\n\n##') || content.includes('\n\n###');
    console.log('✅ Proper spacing around headers:', hasProperSpacing ? 'YES' : 'NO');
    
    // Show a preview of the formatted content
    console.log('\n📝 CONTENT PREVIEW:');
    console.log(content.substring(0, 500) + '...');
    
    // Overall formatting score
    const formattingScore = [hasHeaders, hasBold, hasBullets, hasTables, hasEmojis, hasProperSpacing].filter(Boolean).length;
    console.log(`\n🎯 FORMATTING SCORE: ${formattingScore}/6`);
    
    if (formattingScore >= 4) {
      console.log('✅ EXCELLENT: Response has good formatting!');
    } else if (formattingScore >= 2) {
      console.log('⚠️ GOOD: Response has some formatting but could be improved');
    } else {
      console.log('❌ POOR: Response lacks proper formatting');
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testFormattingImprovement().catch(console.error); 