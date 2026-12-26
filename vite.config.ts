import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const ROOT_DIR = import.meta.dirname;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        includeAssets: [
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: '/',
          name: 'Trinding Song App',
          short_name: 'TrindingSong',
          description: 'Trending song library to add songs, play music, download audio, share with friends, and create Instagram story and post cards.',
          theme_color: '#07183B',
          background_color: '#0E0E10',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait',
          categories: ['music', 'entertainment'],
          prefer_related_applications: false,
          start_url: '/',
          scope: '/',
          shortcuts: [
            {
              name: 'Trending Hits',
              short_name: 'Trending',
              url: '/?tab=trending',
              icons: [{ src: '/pwa-192x192.png?v=4', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Reel Studio',
              short_name: 'Studio',
              url: '/?tab=studio',
              icons: [{ src: '/pwa-192x192.png?v=4', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Saved Library',
              short_name: 'Library',
              url: '/?tab=library',
              icons: [{ src: '/pwa-192x192.png?v=4', sizes: '192x192', type: 'image/png' }],
            },
          ],
          screenshots: [
            {
              src: '/store/screenshot-mobile-1.jpg',
              sizes: '1080x1920',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Trending Hits 2026-2027 – Bhojpuri, India & Global Charts',
            },
            {
              src: '/store/screenshot-mobile-2.jpg',
              sizes: '1080x1920',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Create Viral Reels, Share Worldwide & Earn',
            },
            {
              src: '/store/screenshot-desktop.jpg',
              sizes: '1280x720',
              type: 'image/jpeg',
              form_factor: 'wide',
              label: 'Trinding Song App – RM Music Player',
            },
          ],
          icons: [
            {
              src: '/pwa-192x192.png?v=4',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png?v=4',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png?v=4',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigationPreload: false,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api/, /^\/__/, /^\/songs-feed\.json/, /\.[a-z0-9]+$/i],
          ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^song$/, /^v$/, /^install$/, /^tab$/],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          // Keep precache tiny & fast: only app shell JS/CSS/HTML/SVG (images cache lazily at runtime)
          globPatterns: ['**/*.{js,css,html,ico,svg,woff,woff2}'],
          globIgnores: ['**/src/assets/images/**', '**/store/**', '**/songs-feed.json', '**/node_modules/**'],
          runtimeCaching: [
            {
              urlPattern: /\/songs-feed\.json(\?.*)?$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'rm-songs-feed-v1',
                networkTimeoutSeconds: 2,
                expiration: {
                  maxEntries: 5,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|webp)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'rm-local-images-v1',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/(i\.ytimg\.com|is\d-ssl\.mzstatic\.com)\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'rm-album-art-v1',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) return 'firebase';
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
