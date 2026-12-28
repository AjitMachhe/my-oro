import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  experimental: {
    // Disable the strict prerender enforcement that breaks Supabase SSR pages
  },
};

export default nextConfig;