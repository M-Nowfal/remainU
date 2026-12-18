import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        // without this, Spring rejects the tunnel's origin on POST, PUT and DELETE
        configure: proxy => proxy.on('proxyReq', req => req.removeHeader('origin'))
      }
    }
  },
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'RemaindU', short_name: 'RemaindU', theme_color: '#243b7a', background_color: '#f5f7fb', display: 'standalone',
      icons: [
        { src: 'remaindu-logo.png', sizes: '192x192', type: 'image/png' },
        { src: 'remaindu-logo.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    },
    workbox: {
      runtimeCaching: [{
        handler: 'NetworkFirst', options: { cacheName: 'public-tasks' },
        // only anonymous task reads are cached
        urlPattern: ({ url, request }) => url.pathname.startsWith('/api/tasks') && !request.headers.has('authorization')
      }]
    }
  })]
})
