// Service Worker للتطبيق منصة العبقري
const CACHE_NAME = 'genius-platform-v1.0';
const urlsToCache = [
  './e.html',
  './manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// تثبيت Service Worker
self.addEventListener('install', function(event) {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .then(function() {
        console.log('Service Worker: Installed successfully');
        return self.skipWaiting();
      })
  );
});

// تفعيل Service Worker
self.addEventListener('activate', function(event) {
  console.log('Service Worker: Activating...');
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      console.log('Service Worker: Activated successfully');
      return self.clients.claim();
    })
  );
});

// اعتراض الطلبات
self.addEventListener('fetch', function(event) {
  event.respondWith(
    caches.match(event.request)
      .then(function(response) {
        // إذا كان الملف موجود في الـ cache، اعرضه
        if (response) {
          console.log('Service Worker: Serving from cache', event.request.url);
          return response;
        }

        // إذا لم يكن موجود، جلبه من الشبكة
        console.log('Service Worker: Fetching from network', event.request.url);
        return fetch(event.request).then(function(response) {
          // تحقق من صحة الاستجابة
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // انسخ الاستجابة لحفظها في الـ cache
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then(function(cache) {
              cache.put(event.request, responseToCache);
            });

          return response;
        }).catch(function() {
          // في حالة عدم توفر الإنترنت، اعرض صفحة fallback
          if (event.request.destination === 'document') {
            return caches.match('./egay-platform-improved.html');
          }
        });
      })
  );
});

// معالجة رسائل من التطبيق الرئيسي
self.addEventListener('message', function(event) {
  console.log('Service Worker: Message received', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(CACHE_NAME).then(function(cache) {
        return cache.addAll(event.data.payload);
      })
    );
  }
});

// معالجة الإشعارات Push
self.addEventListener('push', function(event) {
  console.log('Service Worker: Push notification received', event);
  
  const options = {
    body: event.data ? event.data.text() : 'إشعار جديد من منصة العبقري',
    icon: './icon-192x192.png',
    badge: './badge-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'استكشاف',
        icon: './action-explore.png'
      },
      {
        action: 'close',
        title: 'إغلاق',
        icon: './action-close.png'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('منصة العبقري', options)
  );
});

// معالجة النقر على الإشعارات
self.addEventListener('notificationclick', function(event) {
  console.log('Service Worker: Notification click received', event);
  
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('./egay-platform-improved.html')
    );
  } else if (event.action === 'close') {
    // لا نفعل شيء، الإشعار سيُغلق تلقائياً
  } else {
    // النقر على الإشعار نفسه
    event.waitUntil(
      clients.openWindow('./egay-platform-improved.html')
    );
  }
});

// معالجة التزامن في الخلفية
self.addEventListener('sync', function(event) {
  console.log('Service Worker: Background sync', event);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

// دالة التزامن في الخلفية
function doBackgroundSync() {
  return new Promise(function(resolve, reject) {
    // هنا يمكن إضافة منطق التزامن
    // مثل إرسال البيانات المحفوظة محلياً إلى الخادم
    console.log('Service Worker: Performing background sync');
    resolve();
  });
}

// معالجة تغيير حالة الاتصال
self.addEventListener('online', function(event) {
  console.log('Service Worker: App came online');
  // يمكن إضافة منطق لتزامن البيانات عند عودة الاتصال
});

self.addEventListener('offline', function(event) {
  console.log('Service Worker: App went offline');
  // يمكن إضافة منطق لحفظ البيانات محلياً عند انقطاع الاتصال
});

// تنظيف الذاكرة المؤقتة
function cleanCache() {
  return caches.keys().then(function(cacheNames) {
    return Promise.all(
      cacheNames.map(function(cacheName) {
        if (cacheName.startsWith('genius-platform-') && cacheName !== CACHE_NAME) {
          console.log('Service Worker: Cleaning old cache', cacheName);
          return caches.delete(cacheName);
        }
      })
    );
  });
}

// تحديث الـ cache بملفات جديدة
function updateCache() {
  return caches.open(CACHE_NAME).then(function(cache) {
    return cache.addAll(urlsToCache);
  });
}

console.log('Service Worker: Script loaded successfully');