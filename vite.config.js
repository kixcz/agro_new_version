import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Copies the Workbox-generated service worker from public/build/sw.js to public/sw.js
 * after production build so it can be registered with root scope "/" on Hostinger Shared Hosting.
 */
function copySwToPublicRoot() {
    return {
        name: 'copy-sw-to-public-root',
        closeBundle() {
            const buildDir = path.resolve(__dirname, 'public/build');
            const publicDir = path.resolve(__dirname, 'public');
            const swSrc = path.join(buildDir, 'sw.js');
            if (fs.existsSync(swSrc)) {
                fs.copyFileSync(swSrc, path.join(publicDir, 'sw.js'));
            }
            // Also copy workbox-*.js runtime chunk to public/ so importScripts('./workbox-...') resolves at root
            if (fs.existsSync(buildDir)) {
                for (const file of fs.readdirSync(buildDir)) {
                    if (file.startsWith('workbox-') && file.endsWith('.js')) {
                        fs.copyFileSync(path.join(buildDir, file), path.join(publicDir, file));
                    }
                }
            }
        },
    };
}

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            ssr: 'resources/js/ssr.jsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
        VitePWA({
            registerType: 'prompt',
            injectRegister: false,
            manifest: false, // Served cleanly from public/manifest.webmanifest at root scope
            workbox: {
                cleanupOutdatedCaches: true,
                clientsClaim: false,
                skipWaiting: false,
                navigateFallback: null,
                globPatterns: ['**/*.{js,css,ico,png,svg,jpg,jpeg,webp,woff2}'],
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
                runtimeCaching: [
                    // Designated offline-compatible Inertia/HTML entry points (NetworkFirst with cached fallback)
                    {
                        urlPattern: ({ request, url }) =>
                            request.mode === 'navigate' &&
                            (url.pathname === '/offline' ||
                                url.pathname === '/dashboard' ||
                                url.pathname === '/admin/farmers' ||
                                url.pathname === '/admin/farms'),
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'agroprofiler-pages-v1',
                            networkTimeoutSeconds: 4,
                            expiration: {
                                maxEntries: 25,
                                maxAgeSeconds: 60 * 60 * 24 * 7,
                            },
                            cacheableResponse: {
                                statuses: [200],
                            },
                        },
                    },
                    // PWA Bootstrap & Reference GET endpoints
                    {
                        urlPattern: /^https?:\/\/.*\/(pwa\/bootstrap|api\/.*)$/i,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'agroprofiler-api-v1',
                            networkTimeoutSeconds: 4,
                            expiration: {
                                maxEntries: 100,
                                maxAgeSeconds: 60 * 60 * 24,
                            },
                            cacheableResponse: {
                                statuses: [0, 200],
                            },
                        },
                    },
                    // Images & Icons
                    {
                        urlPattern: /^https?:\/\/.*\.(png|jpg|jpeg|webp|svg|gif|ico)$/i,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'agroprofiler-images-v1',
                            expiration: {
                                maxEntries: 80,
                                maxAgeSeconds: 60 * 60 * 24 * 14,
                            },
                            cacheableResponse: {
                                statuses: [0, 200],
                            },
                        },
                    },
                    // Google Fonts (Poppins)
                    {
                        urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
                        handler: 'StaleWhileRevalidate',
                        options: {
                            cacheName: 'agroprofiler-fonts-v1',
                            expiration: {
                                maxEntries: 20,
                                maxAgeSeconds: 60 * 60 * 24 * 30,
                            },
                        },
                    },
                ],
            },
        }),
        copySwToPublicRoot(),
    ],
    esbuild: {
        jsx: 'automatic',
    },
});
