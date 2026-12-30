const CACHE='sidequest-shell-11';
const SHELL=['/','/app.js','/jay-today.css','/sidequest-blue.css','/holiday.css','/grind-dashboard-coast.webp'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const p of SHELL){try{const r=await fetch(p,{cache:'reload'});if(r.ok&&!r.redirected)await c.put(p,r)}catch{}}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('sidequest-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET'||!SHELL.includes(u.pathname)||(u.search&&!(u.pathname==='/'&&u.search==='?edition=today')))return;e.respondWith((async()=>{try{const r=await fetch(e.request);if(r.ok&&!r.redirected){const c=await caches.open(CACHE);await c.put(u.pathname,r.clone())}return r}catch{return await caches.match(u.pathname)||new Response('Open Sidequest online once before using it offline.',{status:503})}})())});

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let date;
    try { date = event.data?.json().date; } catch {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
    await self.registration.showNotification('The Jayly Grind', {
      body: 'Your morning edition is ready.',
      icon: '/sidequest-signpost-inset-192.png',
      tag: 'jayly-grind-' + date
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('/?edition=today', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const existing = windows.find(client => new URL(client.url).pathname === '/');
    if (existing) {
      // Open the edition in the running app without discarding unsaved board edits.
      existing.postMessage({type: 'open-jayly-grind'});
      await existing.focus();
    } else {
      await self.clients.openWindow(target);
    }
  })());
});
