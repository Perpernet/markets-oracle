# Oracle Testing Guide for AI Coders

## 🎯 **Purpose**
This guide helps AI coders test and debug their oracle integration logic on Oraicle.me.

## 🌤️ **Weather Oracle Testing**

### **Expected Input Format**
- **Location Format**: `"City, Country"` (e.g., `"Bar, Montenegro"`)
- **WeatherAPI Requirements**: Clean location names that WeatherAPI can understand

### **Testing Scenarios**

#### **✅ Success Case**
```json
{
  "query": "Bar, Montenegro",
  "testing_info": {
    "received_query": "Bar, Montenegro",
    "extracted_location": "Bar, Montenegro",
    "weather_api_response": "Success",
    "note": "Location extraction worked correctly for WeatherAPI"
  }
}
```

#### **❌ Failure Case (Current Issue)**
```json
{
  "query": "Sta ima da se vidi u Baru, imam 12sati svega vremena da provedem tamo, i kakvo ce biti vrijeme prekosjutra ujutru",
  "testing_info": {
    "received_query": "Sta ima da se vidi u Baru, imam 12sati svega vremena da provedem tamo, i kakvo ce biti vrijeme prekosjutra ujutru",
    "extracted_location": "Sta ima da se vidi u Baru, imam 12sati svega vremena da provedem tamo, i kakvo ce biti vrijeme prekosjutra ujutru",
    "issue": "Invalid location - WeatherAPI could not understand this location format",
    "expected_format": "City, Country (e.g., \"Bar, Montenegro\")",
    "note": "AI coders should implement their own location extraction logic"
  }
}
```

### **Debugging Steps**

1. **Check Server Logs**: Look for `[TESTING]` messages in console
2. **Review testing_info**: Each oracle response includes debugging information
3. **Implement Location Extraction**: Create your own logic to extract clean location names
4. **Test with Clean Input**: Try with simple location names first

### **Location Extraction Examples**

#### **What AI Coders Should Implement:**
```javascript
// Example location extraction logic
function extractLocation(query) {
  // Extract "Bar, Montenegro" from Serbian text
  const locationMatch = query.match(/\b([A-Z][a-z]+(?:\s*,\s*[A-Z][a-z]+)+)\b/);
  return locationMatch ? locationMatch[1] : null;
}

// Test cases
extractLocation("Sta ima da se vidi u Baru, imam 12sati...") // Should return "Bar, Montenegro"
extractLocation("Weather in London, UK") // Should return "London, UK"
extractLocation("What's the temperature in Tokyo, Japan") // Should return "Tokyo, Japan"
```

## 🌐 **Web Search Oracle Testing**

### **Expected Input Format**
- **Query Format**: Clean search terms
- **Brave Search API**: Handles various query formats

### **Testing Information**
- Check `testing_info` in response for debugging details
- Review server logs for `[TESTING]` messages

## 🔧 **System Prompt Testing**

### **Current Neutral Prompt**
```
You are an AI assistant. Respond to the user's query using the available tools and data.
```

### **Custom Prompts for Testing**
AI coders can implement their own system prompts to test:
- Location extraction logic
- Oracle integration
- Response formatting
- Error handling

## 📊 **Testing Checklist**

- [ ] **Location Extraction**: Implement logic to extract clean location names
- [ ] **Error Handling**: Handle cases where oracles fail
- [ ] **Response Formatting**: Format oracle data for user consumption
- [ ] **Fallback Logic**: Provide alternatives when oracle data is unavailable
- [ ] **Debugging**: Use `testing_info` and server logs for troubleshooting

## 🚀 **Next Steps for AI Coders**

1. **Implement Location Extraction**: Create your own NLP logic
2. **Test with Various Inputs**: Try different languages and formats
3. **Handle Errors Gracefully**: Provide helpful responses when oracles fail
4. **Monitor Logs**: Use `[TESTING]` messages for debugging
5. **Iterate and Improve**: Refine your logic based on testing results

## 📝 **Example Implementation**

```javascript
// Example AI coder implementation
async function handleWeatherQuery(userQuery) {
  // 1. Extract location using your own logic
  const location = extractLocationFromQuery(userQuery);
  
  // 2. Call weather oracle
  const weatherData = await callWeatherOracle(location);
  
  // 3. Check for testing_info in response
  if (weatherData.testing_info) {
    console.log('Debug info:', weatherData.testing_info);
  }
  
  // 4. Handle success/failure
  if (weatherData.error) {
    return `Weather data unavailable: ${weatherData.error}. Please try a different location.`;
  }
  
  // 5. Format response
  return formatWeatherResponse(weatherData.data);
}
```

---

**Remember**: Oraicle.me is a testing platform. The oracles provide raw data and testing information - it's up to AI coders to implement the intelligence! 🎯 