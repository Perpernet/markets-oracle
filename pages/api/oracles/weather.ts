import { NextApiRequest, NextApiResponse } from 'next';
// Ultra-short burst cache for weather (dedupe identical requests across a few seconds)
const WEATHER_CACHE = new Map<string, { timestamp: number; payload: any }>();
const WEATHER_CACHE_TTL_MS = 5000; // 5s burst dedupe

// WeatherAPI.com response interfaces
interface WeatherLocation {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  tz_id: string;
  localtime_epoch: number;
  localtime: string;
}

interface WeatherCondition {
  text: string;
  icon: string;
  code: number;
}

interface CurrentWeather {
  last_updated_epoch: number;
  last_updated: string;
  temp_c: number;
  temp_f: number;
  is_day: number;
  condition: WeatherCondition;
  wind_mph: number;
  wind_kph: number;
  wind_degree: number;
  wind_dir: string;
  pressure_mb: number;
  pressure_in: number;
  precip_mm: number;
  precip_in: number;
  humidity: number;
  cloud: number;
  feelslike_c: number;
  feelslike_f: number;
  vis_km: number;
  vis_miles: number;
  uv: number;
  gust_mph: number;
  gust_kph: number;
}

interface WeatherForecastDay {
  date: string;
  date_epoch: number;
  day: {
    maxtemp_c: number;
    maxtemp_f: number;
    mintemp_c: number;
    mintemp_f: number;
    avgtemp_c: number;
    avgtemp_f: number;
    maxwind_mph: number;
    maxwind_kph: number;
    totalprecip_mm: number;
    totalprecip_in: number;
    totalsnow_cm: number;
    avgvis_km: number;
    avgvis_miles: number;
    avghumidity: number;
    daily_will_it_rain: number;
    daily_chance_of_rain: number;
    daily_will_it_snow: number;
    daily_chance_of_snow: number;
    condition: WeatherCondition;
    uv: number;
  };
  astro: {
    sunrise: string;
    sunset: string;
    moonrise: string;
    moonset: string;
    moon_phase: string;
    moon_illumination: string;
  };
}

interface WeatherAPIResponse {
  location: WeatherLocation;
  current: CurrentWeather;
  forecast?: {
    forecastday: WeatherForecastDay[];
  };
  alerts?: {
    alert: any[];
  };
}

interface FormattedWeatherResult {
  location: string;
  current: {
    temperature: string;
    condition: string;
    humidity: string;
    windSpeed: string;
    feelsLike: string;
    visibility: string;
  };
  forecast?: Array<{
    date: string;
    high: string;
    low: string;
    condition: string;
    chanceOfRain: string;
  }>;
  astronomy?: {
    sunrise: string;
    sunset: string;
    moonPhase: string;
  };
  alerts?: string[];
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Validate request body
    if (!req.body || !req.body.query) {
      return res.status(400).json({ 
        success: false, 
        error: 'Query is required',
        timestamp: new Date().toISOString()
      });
    }

    const { query, options = {}, locationRestrictions = [] } = req.body;
    console.log('🌤️ Weather Oracle Request:', { query, options, locationRestrictions });

