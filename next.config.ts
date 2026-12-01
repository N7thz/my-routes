import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ hostname: "**" }],
  },
  // O carregador de .wasm do Turbopack (usado pelo client do Prisma) gera um
  // padrão de arquivos amplo demais e o tracing puxa o node_modules inteiro.
  // Na Cloudflare isso entra no bundle do Worker (limite de 3 MiB no plano
  // grátis), então tiramos o que só serve para ferramentas de build/dev.
  outputFileTracingExcludes: {
    "*": [
      "node_modules/prisma/**",
      "node_modules/@prisma/dev/**",
      "node_modules/@prisma/studio-core/**",
      "node_modules/@prisma/client/runtime/*.wasm*",
      "node_modules/@prisma/client/runtime/*.mysql.*",
      "node_modules/@prisma/client/runtime/*.sqlite.*",
      "node_modules/@prisma/client/runtime/*.sqlserver.*",
      "node_modules/@prisma/client/runtime/*.cockroachdb.*",
      "node_modules/@electric-sql/**",
      "node_modules/@biomejs/**",
      "node_modules/@cloudflare/**",
      "node_modules/cloudflare/**",
      "node_modules/miniflare/**",
      "node_modules/wrangler/**",
      "node_modules/workerd/**",
      "node_modules/@esbuild/**",
      "node_modules/esbuild/**",
      "node_modules/happy-dom/**",
      "node_modules/@happy-dom/**",
      "node_modules/@ast-grep/**",
      "node_modules/@aws-sdk/**",
      "node_modules/@opennextjs/**",
      "node_modules/typescript/**",
      "node_modules/effect/**",
      "node_modules/@tailwindcss/**",
      "node_modules/lightningcss*/**",
      "node_modules/@img/**",
      "node_modules/sharp/**",
      "node_modules/maplibre-gl/**",
      "node_modules/next/dist/compiled/@vercel/og/**",
      "node_modules/next/dist/compiled/@mswjs/**",
      "node_modules/next/dist/compiled/source-map08/**",
      ".git/**",
      ".next/cache/**",
    ],
  },
  async headers() {
    return [
      {
        // o service worker nunca deve ser cacheado pelo browser
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
