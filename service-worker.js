// service-worker.js
const CACHE_NAME = 'grafbase-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/styles.css',
  '/script.js',
  '/manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];

// Kurulum event'i
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache açıldı');
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event'i
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache'te bulunursa cache'ten döndür
        if (response) {
          return response;
        }

        // Cache'te yoksa network'ten al
        return fetch(event.request)
          .then(response => {
            // Geçerli bir response değilse direkt döndür
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Response'u klonla
            const responseToCache = response.clone();

            // Cache'e ekle
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch(error => {
            console.error('Fetch hatası:', error);
            
            // Offline sayfası göster
            if (event.request.mode === 'navigate') {
              return caches.match('/');
            }
            
            // Diğer durumlarda offline mesajı göster
            return new Response(JSON.stringify({
              error: 'İnternet bağlantınız yok',
              offline: true
            }), {
              headers: { 'Content-Type': 'application/json' }
            });
          });
      })
  );
});

// Aktivasyon event'i
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Mesaj event'i (arka plan senkronizasyonu için)
self.addEventListener('message', event => {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});