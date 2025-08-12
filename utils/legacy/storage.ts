export function getChatHistoryEnabled() {
  try {
    const storedValue = localStorage.getItem('chatHistoryEnabled');
    console.log('Chat history storage enabled:', storedValue);
    
    // Default to true if not set
    if (storedValue === null) {
      localStorage.setItem('chatHistoryEnabled', 'true');
      return true;
    }
    
    return storedValue === 'true';
  } catch (error) {
    console.error('Error accessing localStorage:', error);
    return false;
  }
}

// Add a UI toggle for this setting
export function toggleChatHistoryEnabled() {
  const currentValue = getChatHistoryEnabled();
  localStorage.setItem('chatHistoryEnabled', (!currentValue).toString());
  return !currentValue;
} 