    // Get API key from environment
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      console.error('❌ Weather API key not configured');
      return res.status(500).json({ 
        success: false, 
        error: 'Weather service not configured',
        timestamp: new Date().toISOString()
      });
    }

    // Determine what type of weather data to fetch based on query
    const weatherType = determineWeatherType(query, options);
    console.log('🌤️ Weather request type:', weatherType);

    // ✅ USER-CONTROLLED LOCATION SELECTION: Prioritize user restrictions over query extraction
    let extractedLocation = '';
    let finalLocation = '';
    
    // If user has provided location restrictions, use those exclusively
    if (locationRestrictions && locationRestrictions.length > 0) {
      console.log('🌤️ USER-CONTROLLED: Using location restrictions:', locationRestrictions);
      finalLocation = locationRestrictions[0]; // Use first restriction as primary
      console.log('🌤️ USER-CONTROLLED: Selected location:', finalLocation);
    } else {
      // Only extract from query if no user restrictions provided
      console.log('🌤️ NO USER RESTRICTIONS: Extracting location from query');
      extractedLocation = extractLocationFromQuery(query);
      
      if (!extractedLocation || extractedLocation.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Could not extract location from query',
          suggestion: 'Please specify a location like "London", "New York", or "Tokyo"',
          testing_info: {
            received_query: query,
            extracted_location: extractedLocation,
            issue: 'Empty or invalid location extracted',
            expected_format: 'City, Country (e.g., "Bar, Montenegro")',
            user_restrictions_provided: false
          },
          timestamp: new Date().toISOString()
        });
      }

      // Validate location quality - prevent single short words that might be ambiguous
      // But allow short locations if they appear in travel context
      const isTravelContext = /coming|going|traveling|visiting|staying|trip|vacation|holiday/i.test(query);
      const isShortLocation = extractedLocation.length < 3 || (extractedLocation.split(' ').length === 1 && extractedLocation.length < 4);
      
      if (isShortLocation && !isTravelContext) {
        return res.status(400).json({
          success: false,
          error: 'Location too ambiguous',
          suggestion: 'Please provide a more specific location like "Bar, Montenegro" or "New York City"',
          testing_info: {
            received_query: query,
            extracted_location: extractedLocation,
            issue: 'Location too short or ambiguous',
            expected_format: 'City, Country or City, State',
            travel_context_detected: isTravelContext,
            user_restrictions_provided: false
          },
          timestamp: new Date().toISOString()
        });
      }
      
      finalLocation = extractedLocation;
    }

    // ✅ USER-CONTROLLED LOCATION ENFORCEMENT: Use user restrictions when provided
    let triedLocations: string[] = [];
    
    if (locationRestrictions && locationRestrictions.length > 0) {
      console.log('🌤️ USER-CONTROLLED: Location restrictions active:', locationRestrictions);
      
      // Try each restricted location sequentially until one works
      for (const restriction of locationRestrictions) {
        triedLocations.push(restriction);
        console.log(`🌤️ USER-CONTROLLED: Trying restricted location: ${restriction}`);
        
        try {
          // Test if this location works with WeatherAPI
          const testParams = new URLSearchParams({
            key: apiKey,
            q: restriction,
            aqi: 'yes'
          });
          
          const testUrl = `http://api.weatherapi.com/v1/current.json?${testParams.toString()}`;
          const testResponse = await fetch(testUrl, {
            method: 'GET',
            headers: { 'User-Agent': 'Oraicle-Weather-Oracle/1.0' },
            signal: AbortSignal.timeout(5000) // 5 second timeout for testing
          });
          
          if (testResponse.ok) {
            finalLocation = restriction;
            console.log(`🌤️ ✅ USER-CONTROLLED: Location restriction SUCCESS: ${restriction}`);
            break;
          } else {
            console.log(`🌤️ ❌ USER-CONTROLLED: Location restriction FAILED: ${restriction} (${testResponse.status})`);
          }
        } catch (error) {
          console.log(`🌤️ ❌ USER-CONTROLLED: Location restriction ERROR: ${restriction} - ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      // If no restricted locations worked, throw error
      if (!triedLocations.includes(finalLocation)) {
        throw new Error(`USER-CONTROLLED ENFORCEMENT: No weather data available for any restricted locations: ${locationRestrictions.join(', ')}. Tried: ${triedLocations.join(', ')}`);
      }
    } else {
      console.log('🌤️ NO USER RESTRICTIONS: Using extracted location:', finalLocation);
    }

    let weatherData: WeatherAPIResponse;
    let endpoint = '';
    let params = new URLSearchParams({
      key: apiKey,
      q: finalLocation,
      aqi: 'yes' // Include air quality data
    });

    // Choose appropriate endpoint based on request type
    switch (weatherType) {
      case 'current':
        endpoint = 'current.json';
        break;
      case 'forecast':
        endpoint = 'forecast.json';
        // Duration detection: try to infer days from query text, fall back to options.days, then to 3
        const requestedDays = (() => {
          const daysMatch = query.match(/(\d+)\s*(day|days|dan|dana|jour|giorni|tage|дн)/i);
          if (daysMatch) return Number(daysMatch[1]);
          const weekMatch = /(week|nedelja|nedjelja|semana|settimana|woche)/i.test(query);
          if (weekMatch) return 7;
          return Number(options.days) || 3;
        })();
        params.append('days', String(Math.min(Math.max(1, requestedDays), 10))); // 1..10
        params.append('alerts', 'yes');
        break;
      case 'astronomy':
        endpoint = 'astronomy.json';
        if (options.date) {
          params.append('dt', options.date);
        }
        break;
      default:
        // Default to current + 3-day forecast
        endpoint = 'forecast.json';
        params.append('days', '3');
        params.append('alerts', 'yes');
    }

    const weatherUrl = `http://api.weatherapi.com/v1/${endpoint}?${params.toString()}`;
    console.log('🌤️ Calling WeatherAPI:', weatherUrl.replace(apiKey, 'HIDDEN'));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    // Burst cache check
    const cacheKey = JSON.stringify({ endpoint, finalLocation, params: params.toString() });
    const now = Date.now();
    const cached = WEATHER_CACHE.get(cacheKey);
    if (cached && now - cached.timestamp < WEATHER_CACHE_TTL_MS) {
      console.log('⚡ weather burst cache hit');
      return res.status(200).json(cached.payload);
    }

    const response = await fetch(weatherUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Oraicle-Weather-Oracle/1.0'
      },
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    console.log('🌤️ WeatherAPI response status:', response.status);

    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ WeatherAPI error:', response.status, errorData);
      
      // Provide helpful error messages with testing context
      if (response.status === 401) {
        throw new Error('Weather API authentication failed');
      } else if (response.status === 400) {
        console.log('🌤️ WeatherAPI rejected location format');
        if (locationRestrictions && locationRestrictions.length > 0) {
          throw new Error(`STRICT ENFORCEMENT: Location "${finalLocation}" not recognized by WeatherAPI. Restricted locations: ${locationRestrictions.join(', ')}`);
        } else {
          throw new Error(`Invalid location "${finalLocation}" - WeatherAPI could not understand this location format`);
        }
      } else if (response.status === 403) {
        throw new Error('Weather API quota exceeded or access denied');
      } else {
        throw new Error(`Weather API error: ${response.status}`);
      }
    }

    // Parse JSON with error handling
    let rawData;
    try {
      rawData = await response.json();
    } catch (parseError) {
      console.error('❌ Failed to parse weather API response:', parseError);
      throw new Error('Invalid weather API response format');
    }

    // Validate response structure
    if (!rawData || !rawData.location) {
      console.error('❌ Invalid weather data structure:', rawData);
      throw new Error('Invalid weather data received');
    }

    weatherData = rawData as WeatherAPIResponse;
    console.log('🌤️ Weather data received for:', weatherData.location?.name || 'Unknown');

    // ✅ USER-CONTROLLED LOCATION VALIDATION: Ensure we got the user's requested location
    const receivedLocation = weatherData.location?.name?.toLowerCase() || '';
    const expectedLocation = finalLocation.toLowerCase();
    
    // Check if the received location is significantly different from what we requested
    if (receivedLocation && expectedLocation && 
        !receivedLocation.includes(expectedLocation) && 
        !expectedLocation.includes(receivedLocation) &&
        receivedLocation.length > 3) {
      
      console.warn('🌤️ ⚠️ Location mismatch detected:', {
        requested: finalLocation,
        received: weatherData.location?.name,
        country: weatherData.location?.country
      });
      
      // If we have location restrictions, this is a critical error
      if (locationRestrictions && locationRestrictions.length > 0) {
        throw new Error(`USER-CONTROLLED ENFORCEMENT: Weather API returned data for "${weatherData.location?.name}" instead of requested location "${finalLocation}". This violates user location restrictions.`);
      }
      
      // For non-restricted queries, log warning but continue
      console.warn('🌤️ ⚠️ Location mismatch - continuing with received data');
    }

    // Format the weather data for AI consumption with error handling
    let formattedResult: FormattedWeatherResult;
    try {
      formattedResult = formatWeatherData(weatherData, weatherType, query);
    } catch (formatError) {
      console.error('❌ Error formatting weather data:', formatError);
      throw new Error('Failed to format weather data');
    }

    // Return successful response with testing information
    const payload = {
      data: weatherData,
                                      testing_info: {
         received_query: query,
         extracted_location: extractedLocation,
         final_location: finalLocation,
         location_restrictions: locationRestrictions,
         user_controlled: locationRestrictions && locationRestrictions.length > 0 ? 'ACTIVE' : 'INACTIVE',
         tried_locations: triedLocations,
         weather_api_response: 'Success',
         note: locationRestrictions && locationRestrictions.length > 0 
           ? 'USER-CONTROLLED: Weather data only from user-selected locations' 
           : 'No user restrictions - using extracted location from query',
         debugging_tip: 'Check the server logs for detailed [TESTING] information'
       },
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0.005,
        timestamp: new Date().toISOString()
      }
    };
    WEATHER_CACHE.set(cacheKey, { timestamp: now, payload });
    return res.status(200).json(payload);

  } catch (error) {
    console.error('❌ Weather Oracle error:', error);
    
    // Return error with testing information
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Weather service error',
             testing_info: {
         received_query: req.body?.query || 'Unknown',
         extracted_location: req.body?.query || 'Unknown',
         location_restrictions: req.body?.locationRestrictions || [],
         user_controlled: req.body?.locationRestrictions && req.body.locationRestrictions.length > 0 ? 'ACTIVE' : 'INACTIVE',
         issue: error instanceof Error ? error.message : 'Unknown error',
         expected_format: 'City, Country (e.g., "Bar, Montenegro")',
         note: req.body?.locationRestrictions && req.body.locationRestrictions.length > 0 
           ? 'USER-CONTROLLED: Weather data only from user-selected locations' 
           : 'AI coders should implement their own location extraction logic',
         debugging_tip: 'Check the server logs for detailed [TESTING] information'
       },
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0,
        timestamp: new Date().toISOString()
      }
    });
  }
}

