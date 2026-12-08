import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // do not write AGENTS.md into this repo
  experimental: { agentUpgrade: false },
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
