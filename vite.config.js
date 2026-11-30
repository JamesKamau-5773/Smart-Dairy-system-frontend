import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { siteDevServer } from './src/site/devServer.js'
import { resolveEnvironment } from './src/site/environment.js'
import { allVersions, localePath, outputFile } from './src/site/pages.js'
import { headersFor, inlineScriptHashes } from './src/site/securityHeaders.js'
import { sitePlugin } from './src/site/sitePlugin.js'
import { SHARED_STATEMENT_PREFIX } from './src/lib/sharedStatementRoute.js'

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Navigations the service worker must leave to the network instead of answering with app.html:
// every public page (src/site/pages.js), any path with a file extension (robots.txt, llms.txt,
// sitemap.xml, the IndexNow key, ...), /.well-known/, the API, and the shared statement page
// (which never registers the worker; this keeps one installed earlier from serving it).
export const navigateFallbackDenylist = [
  ...allVersions().map(({ page, locale }) => new RegExp(`^${escapeRegExp(localePath(page, locale))}$`)),
  /^\/index\.html$/,
  /^\/\.well-known\//,
  /\/[^/]+\.[A-Za-z0-9]+$/,
  /^\/api\//,
  /^\/uploads\//,
  new RegExp(`^${escapeRegExp(SHARED_STATEMENT_PREFIX)}`),
]

// Public pages the service worker doesn't precache, so app users don't download marketing
// pages over mobile data. index.html stays precached, as before.
export const precacheIgnores = allVersions()
  .map(({ page, locale }) => outputFile(page, locale))
  .filter((file) => file !== 'index.html')

export default defineConfig(({ mode }) => {
  // The API this build calls, from src/site/config.js (VITE_API_BASE_URL may override it locally).
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  const environment = resolveEnvironment({
    vercelEnv: process.env.VERCEL_ENV,
    apiOverride: env.VITE_API_BASE_URL,
    warn: (message) => console.warn(message),
  })
  // `vite preview` sends the headers vercel.json sends in production, for this build's API.
  const scriptHashes = inlineScriptHashes(fs.readFileSync(path.resolve(import.meta.dirname, 'index.html'), 'utf8'))

  return {
    appType: 'mpa',
    define: {
      // '' for a preview with no API: the app then shows only the "No API" screen (src/main.jsx).
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(environment.apiOrigin ?? ''),
    },
    build: {
      rollupOptions: {
        input: {
          landing: path.resolve(import.meta.dirname, 'index.html'),
          app: path.resolve(import.meta.dirname, 'app.html'),
        },
      },
    },
    plugins: [
      siteDevServer({ headers: headersFor({ apiOrigin: environment.apiOrigin, scriptHashes }) }),
      sitePlugin(),
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        // The brand files the app shows, precached so the logo and icons work offline. Only these:
        // public/brand/ also holds large PNG exports (PDFs, print, social) the app never loads.
        includeAssets: [
          'brand/logo-horizontal.svg',
          'brand/logo-horizontal-white.svg',
          'brand/logo-stacked-endorsed.svg',
          'brand/mascot.png',
          'brand/favicon*',
          'brand/apple-touch-icon.png',
        ],
        manifest: {
          name: 'Maziwa Smart',
          short_name: 'Maziwa Smart',
          description: 'Dairy farm management for Kenyan farmers: milk records, breeding, feed, buyers and finances, with offline support.',
          theme_color: '#0A5F96',
          background_color: '#F7F6F3',
          display: 'standalone',
          start_url: '/app',
          scope: '/',
          icons: [
            { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // The defaults plus the self-hosted fonts, so text keeps its font offline.
          globPatterns: ['**/*.{js,css,html,woff2}'],
          globIgnores: precacheIgnores,
          navigateFallback: '/app.html',
          navigateFallbackDenylist,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
  }
})
