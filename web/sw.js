const files=["auth.mjs","index.html","style.css","app.mjs","art.mjs","schema.mjs","app.webmanifest","apple.png","192.png","512.png"];
const name='kedai-VERSION'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('kedai-')&&k!==name)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),f=u.pathname.slice(1)||'index.html'
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(f))e.respondWith(caches.open(name).then(async c=>await c.match('/'+f)||fetch(e.request)))
})
