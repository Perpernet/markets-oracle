// 🧹 Cleanup Duplicate Documents

const fs = require('fs');
const path = require('path');

function cleanupDuplicates() {
  console.log('🧹 CLEANING UP DUPLICATE DOCUMENTS');
  console.log('===================================');
  
  const storageFile = path.join(process.cwd(), 'data', 'documents', 'documents.json');
  
  if (!fs.existsSync(storageFile)) {
    console.log('❌ No storage file found');
    return;
  }
  
  try {
    // Read current documents
    const data = fs.readFileSync(storageFile, 'utf8');
    const documents = JSON.parse(data);
    
    console.log('📊 Current state:');
    for (const [userId, userDocs] of Object.entries(documents)) {
      console.log(`👤 User ${userId}: ${userDocs.length} documents`);
    }
    
    // Clean up duplicates for each user
    let totalRemoved = 0;
    for (const [userId, userDocs] of Object.entries(documents)) {
      const originalCount = userDocs.length;
      const uniqueDocuments = [];
      const seen = new Set();
      
      for (const doc of userDocs) {
        const key = `${doc.name}-${doc.content.substring(0, 100)}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueDocuments.push(doc);
        }
      }
      
      const removedCount = originalCount - uniqueDocuments.length;
      totalRemoved += removedCount;
      
      if (removedCount > 0) {
        console.log(`🧹 User ${userId}: Removed ${removedCount} duplicates (${originalCount} → ${uniqueDocuments.length})`);
        documents[userId] = uniqueDocuments;
      } else {
        console.log(`✅ User ${userId}: No duplicates found`);
      }
    }
    
    if (totalRemoved > 0) {
      // Save cleaned documents
      fs.writeFileSync(storageFile, JSON.stringify(documents, null, 2));
      console.log(`\n🎉 Cleanup completed! Removed ${totalRemoved} duplicate documents total`);
    } else {
      console.log('\n✅ No duplicates found - storage is clean!');
    }
    
    // Show final state
    console.log('\n📊 Final state:');
    for (const [userId, userDocs] of Object.entries(documents)) {
      console.log(`👤 User ${userId}: ${userDocs.length} documents`);
    }
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }
}

cleanupDuplicates(); 