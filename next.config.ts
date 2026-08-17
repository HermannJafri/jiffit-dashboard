import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    const origin = process.env.JIFFIT_API_ORIGIN ?? 'http://localhost:5000';
    return [{ source: '/api/:path*', destination: `${origin}/api/:path*` }];
  },
};

export default nextConfig;
