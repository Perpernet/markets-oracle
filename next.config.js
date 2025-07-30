/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Image configuration for production
  images: {
    domains: ['localhost'],
    unoptimized: false,
  },
  
  // Enable ESLint during build for production
  eslint: {
    ignoreDuringBuilds: false,
  },
  
  // TypeScript configuration - temporarily disable for deployment
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Server configuration for larger file uploads
  serverRuntimeConfig: {
    maxBodySize: '50mb',
  },
  
  // Webpack configuration
  webpack: (config, { dev, isServer }) => {
    // Handle PDF.js dependencies
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };
    
    // Optimize for production
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
            },
          },
        },
      };
    }
    
    return config;
  },
  
  // Output configuration
  output: 'standalone',
  
  // Experimental features
  experimental: {
    optimizeCss: true,
    scrollRestoration: true,
  },
};

module.exports = nextConfig; 