export function determineWeatherType(query: string, options: any): string {
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('forecast') || lowerQuery.includes('week') || lowerQuery.includes('tomorrow') || lowerQuery.includes('days') || options.forecast) {
    return 'forecast';
  }
  if (lowerQuery.includes('sunrise') || lowerQuery.includes('sunset') || lowerQuery.includes('moon') || options.astronomy) {
    return 'astronomy';
  }
  if (lowerQuery.includes('current') || lowerQuery.includes('now') || lowerQuery.includes('today')) {
    return 'current';
  }
  
  // Default to forecast for comprehensive info
  return 'forecast';
}

export function extractLocationFromQuery(query: string): string {
  // Remove common weather-related words that might interfere with location detection
  const weatherWords = [
    'weather', 'forecast', 'temperature', 'climate', 'sunny', 'rainy', 'cloudy', 'hot', 'cold',
    'degrees', 'celsius', 'fahrenheit', 'humidity', 'wind', 'precipitation', 'storm', 'snow'
  ];
  
  // Remove common temporal words
  const temporalWords = [
    'today', 'tomorrow', 'yesterday', 'next', 'this', 'week', 'month', 'year', 'days', 'hours',
    'morning', 'afternoon', 'evening', 'night', 'tonight', 'weekend'
  ];
  
  // Remove common action words
  const actionWords = [
    'coming', 'going', 'traveling', 'visiting', 'staying', 'planning', 'sending', 'getting',
    'check', 'show', 'tell', 'give', 'provide', 'send', 'me', 'us', 'we', 'i', 'you'
  ];

  // Clean the query by removing these words
  let cleanedQuery = query.toLowerCase();
  [...weatherWords, ...temporalWords, ...actionWords].forEach(word => {
    cleanedQuery = cleanedQuery.replace(new RegExp(`\\b${word}\\b`, 'g'), ' ');
  });
  
      // Look for location patterns in the original query
    const locationPatterns = [
      // "in [Location]"
      /in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "to [Location]"
      /to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "at [Location]"
      /at\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "for [Location]"
      /for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "weather in [Location]"
      /weather\s+in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "forecast for [Location]"
      /forecast\s+for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "Coming to [Location]"
      /coming\s+to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "Going to [Location]"
      /going\s+to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "Traveling to [Location]"
      /traveling\s+to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "Visiting [Location]"
      /visiting\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i
    ];

  for (const pattern of locationPatterns) {
    const match = query.match(pattern);
    if (match && match[1]) {
      const location = match[1].trim();
      // Take up to 3 words to capture "Bar, Montenegro" or "New York City"
      const cleanLocation = location.split(/\s+/).slice(0, 3).join(' ');
      if (cleanLocation.length >= 2) {
        return cleanLocation;
      }
    }
  }

  // Extract all capitalized words that might be locations
  const words = query.split(/\s+/);
  const capitalizedWords = words.filter(word => 
    word.length >= 2 && 
    /^[A-Z]/.test(word) && 
    !word.includes('?') &&
    !word.includes('!') &&
    !word.includes('.') &&
    !word.includes(',')
  );

  // If we have multiple capitalized words, try to combine them
  if (capitalizedWords.length >= 2) {
    // Look for patterns like "Bar, Montenegro" or "New York"
    const combinedLocation = capitalizedWords.slice(0, 2).join(' ');
    return combinedLocation;
  }

  // If we have just one capitalized word, return it
  if (capitalizedWords.length === 1) {
    return capitalizedWords[0];
  }

  // Last resort: return the query trimmed
  return query.trim();
}

