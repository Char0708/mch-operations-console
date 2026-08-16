import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['terminal.local'],
    proxy: {
      '/api': process.env.MCH_OPS_DEV_PROXY ?? 'http://localhost:8080',
    },
  },
  test: {
    environment: 'jsdom',
  },
})
