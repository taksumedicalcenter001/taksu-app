/* Service worker Taksu Medical & Aesthetic Center. Hanya menyimpan "cangkang" aplikasi (tampilan, ikon).
   Data pasien dan semua panggilan ke server TIDAK pernah disimpan di perangkat.
   Nomor versi mengikuti VERSION aplikasi. Hanya cache milik aplikasi ini yang dihapus. */
const PREFIX = 'taksu-';
const VERSION = PREFIX + 'v1.1.0';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.indexOf(PREFIX) === 0 && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // server Google, font, dll: langsung ke jaringan

  // Halaman & config: utamakan versi terbaru, cadangan dari cache saat offline.
  if (req.mode === 'navigate' || url.pathname.endsWith('/config.js')) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req.mode === 'navigate' ? 'index.html' : req, copy));
        }
        return res;
      }).catch(() => caches.match(req.mode === 'navigate' ? 'index.html' : req).then((r) => r || caches.match('./')))
    );
    return;
  }

  // Ikon & file statis lain: cache dulu agar cepat.
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
