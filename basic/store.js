// Прогресс: браузер плюс, на claude.ai, личная база владельца. Фото лежат только в этом браузере.
const Store=(()=>{
const K='bc1',blank=()=>({st:{},lh:{},w:{},k:{},mat:{},np:null,runs:{},done:[],t:0});let S=blank(),db=null,col=null,tm=0,dirty=false,busy=false;
const fix=o=>Object.assign(blank(),o&&typeof o==='object'?o:{});
try{S=fix(JSON.parse(localStorage[K]||'{}'))}catch{}
const cbs=[];
const push=async()=>{if(!col||busy)return;busy=true;while(dirty){dirty=false;try{await db.doc(col+'/main').set({j:JSON.stringify(S),t:S.t})}catch(e){console.warn('db',e&&e.code);dirty=true;break}}busy=false};
const save=()=>{S.t=Date.now();if(S.done.length>40)S.done=S.done.slice(-40);dirty=true;try{localStorage[K]=JSON.stringify(S)}catch{}clearTimeout(tm);tm=setTimeout(push,900)};
// слияние двух копий: по каждому заданию берётся более свежая запись
const merge=(a,b)=>{const o=blank();for(const k of['st','w','runs','k','mat']){for(const[i,x]of Object.entries(a[k]||{}))o[k][i]=x;for(const[i,x]of Object.entries(b[k]||{}))if(!o[k][i]||(x.t||0)>(o[k][i].t||0))o[k][i]=x}
const nw=(a.t||0)>=(b.t||0)?a:b;o.lh=nw.lh||{};o.np=nw.np||a.np||b.np||null;const m={};for(const x of[...(a.done||[]),...(b.done||[])])m[x.t]=x;o.done=Object.values(m).sort((x,y)=>x.t-y.t);for(const d of o.done)if(o.runs[d.v]&&(o.runs[d.v].t||0)<=d.t)delete o.runs[d.v];o.t=Math.max(a.t||0,b.t||0);return o};
const init=async()=>{if(!window.claude)return;try{db=await claude.use('db');const u=await claude.use('user');if(!db||!u)return;const id=await u.id();if(!id)return;const c='data/users/'+id;const s=await db.doc(c+'/main').get();if(s.exists){const r=fix(JSON.parse(s.data().j));const before=JSON.stringify(S);S=merge(S,r);try{localStorage[K]=JSON.stringify(S)}catch{}if(JSON.stringify(S)!==before)cbs.forEach(f=>f())}else if(s.metadata&&s.metadata.fromCache)return;col=c;if(S.t){dirty=true;push()}}catch(e){console.warn('db',e)}};
addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)push()});
// фото
let idb;const open=()=>idb||(idb=new Promise((ok,no)=>{const r=indexedDB.open('bc-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));const mem={};
const ph={put:async(k,b)=>{mem[k]=b;try{const d=await open();const buf=await b.arrayBuffer();await new Promise((ok,no)=>{const t=d.transaction('p','readwrite');t.objectStore('p').put({b:buf,m:b.type},k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}catch(e){console.warn('photo',e)}},
get:async k=>{if(mem[k])return mem[k];try{const d=await open();const r=await new Promise((ok,no)=>{const q=d.transaction('p').objectStore('p').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});return r?mem[k]=new Blob([r.b],{type:r.m}):null}catch{return null}},
del:async k=>{delete mem[k];try{const d=await open();d.transaction('p','readwrite').objectStore('p').delete(k)}catch{}}};
return{get S(){return S},save,init,on:f=>cbs.push(f),ph,load:t=>{const o=fix(JSON.parse(t));if(!Object.keys(o.st).length&&!o.done.length&&!Object.keys(o.w).length&&!Object.keys(o.k).length&&!Object.keys(o.mat).length)throw Error('empty');S=merge(S,o);save()}}})();
