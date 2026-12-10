import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow local dev on both loopback hosts, so the app hydrates when opened
  // through 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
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
