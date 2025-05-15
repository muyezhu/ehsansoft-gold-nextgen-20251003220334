// This is a simple service worker file for PWA support.
// Most of the functionality will be provided by Workbox via next-pwa.

self.addEventListener('install', (event) => {
  // Skip the 'waiting' lifecycle state, to go directly from 'installed' to 'activating'
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Take control of all clients as soon as the service worker activates
  event.waitUntil(clients.claim());
});

// Define a custom offline fallback page
const FALLBACK_HTML = '/offline.html';

// Network-first strategy with offline fallback for HTML navigation requests
self.addEventListener('fetch', (event) => {
  // Only handle HTML navigation requests
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .catch(() => {
          // If we can't fetch the page, show an offline fallback
          return caches.match(FALLBACK_HTML);
        })
    );
  }
}); 