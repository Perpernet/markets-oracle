// Remove the problematic import and provide a simpler implementation
// import { getUntranslatedStrings } from '../utils/translationManager';

const DevTranslationHelper = () => {
  // Simple function to get untranslated strings (placeholder implementation)
  const getUntranslatedStrings = () => ({});
  
  const untranslated = getUntranslatedStrings();
  const hasUntranslated = Object.keys(untranslated).length > 0;
  
  if (!hasUntranslated || process.env.NODE_ENV !== 'development') {
    return null;
  }
  
  return (
    <div className="fixed bottom-0 right-0 p-4 bg-yellow-100 border border-yellow-400 z-50">
      <h3 className="font-bold">Missing Translations: {Object.keys(untranslated).length}</h3>
      <button className="text-xs text-blue-600" onClick={() => console.table(untranslated)}>
        View in console
      </button>
      <button className="ml-2 text-xs text-blue-600" onClick={() => {
        navigator.clipboard.writeText(JSON.stringify(untranslated, null, 2));
        alert('Copied to clipboard!');
      }}>
        Copy as JSON
      </button>
    </div>
  );
};

export default DevTranslationHelper; 