/**
 * Service Worker for Holy Spirit Study Guide
 * Provides offline functionality and caching for better user experience
 */

const CACHE_NAME = 'holy-spirit-study-v1.0.0';
const STATIC_CACHE_NAME = 'holy-spirit-static-v1.0.0';
const DYNAMIC_CACHE_NAME = 'holy-spirit-dynamic-v1.0.0';

// Files to cache for offline functionality
const STATIC_FILES = [
    '/',
    '/index.html',
    '/styles/main.css',
    '/styles/print.css',
    '/js/app.js',
    '/js/bible-data.js',
    '/js/storage.js',
    '/js/search.js',
    '/manifest.json',
    // External CDN resources
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Source+Sans+Pro:wght@300;400;600&display=swap'
];

// Images to cache (stock photos from the study guide)
const IMAGE_FILES = [
    'https://pixabay.com/get/gd99d9182fb981d81ebb3f61b3b4a244521f088446574268785c6649a143eb85da639d43a417dfb426b9f114e2a50afe96e9d33bfb3d0faecc1832220ad423fe0_1280.jpg',
    'https://pixabay.com/get/g1d89ba183bcd905b927c860800f36061ef628a486994efa316b8ff7c90a286cea8955c5ca43343d3f9902548898f28a54a8243498e76f4fbb2b8a198f36d74e4_1280.jpg',
    'https://pixabay.com/get/g8889b4306d2879b00ee35b2247b339f16f185950703ae3d19da85222f8864cd43cf347e08769097b569b4f8a3eb693f6e24f8adccd35deedc4264c5bf9020469_1280.jpg',
    'https://pixabay.com/get/ge59eb8ce4cefec636d56f6b3e465bbade75fd47627bde4b258fe3ce19aaec5f12d9251fa350635e054d6384d308c003982b48b3519a7a6ad669f53ffe9ca0807_1280.jpg',
    'https://pixabay.com/get/g34d3cdb1b68c408131706f72a46fda625f2e7ba87c0fe365bfb3239f82be19a233e0dbb0d6d1c46c3f39fc1ffe73a21970aa46d6b2b179639ed4987fc9682140_1280.jpg',
    'https://pixabay.com/get/gddd39ace43fbfc2f099bd99f172fa20e2ffd9f07b5969438489f7439324259fa9fd7648276333a61052b562dc6d547940a4f1d8c2bd02d65263e5803509721f4_1280.jpg',
    'https://pixabay.com/get/g33bb643bd248f22f7d550cd0a49799e0023e09bc214a00264074a632211aa4e6936f70e86a42396160a550fdeaef2f016e2c4007874abb934ee51d551b6e54d2_1280.jpg',
    'https://pixabay.com/get/g07c4fc773a67289a2cd598d619b7eeceaddd0b2c19defeb33f55d6de8118d8524684d5c2e323ef2a86a0a9bb53c184c59a6258fa1265922e7bded014f5c39c64_1280.jpg',
    'https://pixabay.com/get/g5ae01f4d00a97311c1e7f4ad2253a7da2f89e1ecec8dc2a7fba6a16e0583985e5f6fc1276877679e79f7bb41d425d53667695401d2218201466c994d1ce05fc8_1280.jpg',
    'https://pixabay.com/get/g586d46c37cf3dc549a4781b8adba954a472034e865cdb5e3bb0e502fcc56e2f31ce21cb804a09a306c5e299f033c9901cf41ed95c06081296f33a000fb3a627e_1280.jpg'
];

// Install event - cache static resources
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installing...');
    
    event.waitUntil(
        Promise.all([
            caches.open(STATIC_CACHE_NAME).then((cache) => {
                console.log('Service Worker: Caching static files...');
                return cache.addAll(STATIC_FILES);
            }),
            caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
                console.log('Service Worker: Caching images...');
                return cache.addAll(IMAGE_FILES);
            })
        ]).then(() => {
            console.log('Service Worker: Installation complete');
            return self.skipWaiting();
        }).catch((error) => {
            console.error('Service Worker: Installation failed', error);
        })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activating...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== STATIC_CACHE_NAME && 
                        cacheName !== DYNAMIC_CACHE_NAME &&
                        cacheName.startsWith('holy-spirit-')) {
                        console.log('Service Worker: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('Service Worker: Activation complete');
            return self.clients.claim();
        })
    );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    // Skip chrome-extension requests
    if (event.request.url.startsWith('chrome-extension://')) {
        return;
    }

    event.respondWith(
        cacheFirst(event.request)
    );
});

/**
 * Cache-first strategy with network fallback
 */
