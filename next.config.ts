import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { parsePublicEnv } from "./lib/env-schema";

// Fail the build early when public configuration is missing or malformed.
parsePublicEnv(process.env);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createNextIntlPlugin()(nextConfig);
