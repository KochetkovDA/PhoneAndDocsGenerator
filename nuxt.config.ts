export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],
  ssr: false,
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  telemetry: false,
  app: {
    buildAssetsDir: '/assets/',
    head: { htmlAttrs: { lang: 'ru' }, title: 'Генератор документа и телефона' },
  },
  css: ['~/style.scss'],
  experimental: { appManifest: false, entryImportMap: false },
  nitro: { preset: 'static' },
})
