/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Image configuration for production
  images: {
    domains: ['localhost', 'cdn.weatherapi.com', 'api.weatherapi.com'],
    unoptimized: true, // Disable image optimization to avoid issues
  },
  
  // Production build optimizations
  eslint: {
    ignoreDuringBuilds: true, // Disable ESLint during build for faster deployment
  },
  
  typescript: {
    ignoreBuildErrors: true, // Disable TypeScript checking during build
  },
  
  // Production settings
  trailingSlash: false,
  poweredByHeader: false, // Remove X-Powered-By header for security
  
  // Experimental features
  experimental: {
    optimizeCss: false,
    scrollRestoration: false,
  },
  
  // Webpack configuration for production
  webpack: (config, { dev, isServer }) => {
    // Handle PDF.js dependencies
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };
    
    // Production optimizations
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
  
  // Headers for security
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig; 