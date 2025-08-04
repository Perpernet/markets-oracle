const axios = require('axios');

async function testWebOracleDirect() {
  console.log('🧪 Testing Web Oracle Endpoint Directly\n');
  
  const baseUrl = 'http://localhost:3000';
  
  // Test the web oracle endpoint directly
  const testQuery = "site:techcrunch.com OR site:wired.com latest tech news";
  
  try {
    console.log(`Testing web oracle with query: "${testQuery}"`);
    console.log('─'.repeat(50));
    
    const response = await axios.post(`${baseUrl}/api/oracles/web-search`, {
      query: testQuery
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const data = response.data;
    
    console.log('✅ Web Oracle Response received');
    console.log('Status:', response.status);
    console.log('\n📊 RESPONSE STRUCTURE:');
    console.log('Keys in response:', Object.keys(data));
    
    if (data.data) {
      const webResults = data.data.web?.results || [];
      const newsResults = data.data.news?.results || [];
      const totalResults = webResults.length + newsResults.length;
      
      console.log(`\n📦 SEARCH RESULTS: ${totalResults} results found (${webResults.length} web + ${newsResults.length} news)`);
      
      // Show first few results from both web and news
      const allResults = [...webResults, ...newsResults];
      allResults.slice(0, 3).forEach((result, index) => {
        console.log(`\n${index + 1}. ${result.title}`);
        console.log(`   URL: ${result.url}`);
        console.log(`   Description: ${result.description?.substring(0, 100)}...`);
      });
      
      // Check if results are from restricted sites
      const restrictedSites = ['techcrunch.com', 'wired.com'];
      const resultsFromRestrictedSites = allResults.filter((result) => {
        const url = result.url?.toLowerCase() || '';
        return restrictedSites.some(site => url.includes(site.toLowerCase()));
      });
      
      console.log(`\n🌐 WEBSITE RESTRICTIONS VERIFICATION:`);
      console.log(`Results from restricted sites: ${resultsFromRestrictedSites.length}/${totalResults}`);
      
      if (resultsFromRestrictedSites.length > 0) {
        console.log('✅ Website restrictions are working!');
        console.log('Sample restricted result:', resultsFromRestrictedSites[0]?.title);
      } else {
        console.log('⚠️ No results from restricted sites found');
      }
      
    } else {
      console.log('❌ No search results in response');
      console.log('Full response:', JSON.stringify(data, null, 2));
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', error.response.data);
    }
  }
}

testWebOracleDirect().catch(console.error); 