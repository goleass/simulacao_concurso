import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'virtual:pwa-register/react': path.resolve(import.meta.dirname, './vitest.pwa-stub.ts'),
      '@': path.resolve(import.meta.dirname, './src'),
      '@bank': path.resolve(import.meta.dirname, './data'),
    },
  },
  test: {
    // tests/dist writes temporary files into data/ and e2e/fixtures/data/, which other files read
    fileParallelism: false,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      'tests/**/*.test.ts',
    ],
  },
})
