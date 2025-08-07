import { OracleInterface, OracleResult, OracleOptions, ValidationResult } from '../OracleRegistry';

// ===== WEATHER ORACLE IMPLEMENTATION =====

export class WeatherOracle implements OracleInterface {
  id = 'weather-oracle';
  name = 'Weather Data Oracle';
  description = 'Real-time weather data and forecasts using WeatherAPI.com with comprehensive meteorological analysis';
  version = '2.0.0';
  category = 'data' as const;
  
  capabilities = {
    domains: ['weather', 'climate', 'travel', 'agriculture', 'outdoor_activities'],
    dataTypes: ['current_weather', 'forecast', 'astronomy', 'air_quality', 'alerts'],
    reliability: 'high' as const,
    latency: 'low' as const,
    rateLimit: {
      requestsPerMinute: 50,
      requestsPerHour: 1000,
    },
    supportedFormats: ['json'],
    requiresAuth: true,
    maxQueryLength: 500,
    batchSupported: false,
  };

  pricing = {
    baseCost: 0.005,
    costPerRequest: 0.005,
    currency: 'USD',
    tier: 'basic' as const,
  };

  async perform(query: string, options?: OracleOptions): Promise<OracleResult> {
    const startTime = Date.now();
    const requestId = `weather_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Validate query
      const validation = await this.validate(query);
      if (!validation.valid) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'VALIDATION_ERROR',
            type: 'validation',
            message: validation.errors.join(', '),
            retryable: false,
          },
        };
      }

      // Check API key
      const apiKey = process.env.WEATHER_API_KEY;
      if (!apiKey) {
        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: 'API_KEY_MISSING',
            type: 'auth',
            message: 'Weather API key not configured',
            retryable: false,
          },
        };
      }

      // Extract location and determine weather type
      const locationRestrictions = options?.filters?.locationRestrictions || [];
      const location = this.extractLocation(query, locationRestrictions);
      const weatherType = this.determineWeatherType(query, options);
      
      // Prepare API parameters
      const params = new URLSearchParams({
        key: apiKey,
        q: location,
        aqi: 'yes',
      });

      // Add type-specific parameters
      let endpoint = 'current.json';
      switch (weatherType) {
        case 'current':
          endpoint = 'current.json';
          break;
        case 'forecast':
          endpoint = 'forecast.json';
          params.append('days', String(Math.min(options?.maxResults || 3, 10)));
          params.append('alerts', 'yes');
          break;
        case 'astronomy':
          endpoint = 'astronomy.json';
          if (options?.filters?.date) {
            params.append('dt', options.filters.date);
          }
          break;
        default:
          endpoint = 'forecast.json';
          params.append('days', '3');
          params.append('alerts', 'yes');
      }

      // Make API request
      const weatherUrl = `http://api.weatherapi.com/v1/${endpoint}?${params.toString()}`;
      const response = await fetch(weatherUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Oraicle-Weather-Oracle/2.0.0',
        },
        signal: AbortSignal.timeout(options?.timeout || 10000),
      });

      if (!response.ok) {
        const errorData = await response.text();
        let errorType: 'auth' | 'validation' | 'provider' | 'network' = 'provider';
        let errorCode = 'API_ERROR';
        let retryable = true;

        if (response.status === 401) {
          errorType = 'auth';
          errorCode = 'AUTH_ERROR';
          retryable = false;
        } else if (response.status === 400) {
          errorType = 'validation';
          errorCode = 'INVALID_LOCATION';
          retryable = false;
        } else if (response.status === 429) {
          errorType = 'provider';
          errorCode = 'RATE_LIMIT_ERROR';
          retryable = true;
        }

        return {
          success: false,
          data: null,
          metadata: {
            oracleId: this.id,
            query,
            timestamp: new Date().toISOString(),
            processingTime: Date.now() - startTime,
            cost: 0,
          },
          error: {
            code: errorCode,
            type: errorType,
            message: `Weather API error: ${response.status} - ${errorData}`,
            retryable,
          },
        };
      }

      // Parse response
      const rawData = await response.json();
      const processingTime = Date.now() - startTime;

      // Process and format data
      const processedData = this.processWeatherData(rawData, weatherType, query, options);

      return {
        success: true,
        data: processedData,
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: this.pricing.costPerRequest,
          tokensUsed: this.estimateTokens(query),
        },
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      let errorType: 'network' | 'provider' | 'internal' = 'internal';
      let errorCode = 'UNKNOWN_ERROR';
      let retryable = true;

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          errorType = 'network';
          errorCode = 'TIMEOUT_ERROR';
        } else if (error.message.includes('fetch')) {
          errorType = 'network';
          errorCode = 'NETWORK_ERROR';
        }
      }

      return {
        success: false,
        data: null,
        metadata: {
          oracleId: this.id,
          query,
          timestamp: new Date().toISOString(),
          processingTime,
          cost: 0,
        },
        error: {
          code: errorCode,
          type: errorType,
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          retryable,
        },
      };
    }
  }

  async validate(query: string): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check query length
    if (query.length > this.capabilities.maxQueryLength) {
      errors.push(`Query exceeds maximum length of ${this.capabilities.maxQueryLength} characters`);
    }

    // Check for empty query
    if (!query.trim()) {
      errors.push('Query cannot be empty');
    }

    // Check for location
    const location = this.extractLocation(query);
    if (!location) {
      errors.push('No location found in query');
    } else if (location.length < 2) {
      warnings.push('Location seems too short, may not be valid');
    }

    // Check for potentially problematic queries
    if (query.toLowerCase().includes('password') || query.toLowerCase().includes('credit card')) {
      warnings.push('Query may contain sensitive information');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions: warnings.length > 0 ? [
        'Try specifying a city, country, or coordinates',
        'For better results, include city and country (e.g., "London, UK")',
      ] : undefined,
    };
  }

  private extractLocation(query: string, locationRestrictions?: string[]): string {
    // Common location words to filter out
    const filterWords = [
      'The', 'And', 'Or', 'For', 'With', 'From', 'This', 'That', 'What', 'When', 'Where', 'Why', 'How',
      'I\'m', 'I\'ll', 'I\'ve', 'I\'d', 'You\'re', 'You\'ll', 'You\'ve', 'You\'d', 'He\'s', 'She\'s', 'It\'s', 'We\'re', 'They\'re',
      'Don\'t', 'Doesn\'t', 'Didn\'t', 'Can\'t', 'Couldn\'t', 'Wouldn\'t', 'Shouldn\'t', 'Won\'t', 'Haven\'t', 'Hasn\'t', 'Hadn\'t',
      'Isn\'t', 'Aren\'t', 'Wasn\'t', 'Weren\'t', 'Coming', 'Going', 'Traveling', 'Visiting', 'Today', 'Tomorrow', 'Next',
      'Week', 'Month', 'Year', 'Days', 'Hours', 'Minutes', 'Please', 'Send', 'Me', 'Like', 'Ecast', 'Weather', 'Forecast',
      'Temperature', 'Climate', 'Business', 'There', 'Will', 'Stay', 'Send', 'Me', 'Some', 'Plan', 'Days', 'Hours'
    ];

    // Extract all capitalized words
    const words = query.split(/\s+/);
    const capitalizedWords = words.filter(word => 
      word.length > 2 && 
      /^[A-Z]/.test(word) && 
      !filterWords.includes(word) &&
      !word.includes('?') &&
      !word.includes('!') &&
      !word.includes('.')
    );

    // Look for specific patterns first
    const patterns = [
      // "in [Location]"
      /in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "to [Location]"
      /to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "at [Location]"
      /at\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i,
      // "for [Location]"
      /for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?)(?:\s|$|,|\.|\?|!)/i
    ];

    // Try pattern matching first
    for (const pattern of patterns) {
      const match = query.match(pattern);
      if (match && match[1]) {
        const location = match[1].trim();
        // Clean up and take first 2 words max
        const cleanLocation = location.split(/\s+/).slice(0, 2).join(' ');
        
        // Apply location restrictions if provided
        if (locationRestrictions && locationRestrictions.length > 0) {
          const matchingRestriction = locationRestrictions.find(restriction => {
            const restrictionLower = restriction.toLowerCase();
            const extractedLower = cleanLocation.toLowerCase();
            return extractedLower.includes(restrictionLower) || restrictionLower.includes(extractedLower);
          });
          
          if (matchingRestriction) {
            return matchingRestriction;
          } else {
            // Use first restriction as fallback
            return locationRestrictions[0];
          }
        }
        
        return cleanLocation;
      }
    }

      // If no pattern match, use the first capitalized word
  if (capitalizedWords.length > 0) {
    const fallbackLocation = capitalizedWords[0];
    
    // Apply location restrictions to fallback extraction
    if (locationRestrictions && locationRestrictions.length > 0) {
      const matchingRestriction = locationRestrictions.find(restriction => {
        const restrictionLower = restriction.toLowerCase();
        const fallbackLower = fallbackLocation.toLowerCase();
        return fallbackLower.includes(restrictionLower) || restrictionLower.includes(fallbackLower);
      });
      
      if (matchingRestriction) {
        return matchingRestriction;
      } else {
        // Use first restriction as fallback
        return locationRestrictions[0];
      }
    }
    
    return fallbackLocation;
  }

    return query.trim();
  }

  private determineWeatherType(query: string, options?: OracleOptions): 'current' | 'forecast' | 'astronomy' {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('forecast') || lowerQuery.includes('tomorrow') || lowerQuery.includes('week')) {
      return 'forecast';
    }
    
    if (lowerQuery.includes('astronomy') || lowerQuery.includes('sunrise') || lowerQuery.includes('sunset') || lowerQuery.includes('moon')) {
      return 'astronomy';
    }
    
    return 'current';
  }

  private processWeatherData(rawData: any, weatherType: string, originalQuery: string, options?: OracleOptions): any {
    const location = rawData.location;
    
    const result: any = {
      location: {
        name: location?.name || '',
        region: location?.region || '',
        country: location?.country || '',
        lat: location?.lat || null,
        lon: location?.lon || null,
        timezone: location?.tz_id || '',
        localtime: location?.localtime || '',
      },
      query: originalQuery,
      weatherType,
      timestamp: new Date().toISOString(),
    };

    // Add current weather data
    if (rawData.current) {
      result.current = {
        temperature: {
          celsius: rawData.current.temp_c,
          fahrenheit: rawData.current.temp_f,
        },
        condition: {
          text: rawData.current.condition?.text || '',
          icon: rawData.current.condition?.icon || '',
          code: rawData.current.condition?.code || null,
        },
        feelsLike: {
          celsius: rawData.current.feelslike_c,
          fahrenheit: rawData.current.feelslike_f,
        },
        humidity: rawData.current.humidity,
        wind: {
          speed: {
            mph: rawData.current.wind_mph,
            kph: rawData.current.wind_kph,
          },
          direction: rawData.current.wind_dir,
          degree: rawData.current.wind_degree,
        },
        pressure: {
          mb: rawData.current.pressure_mb,
          inches: rawData.current.pressure_in,
        },
        visibility: {
          km: rawData.current.vis_km,
          miles: rawData.current.vis_miles,
        },
        uv: rawData.current.uv,
        cloud: rawData.current.cloud,
        lastUpdated: rawData.current.last_updated,
      };
    }

    // Add forecast data
    if (rawData.forecast?.forecastday) {
      result.forecast = rawData.forecast.forecastday.map((day: any) => ({
        date: day.date,
        day: {
          maxTemp: {
            celsius: day.day.maxtemp_c,
            fahrenheit: day.day.maxtemp_f,
          },
          minTemp: {
            celsius: day.day.mintemp_c,
            fahrenheit: day.day.mintemp_f,
          },
          avgTemp: {
            celsius: day.day.avgtemp_c,
            fahrenheit: day.day.avgtemp_f,
          },
          condition: {
            text: day.day.condition?.text || '',
            icon: day.day.condition?.icon || '',
          },
          maxWind: {
            mph: day.day.maxwind_mph,
            kph: day.day.maxwind_kph,
          },
          totalPrecip: {
            mm: day.day.totalprecip_mm,
            inches: day.day.totalprecip_in,
          },
          avgHumidity: day.day.avghumidity,
          chanceOfRain: day.day.daily_chance_of_rain,
          chanceOfSnow: day.day.daily_chance_of_snow,
          uv: day.day.uv,
        },
        astro: {
          sunrise: day.astro.sunrise,
          sunset: day.astro.sunset,
          moonrise: day.astro.moonrise,
          moonset: day.astro.moonset,
          moonPhase: day.astro.moon_phase,
          moonIllumination: day.astro.moon_illumination,
        },
      }));
    }

    // Add astronomy data
    if (rawData.astronomy) {
      result.astronomy = {
        sunrise: rawData.astronomy.astro?.sunrise,
        sunset: rawData.astronomy.astro?.sunset,
        moonrise: rawData.astronomy.astro?.moonrise,
        moonset: rawData.astronomy.astro?.moonset,
        moonPhase: rawData.astronomy.astro?.moon_phase,
        moonIllumination: rawData.astronomy.astro?.moon_illumination,
      };
    }

    // Add air quality data
    if (rawData.current?.air_quality) {
      result.airQuality = {
        co: rawData.current.air_quality.co,
        no2: rawData.current.air_quality.no2,
        o3: rawData.current.air_quality.o3,
        so2: rawData.current.air_quality.so2,
        pm2_5: rawData.current.air_quality.pm2_5,
        pm10: rawData.current.air_quality.pm10,
        usEpaIndex: rawData.current.air_quality['us-epa-index'],
      };
    }

    // Add alerts
    if (rawData.alerts?.alert) {
      result.alerts = rawData.alerts.alert.map((alert: any) => ({
        headline: alert.headline,
        msgtype: alert.msgtype,
        severity: alert.severity,
        urgency: alert.urgency,
        areas: alert.areas,
        category: alert.category,
        certainty: alert.certainty,
        event: alert.event,
        note: alert.note,
        effective: alert.effective,
        expires: alert.expires,
        desc: alert.desc,
        instruction: alert.instruction,
      }));
    }

    return result;
  }

  private estimateTokens(query: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(query.length / 4);
  }
}

// Export singleton instance
export const weatherOracle = new WeatherOracle(); 