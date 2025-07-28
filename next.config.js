/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  experimental: {
    optimizeCss: false,
  },
  
  // Focus only on pages router for now
  images: {
    domains: ['localhost'],
  },
  
  // Disable eslint during build
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // Server configuration for larger file uploads
  serverRuntimeConfig: {
    // Increase body size limit for file uploads
    maxBodySize: '50mb',
  },
  
  // Handle browser extensions
  webpack: (config, { dev, isServer }) => {
    // Disable CSS minification in production to fix the build error
    if (!dev && !isServer) {
      config.optimization.minimizer = config.optimization.minimizer.filter(
        (plugin) => {
          return plugin.constructor.name !== 'CssMinimizerPlugin' && 
                 plugin.constructor.name !== 'TerserPlugin';
        }
      );
    }
    
    // Handle PDF.js dependencies
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };
    
    return config;
  },
};

module.exports = nextConfig; 