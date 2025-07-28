#!/usr/bin/env node

/**
 * File Upload Test Script
 * Tests the file upload functionality with different file types
 */

const fs = require('fs');
const path = require('path');

// Test file data (simulated)
const testFiles = [
  {
    name: 'test-image.jpg',
    type: 'image/jpeg',
    size: 1024 * 50, // 50KB
    data: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8A'
  },
  {
    name: 'test-document.txt',
    type: 'text/plain',
    size: 1024 * 2, // 2KB
    content: 'This is a test document content for file upload testing.'
  }
];

async function testFileUpload() {
  console.log('🧪 Testing File Upload Functionality...\n');

  try {
    // Test 1: Basic file upload
    console.log('📎 Test 1: Basic file upload');
    const payload = {
      model: 'deepseek-ai/DeepSeek-R1-0528',
      messages: [
        {
          role: 'user',
          content: 'Please analyze this image and document.'
        }
      ],
      oracleServices: [],
      serviceMode: 'models-only',
      files: testFiles
    };

    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      console.log('✅ File upload test passed');
      const data = await response.text();
      console.log('📊 Response length:', data.length);
    } else {
      console.log('❌ File upload test failed');
      const error = await response.text();
      console.log('Error:', error);
    }

    // Test 2: Vision model with image
    console.log('\n📷 Test 2: Vision model with image');
    const visionPayload = {
      model: 'meta-llama/Llama-3.2-90B-Vision-Instruct',
      messages: [
        {
          role: 'user',
          content: 'What do you see in this image?'
        }
      ],
      oracleServices: [],
      serviceMode: 'models-only',
      files: [testFiles[0]] // Only image
    };

    const visionResponse = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(visionPayload)
    });

    if (visionResponse.ok) {
      console.log('✅ Vision model test passed');
    } else {
      console.log('❌ Vision model test failed');
      const error = await visionResponse.text();
      console.log('Error:', error);
    }

    // Test 3: Document analysis
    console.log('\n📄 Test 3: Document analysis');
    const documentPayload = {
      model: 'deepseek-ai/DeepSeek-R1-0528',
      messages: [
        {
          role: 'user',
          content: 'Summarize this document.'
        }
      ],
      oracleServices: [],
      serviceMode: 'models-only',
      files: [testFiles[1]] // Only document
    };

    const documentResponse = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(documentPayload)
    });

    if (documentResponse.ok) {
      console.log('✅ Document analysis test passed');
    } else {
      console.log('❌ Document analysis test failed');
      const error = await documentResponse.text();
      console.log('Error:', error);
    }

    console.log('\n🎉 File upload testing completed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testFileUpload(); 