import type { NextConfig } from "next";
import { DEVICE_SIZES, IMAGE_SIZES } from "./lib/image-variants";

const nextConfig: NextConfig = {
  images: {
    // sin el optimizador de Vercel (/_next/image): su cuota gratuita se agota y las fotos nuevas responden 402.
    // El loader manda las fotos del bucket a /img (app/img), que las reduce con sharp y las guarda en Supabase.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    // menos anchos que el default: cada uno es una variante que se hace y se guarda por foto
    deviceSizes: DEVICE_SIZES,
    imageSizes: IMAGE_SIZES,
  },
  // las guías se leen de disco al pedirlas (lib/blog.ts): el rastreo de archivos no las ve solo
  outputFileTracingIncludes: { "/**": ["./content/blog/**/*.md"] },
  // el service worker no debe quedarse en caché del navegador ni de la CDN: si no, las actualizaciones tardan en llegar
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
