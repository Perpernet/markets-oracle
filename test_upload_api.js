// 🧪 Test Upload API
// Simple test to verify the upload API is working

const testUpload = async () => {
  try {
    console.log('🧪 Testing upload API...');
    
    const testData = {
      file: {
        name: 'test.txt',
        type: 'text/plain',
        size: 100,
        content: 'This is a test document for Platform AI Agents.'
      },
      metadata: JSON.stringify({
        title: 'test.txt',
        description: 'Uploaded test.txt'
      })
    };

    const response = await fetch('/api/knowledge-base/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-mode': 'custom-agents',
        'x-user-id': 'test-user'
      },
      body: JSON.stringify(testData)
    });

    console.log('📥 Response status:', response.status);
    console.log('📥 Response headers:', Object.fromEntries(response.headers.entries()));

    const result = await response.json();
    console.log('📥 Response body:', result);

    if (result.success) {
      console.log('✅ Upload test successful!');
      console.log('📄 Document ID:', result.documentId);
      console.log('📊 Status:', result.status);
      console.log('💬 Message:', result.message);
    } else {
      console.log('❌ Upload test failed!');
      console.log('💬 Error:', result.error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
};

// Run test if in browser
if (typeof window !== 'undefined') {
  window.testUpload = testUpload;
  console.log('🧪 Test function available as window.testUpload()');
}

module.exports = { testUpload }; 