import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // use relative paths so Electron file:// can load assets
  plugins: [react()],
  build: {
    rollupOptions: {
      external: ['sonner', 'pdf-lib']
    }
  }
})