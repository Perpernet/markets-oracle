# Vercel Deployment Guide

## 🚀 Deploy to Vercel

This guide will help you deploy your Oraicle Chat application to Vercel.

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Repository**: Your code should be in a GitHub repository
3. **API Keys**: You'll need the following API keys

## Required Environment Variables

Set these in your Vercel project settings:

### 1. IO.NET API Token
- **Variable**: `IO_NET_API_TOKEN`
- **Get from**: https://cloud.io.net/
- **Purpose**: Main AI models and chat functionality

### 2. Brave Search API Key
- **Variable**: `BRAVE_SEARCH_API_KEY`
- **Get from**: https://api.search.brave.com/
- **Purpose**: Web search oracle functionality

### 3. Weather API Key
- **Variable**: `WEATHER_API_KEY`
- **Get from**: https://www.weatherapi.com/
- **Purpose**: Weather oracle functionality

### 4. NextAuth URL (Production)
- **Variable**: `NEXTAUTH_URL`
- **Value**: `https://your-app-name.vercel.app`
- **Purpose**: Authentication configuration

## Deployment Steps

### Option 1: Deploy via Vercel Dashboard

1. **Connect Repository**:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Project**:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./` (default)
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

3. **Set Environment Variables**:
   - Go to Project Settings → Environment Variables
   - Add all required variables listed above

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete

### Option 2: Deploy via Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   vercel --prod
   ```

4. **Set Environment Variables**:
   ```bash
   vercel env add IO_NET_API_TOKEN
   vercel env add BRAVE_SEARCH_API_KEY
   vercel env add WEATHER_API_KEY
   vercel env add NEXTAUTH_URL
   ```

## Configuration Files

### vercel.json
- Optimized for Next.js deployment
- Extended function timeouts for API routes
- Proper routing configuration

### next.config.js
- Production-optimized settings
- Standalone output for better performance
- Optimized webpack configuration

## Post-Deployment

1. **Test Your Application**:
   - Visit your Vercel URL
   - Test file upload functionality
   - Test chat completion
   - Test oracle services

2. **Monitor Performance**:
   - Check Vercel Analytics
   - Monitor function execution times
   - Watch for any errors in logs

3. **Set Up Custom Domain** (Optional):
   - Go to Project Settings → Domains
   - Add your custom domain
   - Update DNS records

## Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check environment variables are set
   - Verify all dependencies are in package.json
   - Check for TypeScript errors

2. **API Errors**:
   - Verify API keys are correct
   - Check API quotas and limits
   - Monitor function timeouts

3. **File Upload Issues**:
   - Check file size limits
   - Verify CORS settings
   - Monitor memory usage

### Support

- **Vercel Documentation**: https://vercel.com/docs
- **Next.js Documentation**: https://nextjs.org/docs
- **Project Issues**: Check GitHub repository issues

## Performance Optimization

- **Edge Functions**: Consider using Vercel Edge Functions for faster response times
- **Caching**: Implement proper caching strategies
- **CDN**: Vercel automatically provides global CDN
- **Monitoring**: Use Vercel Analytics for performance insights 