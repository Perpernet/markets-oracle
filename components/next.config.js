/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Focus only on pages router for now
  images: {
    domains: ['localhost'],
  },
  
  // Disable eslint during build
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // Handle browser extensions
  webpack: (config) => {
    // Add rule to ignore attributes added by browser extensions during hydration
    config.module = config.module || {};
    config.module.rules = config.module.rules || [];
    
    return config;
  },
  
  // Add environment variables
  env: {
    BRAVE_SEARCH_API_KEY: process.env.BRAVE_SEARCH_API_KEY,
    IO_NET_API_TOKEN: process.env.IO_NET_API_TOKEN,
  },
}

module.exports = nextConfig 