import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'

import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: '0.0.0.0', // allow LAN access
    port: 5173, // your dev server port
    strictPort: false,
    allowedHosts: [
      'commandos.local', // <--- add your local domain here
      'localhost',
      '127.0.0.1'
    ]
  },
  plugins: [
    nodePolyfills({
      exclude: ['fs', 'stream']
    }),
    vue(),
    vuetify(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'service-worker.js',
      injectRegister: 'auto',
      devOptions: {
        enabled: true, // Enables SW in development for testing
        type: 'module'
      },
      injectManifest: {
        maximumFileSizeToCacheInBytes: 10 * 1024 ** 2,
        globPatterns: ['**/*.{js,css,html,wasm,data}']
      },
      includeAssets: ['favicon.ico', 'logo-cropped.png', 'logo-aes-cropped.png'],
      manifest: {
        theme_color: '#ffffff',
        background_color: '#2EC6FE',
        icons: [
          {
            purpose: 'maskable',
            sizes: '512x512',
            src: 'icon512_maskable.png',
            type: 'image/png'
          },
          {
            purpose: 'any',
            sizes: '512x512',
            src: 'icon512_rounded.png',
            type: 'image/png'
          }
        ],
        orientation: 'any',
        display: 'standalone',
        name: 'CommandOS',
        short_name: 'CommandOS'
      }
    })
  ],
  optimizeDeps: {
    include: ['pouchdb', 'pouchdb-find']
  },
  build: {
    cssCodeSplit: true, // Split CSS into separate files for better caching
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate vendor chunks for better caching
          'vue-vendor': ['vue', 'vue-router', 'pinia'],
          'vuetify-vendor': ['vuetify'],
          'chart-vendor': ['vue3-apexcharts', 'apexcharts'],
          'utils-vendor': ['lodash', 'date-fns', 'uuid']
        },
        // Optimize chunk file names
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'assets/css/[name]-[hash][extname]'
          }
          return 'assets/[name]-[hash][extname]'
        }
      }
    },
    // Minification settings
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false, // Keep console logs for debugging
        drop_debugger: true
      }
    },
    // Increase chunk size warning limit (Vuetify can create larger chunks)
    chunkSizeWarningLimit: 1000
  },
  worker: {
    format: 'es'
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