export function formatWeatherData(data: WeatherAPIResponse, type: string, originalQuery: string): FormattedWeatherResult {
  // Validate required data
  if (!data || !data.location || !data.current) {
    throw new Error('Incomplete weather data received');
  }

  const result: FormattedWeatherResult = {
    location: `${data.location.name || 'Unknown'}, ${data.location.region || ''}, ${data.location.country || ''}`.replace(/, ,/g, ',').replace(/,$/, ''),
    current: {
      temperature: `${data.current.temp_c || 'N/A'}°C (${data.current.temp_f || 'N/A'}°F)`,
      condition: data.current.condition?.text || 'Unknown condition',
      humidity: `${data.current.humidity || 'N/A'}%`,
      windSpeed: `${data.current.wind_kph || 0} km/h (${data.current.wind_mph || 0} mph) ${data.current.wind_dir || ''}`,
      feelsLike: `${data.current.feelslike_c || 'N/A'}°C (${data.current.feelslike_f || 'N/A'}°F)`,
      visibility: `${data.current.vis_km || 'N/A'} km (${data.current.vis_miles || 'N/A'} miles)`
    }
  };

  // Add forecast data if available
  if (data.forecast && data.forecast.forecastday && Array.isArray(data.forecast.forecastday) && data.forecast.forecastday.length > 0) {
    result.forecast = data.forecast.forecastday.map(day => ({
      date: day.date || 'Unknown date',
      high: `${day.day?.maxtemp_c || 'N/A'}°C (${day.day?.maxtemp_f || 'N/A'}°F)`,
      low: `${day.day?.mintemp_c || 'N/A'}°C (${day.day?.mintemp_f || 'N/A'}°F)`,
      condition: day.day?.condition?.text || 'Unknown condition',
      chanceOfRain: `${day.day?.daily_chance_of_rain || 0}%`
    }));

    // Add astronomy data from first day
    const firstDay = data.forecast.forecastday[0];
    if (firstDay && firstDay.astro) {
      result.astronomy = {
        sunrise: firstDay.astro.sunrise || 'N/A',
        sunset: firstDay.astro.sunset || 'N/A',
        moonPhase: firstDay.astro.moon_phase || 'N/A'
      };
    }
  }

  // Add alerts if available
  if (data.alerts && data.alerts.alert && Array.isArray(data.alerts.alert) && data.alerts.alert.length > 0) {
    result.alerts = data.alerts.alert.map((alert: any) => 
      `${alert.headline || 'Weather Alert'}: ${alert.desc || 'No description available'}`
    );
  }

  return result;
}

function generateWeatherFallback(query: string): FormattedWeatherResult {
  const location = extractLocationFromQuery(query) || 'Unknown Location';
  
  return {
    location,
    current: {
      temperature: 'N/A',
      condition: 'Weather data unavailable',
      humidity: 'N/A',
      windSpeed: 'N/A',
      feelsLike: 'N/A',
      visibility: 'N/A'
    },
    forecast: [
      {
        date: new Date().toISOString().split('T')[0],
        high: 'N/A',
        low: 'N/A',
        condition: 'Unable to fetch weather data',
        chanceOfRain: 'N/A'
      }
    ]
  };
} 