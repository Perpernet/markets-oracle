// Create a new file: utils/dbDebugging.ts

// Debug utility for IndexedDB
export const debugIndexedDB = async () => {
  try {
    // Check if IndexedDB is available
    if (!window.indexedDB) {
      console.error("IndexedDB is not available in this browser");
      return;
    }
    
    // List all databases
    if ('databases' in window.indexedDB) {
      const databases = await window.indexedDB.databases();
      console.log("Available IndexedDB databases:", databases);
    }
    
    // Open our database to check its contents
    const request = window.indexedDB.open('OraicleChat', 1);
    
    request.onerror = function(event) {
      console.error("Failed to open database for debugging:", event);
    };
    
    request.onsuccess = function(event) {
      const db = request.result;
      
      try {
        // List all object stores
        console.log("Object stores:", Array.from(db.objectStoreNames));
        
        // Check if conversations store exists
        if (!db.objectStoreNames.contains('conversations')) {
          console.error("conversations store does not exist in the database");
          db.close();
          return;
        }
        
        // Read all conversations
        const transaction = db.transaction(['conversations'], 'readonly');
        const store = transaction.objectStore('conversations');
        const getAllRequest = store.getAll();
        
        getAllRequest.onsuccess = function() {
          console.log("All conversations in IndexedDB:", getAllRequest.result);
          if (getAllRequest.result.length === 0) {
            console.log("No conversations found in the database");
          }
          db.close();
        };
        
        getAllRequest.onerror = function(event) {
          console.error("Failed to get conversations from store:", event);
          db.close();
        };
      } catch (error) {
        console.error("Error reading database:", error);
        db.close();
      }
    };
  } catch (error) {
    console.error("Database debugging error:", error);
  }
}; 