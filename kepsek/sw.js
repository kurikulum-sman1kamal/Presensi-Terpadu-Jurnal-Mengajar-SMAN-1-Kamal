/* sw.js — dibangkitkan build. Cache shell statis; panggilan API (script.google.com) TIDAK pernah di-cache. */
const V='ptj-kepsek-mx2xgth8',SHELL=["./","./index.html","./app.js?v=mx2xgth8","./manifest.json","./icon-192.png","../shared/css/base.css?v=mx2xgth8","../shared/img/logo.png","../config.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ptj-kepsek-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.hostname.endsWith('script.google.com')||u.hostname.endsWith('googleusercontent.com'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(k=>k.put('./index.html',c));return x}).catch(()=>caches.match('./index.html')));return}
 if(u.origin===location.origin||u.hostname.includes('fonts.g')){e.respondWith(caches.match(r).then(h=>{const f=fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(r,c))}return x}).catch(()=>h);return h||f}))}});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});