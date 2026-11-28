import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${process.env.HR_API_PROXY_URL ?? 'http://localhost:3001'}/api/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;