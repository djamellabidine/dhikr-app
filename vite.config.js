import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('pdfjs-dist')) {
            return 'pdfjs';
          }
          if (id.includes('lucide-react')) {
            return 'icons';
          }
          if (id.includes('node_modules')) {
            return 'react-vendor';
          }
          if (id.includes('morning.json')) {
            return 'data-morning';
          }
          if (id.includes('evening.json')) {
            return 'data-evening';
          }
          if (id.includes('sleep.json')) {
            return 'data-sleep';
          }
          if (id.includes('src/data/')) {
            return 'data-other';
          }
        },
      },
    },
  },
})
