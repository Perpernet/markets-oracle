# API Keys Setup Guide

## Required Environment Variables

To run the Oraicle Chat system, you need to set up the following API keys in your `.env.local` file:

### 1. IO.NET API Token (Required)
**Purpose**: Main AI models and chat functionality
**Get from**: https://cloud.io.net/
**Variable**: `IO_NET_API_TOKEN`

### 2. Brave Search API Key (Required)
**Purpose**: Web search oracle functionality
**Get from**: https://api.search.brave.com/
**Variable**: `BRAVE_SEARCH_API_KEY`

### 3. Weather API Key (Required)
**Purpose**: Weather oracle functionality
**Get from**: https://www.weatherapi.com/
**Variable**: `WEATHER_API_KEY`

## Setup Instructions

1. **Create `.env.local` file** in the root directory:
```bash
touch .env.local
```

2. **Add your API keys** to `.env.local`:
```env
# IO.NET API Token
IO_NET_API_TOKEN=your_actual_token_here

# Brave Search API Key
BRAVE_SEARCH_API_KEY=your_actual_key_here

# Weather API Key
WEATHER_API_KEY=your_actual_key_here

# Optional: NextAuth URL
NEXTAUTH_URL=http://localhost:3001
```

3. **Restart your development server**:
```bash
npm run dev
```

## API Key Sources

- **IO.NET**: https://cloud.io.net/ (AI models)
- **Brave Search**: https://api.search.brave.com/ (Web search)
- **WeatherAPI**: https://www.weatherapi.com/ (Weather data)

## Troubleshooting

If you see errors like:
- `"IO_NET_API_TOKEN is not set"`
- `"BRAVE_SEARCH_API_KEY is not set"`
- `"WEATHER_API_KEY is not set"`

Make sure:
1. Your `.env.local` file exists in the root directory
2. API keys are correctly copied (no extra spaces)
3. Development server has been restarted after adding the keys
4. API keys are valid and have sufficient credits/quota 