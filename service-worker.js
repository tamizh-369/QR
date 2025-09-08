const CACHE_NAME = 'eco-qr-v1.0.0';
const urlsToCache = [
    '/',
    '/index.html',
    '/manifest.json',
    '/assets/css/style.css',
    '/assets/css/claymorphism.css',
    '/assets/js/app.js',
    '/assets/js/qr-generator.js',
    '/assets/js/form-handler.js',
    // External resources
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
    console.log('🔧 Service Worker installing...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('📦 Caching app resources');
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                console.log('✅ All resources cached successfully');
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('❌ Caching failed:', error);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('🚀 Service Worker activating...');

    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('🗑️ Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('✅ Service Worker activated');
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

    // Skip chrome extensions and other non-HTTP requests
    if (!event.request.url.startsWith('http')) {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                // Return cached version if available
                if (cachedResponse) {
                    console.log('📦 Serving from cache:', event.request.url);
                    return cachedResponse;
                }

                // Otherwise fetch from network
                console.log('🌐 Fetching from network:', event.request.url);
                return fetch(event.request)
                    .then((networkResponse) => {
                        // Check if valid response
                        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                            return networkResponse;
                        }

                        // Clone the response (responses can only be consumed once)
                        const responseToCache = networkResponse.clone();

                        // Add to cache for future use
                        caches.open(CACHE_NAME)
                            .then((cache) => {
                                cache.put(event.request, responseToCache);
                            });

                        return networkResponse;
                    });
            })
            .catch(() => {
                // If both cache and network fail, return offline page
                if (event.request.mode === 'navigate') {
                    console.log('📱 Returning offline fallback');
                    return caches.match('/index.html');
                }
            })
    );
});

// Background sync for offline data (future enhancement)
self.addEventListener('sync', (event) => {
    if (event.tag === 'background-sync') {
        console.log('🔄 Background sync triggered');
        event.waitUntil(doBackgroundSync());
    }
});

async function doBackgroundSync() {
    // Handle offline QR data sync when online
    try {
        const offlineData = await getOfflineQRData();
        if (offlineData.length > 0) {
            console.log('📤 Syncing offline QR data:', offlineData.length, 'items');
            await processOfflineQRData(offlineData);
        }
    } catch (error) {
        console.error('❌ Background sync failed:', error);
    }
}

async function getOfflineQRData() {
    // Get QR data stored offline (from localStorage/IndexedDB)
    return new Promise((resolve) => {
        try {
            const offlineQRs = JSON.parse(localStorage.getItem('offlineQRData') || '[]');
            resolve(offlineQRs);
        } catch (error) {
            resolve([]);
        }
    });
}

async function processOfflineQRData(data) {
    // Process offline QR data when back online
    console.log('Processing offline QR data:', data);
    // Here you could send data to a server, etc.
    // For now, just log and clear
    localStorage.removeItem('offlineQRData');
}

// Push notification support (future enhancement)
self.addEventListener('push', (event) => {
    console.log('📬 Push notification received');

    const options = {
        body: event.data ? event.data.text() : 'New notification from EcoQR',
        icon: '/assets/icons/icon-192x192.png',
        badge: '/assets/icons/icon-96x96.png',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 'ecoqr-notification'
        },
        actions: [
            {
                action: 'open',
                title: 'Open EcoQR',
                icon: '/assets/icons/icon-192x192.png'
            },
            {
                action: 'close',
                title: 'Close'
            }
        ]
    };

    event.waitUntil(
        self.registration.showNotification('🌱 EcoQR', options)
    );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
    console.log('🔔 Notification clicked:', event.action);

    event.notification.close();

    if (event.action === 'open') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});
