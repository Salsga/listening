// Работа без интернета, только для раздела basic/. Код берётся из сети, если она есть; звук и модели из кэша.
const C='basic-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','app.js','data.js','zi.js','hanzi-writer.min.js','pics.js','grade.js','store.js','ocr.js','photo.js','write.js','aud.js','say.js','imgs.js','f/manrope-latin.woff2','f/manrope-cyrillic.woff2',...[13,14,15,16,17,18,19,20,21,22,23].map(n=>'s'+n+'.json')])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('basic-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;const big=/\/(a|ocr|f)\//.test(u.pathname);
e.respondWith((async()=>{const c=await caches.open(C),h=big&&await c.match(r);if(h)return h;try{const x=await fetch(r);if(x.ok)c.put(r,x.clone()).catch(()=>{});return x}catch(err){const o=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'&&await c.match('./'));if(o)return o;throw err}})())});
