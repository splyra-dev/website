import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/docs/api/kernel",
        destination: "/docs/plugins/kpm",
        permanent: true,
      },
      {
        source: "/docs/api/syscall-plugins",
        destination: "/docs/plugins",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
