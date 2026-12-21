const CACHE='yuji-v117';
const CORE=["./","./index.html","./manifest.json","./icon-180.png","./icon-512.png","./icon-192.png","./data/core.json","./data/index.json"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(async c=>{for(const u of CORE){try{await c.add(new Request(u,{cache:'reload'}))}catch(err){}}self.skipWaiting()}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
  const cacheFirst=()=>caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;try{const res=await fetch(req);if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone());return res}catch(err){return hit||Response.error()}});
  if(/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.host)){e.respondWith(cacheFirst());return}
  if(url.origin===location.origin){
    if(url.pathname.includes('/data/')){e.respondWith(cacheFirst());return}
    e.respondWith(fetch(req,{cache:'no-cache'}).then(res=>{if(res&&res.ok)caches.open(CACHE).then(c=>c.put(req,res.clone()));return res}).catch(()=>caches.match(req)))}
});
