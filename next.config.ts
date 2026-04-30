import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  allowedDevOrigins: [
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:81",
    "http://localhost:81",
    "http://127.0.0.1:80",
    "http://localhost:80",
    "http://127.0.0.1:443",
    "http://localhost:443",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:3001",
    "http://localhost:3001",
    "http://21.0.7.121:3000",
    "http://21.0.7.121:81",
  ],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, PUT, DELETE, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "*" },
        ],
      },
    ];
  },
};

export default nextConfig;
