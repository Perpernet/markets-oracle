# 🧪 Platform AI Agents - Document Upload Testing Guide

## 🎯 **Testing Strategy Overview**

This guide covers testing the document upload system for **Platform AI Agents** in both **local development** and **Vercel production** environments.

## 📋 **Current Implementation**

### **Storage Options:**
1. **Memory Storage** (Current) - For testing and development
2. **Vercel Storage** (Future) - For production hosting

### **API Endpoints:**
- `POST /api/knowledge-base/upload` - Upload documents
- `GET /api/knowledge-base/documents` - List documents
- `GET /api/knowledge-base/test` - Test API connectivity

## 🧪 **Testing Scenarios**

### **1. Local Development Testing**

#### **Setup:**
```bash
# Start development server
npm run dev
```

#### **Test Cases:**

**A. Basic File Upload**
```javascript
// Test with curl
curl -X POST http://localhost:3000/api/knowledge-base/upload \
  -H "Content-Type: application/json" \
  -H "x-service-mode: custom-agents" \
  -H "x-user-id: test-user" \
  -d '{
    "file": {
      "name": "test.txt",
      "type": "text/plain",
      "size": 100,
      "content": "This is a test document for Platform AI Agents."
    }
  }'
```

**B. List Documents**
```javascript
// Test with curl
curl -X GET http://localhost:3000/api/knowledge-base/documents \
  -H "x-service-mode: custom-agents" \
  -H "x-user-id: test-user"
```

**C. Test API Connectivity**
```javascript
// Test with curl
curl -X GET http://localhost:3000/api/knowledge-base/test \
  -H "x-service-mode: custom-agents" \
  -H "x-user-id: test-user"
```

### **2. Vercel Production Testing**

#### **Setup:**
- Deploy to Vercel
- Use production URL: `https://your-app.vercel.app`

#### **Test Cases:**

**A. Production File Upload**
```javascript
// Test with curl
curl -X POST https://your-app.vercel.app/api/knowledge-base/upload \
  -H "Content-Type: application/json" \
  -H "x-service-mode: custom-agents" \
  -H "x-user-id: test-user" \
  -d '{
    "file": {
      "name": "production-test.txt",
      "type": "text/plain",
      "size": 100,
      "content": "This is a production test document."
    }
  }'
```

## 📁 **Supported File Types**

### **Currently Supported:**
- ✅ **Text files** (.txt, .md)
- ✅ **PDF files** (.pdf)
- ✅ **JSON vector files** (.json)
- ✅ **CSV vector files** (.csv)
- ✅ **Word documents** (.docx)

### **File Size Limits:**
- **Memory Storage**: 50MB per file
- **Vercel Storage**: 10MB per file (Vercel limit)

## 🔧 **Expected API Responses**

### **Successful Upload:**
```json
{
  "success": true,
  "documentId": "doc_1234567890_abc123",
  "status": "completed",
  "message": "Document uploaded and processed successfully",
  "processingTime": 150,
  "chunks": 5,
  "system": "simple-document-processor",
  "storage": "memory"
}
```

### **Error Response:**
```json
{
  "success": false,
  "status": "error",
  "message": "Error description",
  "error": "ERROR_CODE"
}
```

## 🚀 **Integration for AI Coders**

### **Simple Integration Example:**
```javascript
// Example: How AI coders can integrate with your platform

async function uploadDocument(file, apiKey) {
  const response = await fetch('https://your-app.vercel.app/api/knowledge-base/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-service-mode': 'custom-agents',
      'x-user-id': apiKey
    },
    body: JSON.stringify({
      file: {
        name: file.name,
        type: file.type,
        size: file.size,
        content: await file.text()
      }
    })
  });
  
  return response.json();
}

// Usage
const result = await uploadDocument(myFile, 'user-api-key');
if (result.success) {
  console.log('Document uploaded:', result.documentId);
}
```

## 🔄 **Storage Migration Strategy**

### **Phase 1: Memory Storage (Current)**
- ✅ **Pros**: Fast, simple, no external dependencies
- ❌ **Cons**: Data lost on server restart, not persistent

### **Phase 2: Vercel Storage (Future)**
- ✅ **Pros**: Persistent, scalable, production-ready
- ❌ **Cons**: Requires Vercel account, storage limits

### **Migration Path:**
1. **Testing Phase**: Use memory storage
2. **Production Phase**: Migrate to Vercel storage
3. **Enterprise Phase**: Add database storage options

## 🎯 **Testing Checklist**

### **Functionality Tests:**
- [ ] Upload text file (.txt)
- [ ] Upload PDF file (.pdf)
- [ ] Upload JSON vector file (.json)
- [ ] Upload CSV vector file (.csv)
- [ ] List uploaded documents
- [ ] Handle large files (>1MB)
- [ ] Handle invalid file types
- [ ] Handle missing file content

### **Performance Tests:**
- [ ] Upload speed (<5 seconds for 1MB file)
- [ ] Concurrent uploads (5+ files simultaneously)
- [ ] Memory usage (check for leaks)
- [ ] API response time (<2 seconds)

### **Error Handling Tests:**
- [ ] Invalid service mode
- [ ] Missing user ID
- [ ] Invalid file format
- [ ] File too large
- [ ] Network timeout
- [ ] Server error

## 🔍 **Debugging Tips**

### **Check API Logs:**
```bash
# Local development
npm run dev
# Check console for API logs

# Vercel production
# Check Vercel function logs in dashboard
```

### **Common Issues:**
1. **"File uploaded, processing..." forever**
   - Check API logs for errors
   - Verify service mode is 'custom-agents'
   - Check file content is valid

2. **"Unexpected end of JSON input"**
   - API not returning valid JSON
   - Check API response format
   - Verify Content-Type headers

3. **"SERVICE_MODE_REQUIRED"**
   - Missing or incorrect x-service-mode header
   - Should be 'custom-agents'

## 🎉 **Success Criteria**

### **Minimum Viable Product:**
- ✅ Upload any supported file type
- ✅ Get immediate success/error response
- ✅ List uploaded documents
- ✅ No infinite processing loops
- ✅ Works on both local and Vercel

### **Production Ready:**
- ✅ Persistent storage (Vercel)
- ✅ Error handling and logging
- ✅ Rate limiting
- ✅ Authentication
- ✅ API documentation

## 📞 **Support & Next Steps**

### **For Testing Issues:**
1. Check this guide first
2. Review API logs
3. Test with curl commands
4. Verify file formats

### **For Production Deployment:**
1. Migrate to Vercel storage
2. Add authentication
3. Implement rate limiting
4. Create API documentation

---

**🎯 Goal**: Enable AI coders to easily integrate document upload into their applications with minimal effort, making your platform the go-to solution for AI agent/assistant hosting. 