const namePrefix='panama-envios-';
const version=namePrefix+'2.0.1';
const page=new URL('./',self.location.href).href;
const assets=['./','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(assets.map(url=>new Request(new URL(url,page),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(namePrefix)&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(page))return;
  const path=new URL(req.url).pathname;
  const root=new URL(page).pathname;
  const home=path===root||path===root+'index.html';
  if(!home&&!assets.some(url=>new URL(url,page).pathname===path))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const key=home?page:req.url;
    const cached=await cache.match(key);
    if(!home&&cached)return cached;
    try{
      const response=await fetch(req,{cache:'no-cache'});
      if(!response.ok&&cached)return cached;
      if(response.ok&&response.type==='basic')await cache.put(key,response.clone()).catch(()=>{});
      return response;
    }catch(e){if(cached)return cached;throw e}
  })());
});
