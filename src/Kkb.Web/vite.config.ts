import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@src': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['../../tests/Kkb.Web.Tests/setup.ts'],
    include: ['../../tests/Kkb.Web.Tests/**/*.test.{ts,tsx}'],
  },
  server: {
    port: 5173,
    fs: {
      allow: ['../..'],
    },
    proxy: {
      '/api': 'http://localhost:5174',
    },
  },
  build: {
    outDir: 'dist',
  },
})
