# Oraicle - AI Coder's Playground

A comprehensive AI platform for testing models, oracles, and creating custom agents with system prompts.

## 🚀 Features

- **Multiple AI Models**: Support for various AI models including Llama, Intel, and custom models
- **Oracle Integration**: Real-time weather, web search, and financial data
- **RAG System**: Document processing and knowledge base integration with LlamaIndex
- **Custom Agents**: Create and test custom AI agents with system prompts
- **Location Restrictions**: Control weather and web search data sources
- **File Upload**: Support for PDF and document processing
- **Real-time Streaming**: Live chat responses with token tracking

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS
- **AI Integration**: AI SDK, LlamaIndex
- **Oracles**: WeatherAPI, Brave Search, Yahoo Finance
- **Deployment**: Vercel

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- API keys for external services

## 🔧 Environment Variables

Create a `.env.local` file with the following variables:

```env
# Required API Keys
WEATHER_API_KEY=your_weather_api_key
BRAVE_SEARCH_API_KEY=your_brave_search_api_key
IO_NET_API_TOKEN=your_io_net_api_token
ORAICLE_API_KEY=your_oraicle_api_key

# Multilingual Support (Optional but Recommended)
GOOGLE_TRANSLATE_API_KEY=your_google_translate_api_key
# Get from: https://console.cloud.google.com/apis/credentials
# Enable "Cloud Translation API" for universal language support

# Configuration
NEXT_PUBLIC_BASE_URL=https://your-domain.vercel.app
NEXTAUTH_URL=https://your-domain.vercel.app
NODE_ENV=production

# Optional
CONFIG_API_URL=your_config_api_url
CONFIG_API_KEY=your_config_api_key
CONFIG_MANAGEMENT_API_KEY=your_config_management_key
```

## 🚀 Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   # or
   yarn install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your API keys
   ```

3. **Run development server**:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

### Docker (recommended)

```bash
docker compose up --build
```

Services started:
- Web: http://localhost:3000 (Next.js dev server)
- PDF Parser: http://localhost:8080 (FastAPI)

Override parser URL with `PDF_PARSER_URL` in `.env.local` if needed.

4. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

## 🏗️ Project Structure

```
├── components/          # React components
├── pages/              # Next.js pages and API routes
├── utils/              # Utility functions and services
├── data/               # Data storage and documents
├── models/             # AI model configurations
├── types/              # TypeScript type definitions
├── services/           # External service integrations
└── contexts/           # React contexts
```

## 🔌 API Routes

- `/api/chat/completion` - Main chat completion endpoint
- `/api/oracles/weather` - Weather data oracle
- `/api/oracles/web-search` - Web search oracle
- `/api/oracles/brave-search` - Brave search oracle
- `/api/upload` - File upload processing
- `/api/models/list` - Available models list

## 🎯 Usage

### Platform AI Agents Mode
- Create custom AI agents with system prompts
- Configure oracle restrictions
- Test different model combinations
- Upload documents for RAG integration

### Oracle Services
- **Weather Oracle**: Get real-time weather data with location restrictions
- **Web Search**: Search the web with site restrictions
- **Stock Oracle**: Get financial data and market information

### Knowledge Base
- Upload PDFs and documents
- Automatic document processing with LlamaIndex
- Hybrid search (semantic + keyword)
- Persistent storage with duplicate detection

## 🔒 Security

- Environment variable protection
- API key validation
- Input sanitization
- CORS configuration
- Security headers

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment
1. Build the project: `npm run build`
2. Start production server: `npm start`

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For support and questions, please open an issue on GitHub. 