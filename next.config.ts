import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Para Netlify usamos o @netlify/plugin-nextjs, que cuida do build.
  // Mantemos standalone para compatibilidade com outros ambientes.
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  reactStrictMode: false,
  // Imagens remotas (Supabase Storage)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "*.supabase.in" },
    ],
  },
};

export default nextConfig;
