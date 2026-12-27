import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative base so the same build works on GitHub Pages (subpath),
  // Netlify and Vercel (root) without changes.
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 900,
    // Inline tiny assets only; keep JS/CSS as cacheable files.
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        // Stable vendor chunks (long-term cacheable) + lazy heavy libs.
        // three/supabase are only reached via dynamic import, so they are
        // never preloaded with the initial shell.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/three/')) return 'three'
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
