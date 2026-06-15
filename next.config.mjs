/** @type {import('next').NextConfig} */
const nextConfig = {
  // تمكين strict mode لرصد المشكلات مبكرًا
  reactStrictMode: true,

  // ضغط الاستجابات
  compress: true,

  // تحسين الصور
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60,
    remotePatterns: [],
  },

  // منع تضمين معلومات x-powered-by
  poweredByHeader: false,

  // تتبع bundle size
  bundlePagesRouterDependencies: true,

  // معالجة ملفات كبيرة في server actions
  experimental: {
    serverActionsBodySizeLimit: "10mb",
  },

  // Logging مبسّط للإنتاج
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === "development",
    },
  },
};

export default nextConfig;
