// 📚 Check Documents in Knowledge Base
// Identify extra documents and their source

const fs = require('fs');
const path = require('path');

function checkDocuments() {
  console.log('📚 CHECKING KNOWLEDGE BASE DOCUMENTS');
  console.log('====================================');
  
  const docPath = path.join(__dirname, 'data', 'documents', 'documents.json');
  
  if (!fs.existsSync(docPath)) {
    console.log('❌ No documents.json file found');
    return;
  }
  
  try {
    const data = JSON.parse(fs.readFileSync(docPath, 'utf8'));
    
    Object.keys(data).forEach(userId => {
      console.log(`\n👤 User: ${userId}`);
      console.log(`📄 Total documents: ${data[userId].length}`);
      
      // Group documents by name to identify duplicates
      const documentGroups = {};
      
      data[userId].forEach((doc, index) => {
        if (!documentGroups[doc.name]) {
          documentGroups[doc.name] = [];
        }
        documentGroups[doc.name].push({
          ...doc,
          originalIndex: index
        });
      });
      
      // Display documents with duplicate detection
      Object.keys(documentGroups).forEach(docName => {
        const docs = documentGroups[docName];
        console.log(`\n📄 Document: ${docName}`);
        console.log(`   📊 Instances: ${docs.length}`);
        
        docs.forEach((doc, groupIndex) => {
          console.log(`   ${groupIndex + 1}. ID: ${doc.id}`);
          console.log(`      Size: ${doc.size} bytes`);
          console.log(`      Type: ${doc.type}`);
          console.log(`      Uploaded: ${doc.uploadedAt}`);
          console.log(`      Content preview: ${doc.content ? doc.content.substring(0, 50) + '...' : 'No content'}`);
        });
        
        if (docs.length > 1) {
          console.log(`   ⚠️  DUPLICATE DETECTED: ${docs.length} instances of this document`);
        }
      });
      
      // Summary
      const duplicates = Object.values(documentGroups).filter(group => group.length > 1);
      if (duplicates.length > 0) {
        console.log(`\n🚨 DUPLICATE SUMMARY:`);
        console.log(`   Total duplicate groups: ${duplicates.length}`);
        duplicates.forEach(group => {
          console.log(`   - "${group[0].name}": ${group.length} instances`);
        });
      }
    });
    
  } catch (error) {
    console.error('❌ Error reading documents:', error.message);
  }
}

checkDocuments(); 