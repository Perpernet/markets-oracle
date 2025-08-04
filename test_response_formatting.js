const axios = require('axios');
const BASE_URL = 'http://localhost:3000';
const USER_ID = 'demo-user';

async function testResponseFormatting() {
  console.log('🧪 TESTING RESPONSE FORMATTING QUALITY\n');

  try {
    // Test 1: Weather query to check formatting
    console.log('1️⃣ Testing Weather Query Formatting');
    const weatherQuery = 'What is the weather like in London next week? I am planning a business trip.';
    
    const weatherResponse = await axios.post(`${BASE_URL}/api/chat/completion`, {
      messages: [{ role: 'user', content: weatherQuery }],
      model: 'llama-3.3',
      serviceMode: 'custom-agents',
      userId: USER_ID
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': USER_ID
      }
    });

    console.log('✅ Weather Response Status:', weatherResponse.status);
    console.log('📝 Response Content Length:', weatherResponse.data.content?.length || 0);
    
    // Analyze the actual response content
    const responseContent = weatherResponse.data.content;
    console.log('\n📋 RESPONSE CONTENT ANALYSIS:');
    console.log('--- START OF RESPONSE ---');
    console.log(responseContent);
    console.log('--- END OF RESPONSE ---');
    
    // Check for formatting elements
    const hasHeaders = /\*\*.*?\*\*/.test(responseContent);
    const hasBulletPoints = /[-*•]\s/.test(responseContent);
    const hasEmojis = /[🌤️🌐📋💡🔮📅📍💡🎯📖🔍📊]/.test(responseContent);
    const hasWeatherInfo = /weather|temperature|forecast/i.test(responseContent);
    const hasLocationInfo = /london|weather|temperature/i.test(responseContent);
    const hasSections = /##|###/.test(responseContent);
    
    console.log('\n📊 FORMATTING ANALYSIS:');
    console.log('   - Has Headers (Bold Text):', hasHeaders);
    console.log('   - Has Bullet Points:', hasBulletPoints);
    console.log('   - Has Emojis:', hasEmojis);
    console.log('   - Has Section Headers (##/###):', hasSections);
    console.log('   - Mentions Weather Info:', hasWeatherInfo);
    console.log('   - Includes Location Info:', hasLocationInfo);
    
    // Check for specific formatting patterns
    const boldPatterns = responseContent.match(/\*\*.*?\*\*/g);
    const emojiPatterns = responseContent.match(/[🌤️🌐📋💡🔮📅📍💡🎯📖🔍📊]/g);
    
    console.log('\n🔍 DETAILED FORMATTING:');
    console.log('   - Bold Text Found:', boldPatterns ? boldPatterns.length : 0);
    if (boldPatterns) {
      console.log('   - Bold Examples:', boldPatterns.slice(0, 3));
    }
    console.log('   - Emojis Found:', emojiPatterns ? emojiPatterns.length : 0);
    if (emojiPatterns) {
      console.log('   - Emoji Examples:', emojiPatterns.slice(0, 5));
    }
    
    console.log('\n💡 RECOMMENDATIONS:');
    if (!hasHeaders) {
      console.log('   ❌ Missing bold headers - Consider using **bold** text for section titles');
    }
    if (!hasSections) {
      console.log('   ❌ Missing section headers - Consider using ## for main sections');
    }
    if (!hasBulletPoints) {
      console.log('   ❌ Missing bullet points - Consider using • for lists');
    }
    if (hasEmojis && hasBulletPoints) {
      console.log('   ✅ Good use of emojis and bullet points');
    }
    
    console.log('\n🎯 CONCLUSION:');
    if (hasHeaders && hasSections && hasBulletPoints && hasEmojis) {
      console.log('   ✅ Response has good industry-standard formatting');
    } else {
      console.log('   ⚠️ Response could benefit from better formatting structure');
      console.log('   💡 Consider enhancing the system prompt or using LlamaIndex for better structure');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testResponseFormatting().catch(console.error); 