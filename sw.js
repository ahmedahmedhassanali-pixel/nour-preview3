/* شركة النور — service worker */
const CACHE = 'nour-pv3b';
const CORE = ['./', 'index.html', 'styles.css?v=nour-pv3b', 'sheetgen.js?v=nour-pv3b', 'app.js?v=nour-pv3b', 'import.js?v=nour-pv3b', 'pdf.js?v=nour-pv3b', 'logo-data.js?v=nour-pv3b', 'quote.js?v=nour-pv3b', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'fonts/cairo-400-ar.woff2', 'fonts/cairo-400-lat.woff2', 'fonts/cairo-600-ar.woff2', 'fonts/cairo-600-lat.woff2',
  'fonts/cairo-700-ar.woff2', 'fonts/cairo-700-lat.woff2', 'fonts/cairo-800-ar.woff2', 'fonts/cairo-800-lat.woff2', 'sfx/confirm.mp3'];
const HEAVY = ['libs/jspdf.umd.min.js', 'libs/html2canvas.min.js', 'libs/xlsx.full.min.js'];

const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>شركة النور</title>'
  + '<body style="font-family:system-ui;background:#0F2A44;margin:0;display:grid;place-items:center;height:100vh">'
  + '<div style="text-align:center;padding:24px"><div style="font-size:20px;font-weight:700;color:#ffffff">شركة النور</div>'
  + '<div style="margin-top:10px;color:#C7D6E4">افتح التطبيق مرة والنت شغال</div></div></body></html>';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    await c.addAll(HEAVY.map(u => new Request(u, { cache: 'reload' }))).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    /* امسح أي كاش قديم خالص (أي نسخة) */
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    /* ريّح أي تاب مفتوح على النسخة الجديدة */
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(c => { try { c.navigate(c.url); } catch (err) {} });
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const cached = (await c.match(req, { ignoreSearch: true }))
        || (await c.match('index.html', { ignoreSearch: true }))
        || (await c.match('./', { ignoreSearch: true }));
      const net = fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' })).then(res => {
        if (res && res.ok) c.put('index.html', res.clone()).catch(() => {});
        return res;
      });
      try {
        return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2500))]);
      } catch (err) {
        if (cached) return cached;
        try { return await net; } catch (err2) {
          return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
        }
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
      if (res && res.ok && res.type === 'basic') c.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
