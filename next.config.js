/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // Configure webpack to handle PDF.js worker
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    
    // Ignore canvas module warnings
    config.externals = config.externals || [];
    config.externals.push('canvas');
    
    return config;
  },
  experimental: {
    esmExternals: 'loose',
  },
};

module.exports = nextConfig;
