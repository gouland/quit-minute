import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(mode, '.', 'VITE_SUPABASE_')
  if (key && !/^sb_publishable_[\w-]+$/.test(key.trim())) {
    throw new Error('Use the Supabase publishable key for VITE_SUPABASE_PUBLISHABLE_KEY.')
  }
  return {
    base: './',
    plugins: [react()],
    build: {
      rollupOptions: {
        output: { manualChunks: { charts: ['recharts'], auth: ['@supabase/supabase-js'] } },
      },
    },
  }
})
