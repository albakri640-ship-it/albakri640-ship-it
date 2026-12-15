// يجعل الديوان يعمل بدون إنترنت بعد أول فتح.
// عند تغيير أي ملف مهم غيّر رقم النسخة أدناه ليحدّث الجميع نسخهم.
const VERSION = 'diwan-v21';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'fonts/amiri-regular.woff', 'fonts/amiri-bold.woff',
  'fonts/aref-ruqaa-regular.woff', 'fonts/aref-ruqaa-bold.woff',
  'fonts/tajawal-regular.woff', 'fonts/tajawal-medium.woff', 'fonts/tajawal-bold.woff',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // الصفحة نفسها: الأحدث من الإنترنت أولاً، وإن لم يتوفر فالمحفوظة
  if (req.mode === 'navigate') {
    // يفتح التطبيق فوراً من النسخة المحفوظة، ويجلب الأحدث في الخلفية للمرة القادمة
    const update = fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); }
      return res;
    });
    e.respondWith(caches.match('index.html').then(hit => {
      if (hit) { e.waitUntil(update.catch(() => {})); return hit; }
      return update.catch(() => caches.match('index.html'));
    }));
    return;
  }
  // بقية الملفات (خطوط وصور): المحفوظ أولاً
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
