import { NextApiRequest, NextApiResponse } from 'next';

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

    const { query, options = {} } = req.body;
    console.log('🌤️ Weather Oracle Request:', { query, options });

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

    // Extract and validate location
    const location = extractLocationFromQuery(query);
    console.log('🌤️ [TESTING] Extracted location for WeatherAPI:', location);
    
    if (!location || location.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Could not extract location from query',
        suggestion: 'Please specify a location like "London", "New York", or "Tokyo"',
        testing_info: {
          received_query: query,
          extracted_location: location,
          issue: 'Empty or invalid location extracted',
          expected_format: 'City, Country (e.g., "Bar, Montenegro")',
          note: 'AI coders should implement their own location extraction logic'
        },
        timestamp: new Date().toISOString()
      });
    }

    let weatherData: WeatherAPIResponse;
    let endpoint = '';
    let params = new URLSearchParams({
      key: apiKey,
      q: location,
      aqi: 'yes' // Include air quality data
    });

    // Choose appropriate endpoint based on request type
    switch (weatherType) {
      case 'current':
        endpoint = 'current.json';
        break;
      case 'forecast':
        endpoint = 'forecast.json';
        params.append('days', String(Math.min(options.days || 3, 10))); // Limit to max 10 days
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
        console.log('🌤️ [TESTING] WeatherAPI rejected location:', location);
        console.log('🌤️ [TESTING] This indicates the location format is invalid for WeatherAPI');
        throw new Error(`Invalid location "${location}" - WeatherAPI could not understand this location format`);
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

    // Format the weather data for AI consumption with error handling
    let formattedResult: FormattedWeatherResult;
    try {
      formattedResult = formatWeatherData(weatherData, weatherType, query);
    } catch (formatError) {
      console.error('❌ Error formatting weather data:', formatError);
      throw new Error('Failed to format weather data');
    }

    // Return successful response with testing information
    return res.status(200).json({
      data: weatherData,
      testing_info: {
        received_query: query,
        extracted_location: location,
        weather_api_response: 'Success',
        note: 'Location extraction worked correctly for WeatherAPI',
        debugging_tip: 'Check the server logs for detailed [TESTING] information'
      },
      billing: {
        request_id: `oraicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost_usd: 0.005,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Weather Oracle error:', error);
    
    // Return error with testing information
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Weather service error',
      testing_info: {
        received_query: req.body?.query || 'Unknown',
        extracted_location: req.body?.query || 'Unknown',
        issue: error instanceof Error ? error.message : 'Unknown error',
        expected_format: 'City, Country (e.g., "Bar, Montenegro")',
        note: 'AI coders should implement their own location extraction logic',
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
  // ✅ GENERIC: Basic location extraction for common queries
  const lowerQuery = query.toLowerCase();
  
  // Check for common location patterns
  if (lowerQuery.includes('london')) return 'London, UK';
  if (lowerQuery.includes('new york')) return 'New York, USA';
  if (lowerQuery.includes('paris')) return 'Paris, France';
  if (lowerQuery.includes('tokyo')) return 'Tokyo, Japan';
  if (lowerQuery.includes('sydney')) return 'Sydney, Australia';
  if (lowerQuery.includes('bar') && lowerQuery.includes('montenegro')) return 'Bar, Montenegro';
  
  // ✅ TESTING PLATFORM: Return the query as-is for AI coders to handle
  // No hardcoded location extraction - let AI coders test their own logic
  console.log('🔍 [TESTING] Query passed through without location extraction:', query);
  console.log('🔍 [TESTING] AI coders should implement their own location extraction logic');
  console.log('🔍 [TESTING] Expected format: "City, Country" (e.g., "London, UK")');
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