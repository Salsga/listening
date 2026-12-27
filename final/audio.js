// Звук. F.A[текст без знаков] = [[файл, начало, длина], …]. Нужный отрывок берём сразу, файлы целиком догружаем в фоне.
window.Snd=(()=>{
const el=new Audio(),pack={},urls={},key=t=>t.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g,'');let tok=0,open=false,stop_=null;
el.preload='auto';el.setAttribute('playsinline','');
// iPhone разрешает звук только после нажатия: пока не прозвучала первая запись, каждое нажатие включает 0,05 с тишины
const SIL=(()=>{const n=400,b=new Uint8Array(44+n).fill(128),v=new DataView(b.buffer),s=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt());s(0,'RIFF');v.setUint32(4,36+n,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);s(36,'data');v.setUint32(40,n,true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))})();
const mode=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}};
addEventListener('pointerup',()=>{if(open||!el.paused)return;mode('playback');el.src=SIL;el.play().catch(()=>{})},{capture:true});
const src=n=>`a/${n}.mp3?v=${VER}`,wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(n,h){for(let k=0;;k++)try{const r=await fetch(src(n),h);if(!r.ok)throw Error(r.status);return[r.status,await r.arrayBuffer()]}catch(e){if(k>1)throw e;await wait(400*(k+1))}}
const load=n=>pack[n]??=get(n).then(x=>pack[n]=x[1]).catch(e=>{delete pack[n];throw e});
async function clip([n,a,l]){if(pack[n] instanceof ArrayBuffer)return pack[n].slice(a,a+l);
 if(window.caches&&await caches.match(src(n)).catch(()=>0))return(await load(n)).slice(a,a+l);
 const[st,b]=await get(n,{headers:{Range:`bytes=${a}-${a+l-1}`}});if(st===206&&b.byteLength===l)return b;if(b.byteLength>=a+l){pack[n]=b;return b.slice(a,a+l)}return(await load(n)).slice(a,a+l)}
const url=c=>urls[c]??=clip(c).then(b=>URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))).catch(e=>{delete urls[c];throw e});
const parts=t=>{const k=key(t);if(F.A[k])return F.A[k];const p=(t.match(/[^。！？]+/g)||[]).map(key).filter(Boolean);return p.length&&p.every(x=>F.A[x])?p.flatMap(x=>F.A[x]):null};
const hush=()=>{tok++;if(el.src!==SIL)el.pause();stop_?.();stop_=null};
// -> 'ok' доиграло, 'cut' прервано, 'none' записи нет, 'net' не загрузилось, 'tap' браузер ждёт нажатия
async function play(t,rate=1){hush();const n=tok,P=(Array.isArray(t)?t:[t]).map(parts);if(P.some(p=>!p))return'none';const L=P.flat(),U=L.map(url);U.forEach(u=>u.catch(()=>{}));
 for(let i=0;i<U.length;i++){let s;try{s=await U[i]}catch{return n===tok?'net':'cut'}if(n!==tok)return'cut';el.src=s;el.defaultPlaybackRate=el.playbackRate=rate;el.preservesPitch=el.webkitPreservesPitch=true;
  const end=new Promise(r=>{stop_=()=>r('cut');el.onended=()=>r('ok');el.onerror=()=>r('net')});try{await el.play();open=true}catch(e){if(n!==tok)return'cut';return e.name==='NotAllowedError'?'tap':'net'}
  const r=await end;if(n!==tok)return'cut';if(r!=='ok')return r;if(i<U.length-1){await wait(260/rate);if(n!==tok)return'cut'}}return'ok'}
return{play,mode,stop:hush,has:t=>!!parts(t),warm:t=>parts(t)?.forEach(c=>url(c).catch(()=>{})),load,src,unv:t=>F.U.includes(key(t))}})();
