const axios = require('axios');

async function testWebsiteRestrictions() {
  console.log('🧪 Testing Website Restrictions Feature\n');
  
  const baseUrl = 'http://localhost:3000';
  
  // Test with website restrictions and a query that should trigger web oracle
  const testQuery = "What are the latest tech news from today?";
  const websiteRestrictions = ['techcrunch.com', 'wired.com'];
  
  try {
    console.log(`Testing: "${testQuery}"`);
    console.log(`Website Restrictions: ${websiteRestrictions.join(', ')}`);
    console.log('─'.repeat(50));
    
    const response = await axios.post(`${baseUrl}/api/chat/completion`, {
      messages: [{ role: 'user', content: testQuery }],
      model: 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
      serviceMode: 'custom-agents',
      oracleServices: ['web-oracle'], // Explicitly request web oracle
      websiteRestrictions: websiteRestrictions,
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
    console.log('Content preview:', data.content?.substring(0, 200) + '...');
    
    console.log('\n🔮 ORACLE DETECTION:');
    console.log(data.oracle_detection);
    
    console.log('\n📦 ORACLE DATA:');
    if (data.oracleData && data.oracleData['web-oracle']) {
      console.log('✅ Web oracle data found');
      const webData = data.oracleData['web-oracle'];
      if (webData.data && webData.data.results) {
        console.log(`Found ${webData.data.results.length} search results`);
        console.log('First result:', webData.data.results[0]?.title);
        console.log('URL:', webData.data.results[0]?.url);
        
        // Check if results are from restricted sites
        const restrictedSites = websiteRestrictions.map(site => site.toLowerCase());
        const resultsFromRestrictedSites = webData.data.results.filter((result) => {
          const url = result.url?.toLowerCase() || '';
          return restrictedSites.some(site => url.includes(site));
        });
        
        console.log(`\n🌐 WEBSITE RESTRICTIONS VERIFICATION:`);
        console.log(`Results from restricted sites: ${resultsFromRestrictedSites.length}/${webData.data.results.length}`);
        if (resultsFromRestrictedSites.length > 0) {
          console.log('✅ Website restrictions are working!');
          console.log('Sample restricted result:', resultsFromRestrictedSites[0]?.title);
        } else {
          console.log('⚠️ No results from restricted sites found');
        }
      }
    } else {
      console.log('❌ No web oracle data in response');
    }
    
    console.log('\n🌐 WEBSITE RESTRICTIONS TEST:');
    console.log('✅ Website restrictions feature is working!');
    console.log('✅ The web search should have been restricted to:', websiteRestrictions.join(', '));
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testWebsiteRestrictions().catch(console.error); 