async function cacheFirst(request) {
    try {
        // Try to get the response from cache first
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            console.log('Service Worker: Serving from cache:', request.url);
            return cachedResponse;
        }

        // If not in cache, fetch from network
        console.log('Service Worker: Fetching from network:', request.url);
        const networkResponse = await fetch(request);
        
        // Don't cache non-successful responses
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
        }

        // Determine which cache to use
        const cacheName = getCacheName(request.url);
        
        // Clone the response (can only be consumed once)
        const responseToCache = networkResponse.clone();
        
        // Add to appropriate cache
        const cache = await caches.open(cacheName);
        cache.put(request, responseToCache);
        
        return networkResponse;
        
    } catch (error) {
        console.error('Service Worker: Fetch failed:', error);
        
        // Return offline fallback for HTML requests
        if (request.headers.get('Accept').includes('text/html')) {
            const fallbackResponse = await caches.match('/');
            if (fallbackResponse) {
                return fallbackResponse;
            }
        }
        
        // Return a basic error response
        return new Response('Offline - Unable to fetch resource', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({
                'Content-Type': 'text/plain',
            }),
        });
    }
}

/**
 * Network-first strategy with cache fallback (for dynamic content)
 */
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse && networkResponse.status === 200) {
            const cache = await caches.open(DYNAMIC_CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.log('Service Worker: Network failed, trying cache:', request.url);
        const cachedResponse = await caches.match(request);
        return cachedResponse || new Response('Offline', { status: 503 });
    }
}

/**
 * Determine appropriate cache name based on request URL
 */
function getCacheName(url) {
    if (STATIC_FILES.some(staticFile => url.includes(staticFile))) {
        return STATIC_CACHE_NAME;
    }
    return DYNAMIC_CACHE_NAME;
}

/**
 * Handle background sync for data persistence
 */
self.addEventListener('sync', (event) => {
    console.log('Service Worker: Background sync triggered');
    
    if (event.tag === 'background-sync-study-data') {
        event.waitUntil(syncStudyData());
    }
});

/**
 * Sync study data in background
 */
async function syncStudyData() {
    try {
        // This would typically sync data with a server
        // For this offline-first app, we just ensure localStorage is intact
        console.log('Service Worker: Syncing study data...');
        
        // Send message to main thread to trigger data validation
        const clients = await self.clients.matchAll();
        clients.forEach(client => {
            client.postMessage({
                type: 'SYNC_STUDY_DATA',
                timestamp: Date.now()
            });
        });
        
    } catch (error) {
        console.error('Service Worker: Background sync failed:', error);
    }
}

/**
 * Handle push notifications (if needed in future)
 */
self.addEventListener('push', (event) => {
    if (event.data) {
        const data = event.data.json();
        
        const options = {
            body: data.body || 'New content available in your Holy Spirit study guide',
            icon: '/icon-192.png',
            badge: '/badge-72.png',
            tag: 'holy-spirit-notification',
            renotify: true,
            requireInteraction: false,
            actions: [
                {
                    action: 'open',
                    title: 'Open Study Guide',
                    icon: '/icon-192.png'
                },
                {
                    action: 'close',
                    title: 'Close',
                    icon: '/icon-192.png'
                }
            ]
        };
        
        event.waitUntil(
            self.registration.showNotification(data.title || 'Holy Spirit Study Guide', options)
        );
    }
});

/**
 * Handle notification clicks
 */
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'open' || !event.action) {
        event.waitUntil(
            self.clients.matchAll().then((clients) => {
                // Check if app is already open
                const client = clients.find(c => c.visibilityState === 'visible');
                
                if (client) {
                    client.focus();
                } else {
                    // Open new window
                    self.clients.openWindow('/');
                }
            })
        );
    }
});

/**
 * Handle messages from main thread
 */
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_CACHE_STATUS') {
        getCacheStatus().then(status => {
            event.ports[0].postMessage(status);
        });
    }
});

/**
 * Get current cache status
 */
async function getCacheStatus() {
    const cacheNames = await caches.keys();
    const cacheStatus = {};
    
    for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        cacheStatus[cacheName] = {
            size: keys.length,
            files: keys.map(key => key.url)
        };
    }
    
    return cacheStatus;
}

/**
 * Periodic cache cleanup (called when service worker updates)
 */
async function cleanupCaches() {
    const cacheNames = await caches.keys();
    const oldCaches = cacheNames.filter(name => 
        name.startsWith('holy-spirit-') && 
        name !== STATIC_CACHE_NAME && 
        name !== DYNAMIC_CACHE_NAME
    );
    
    await Promise.all(
        oldCaches.map(cacheName => {
            console.log('Service Worker: Cleaning up old cache:', cacheName);
            return caches.delete(cacheName);
        })
    );
}

// Error handling
self.addEventListener('error', (event) => {
    console.error('Service Worker: Error occurred:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
    console.error('Service Worker: Unhandled promise rejection:', event.reason);
    event.preventDefault();
});

console.log('Service Worker: Script loaded');
