// Работа без интернета. Файлы с номером версии берём из копии, саму страницу сначала из сети.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('range'))return;
 if(r.mode==='navigate'){e.respondWith((async()=>{const old=await caches.match(r,{ignoreSearch:true});const net=fetch(r);if(!old)return net;try{return await Promise.race([net,new Promise((_,n)=>setTimeout(n,3500))])}catch{net.catch(()=>{});return old}})());return}
 e.respondWith(caches.match(r).then(x=>x||fetch(r)))});
