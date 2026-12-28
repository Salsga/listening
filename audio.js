// Звук: каждая запись это отрезок байтов внутри a/<набор>.mp3 (оригинальное аудио учебника).
// Основной способ: <audio>. Если он не запустился, тот же отрезок играет Web Audio.
const Sound=(()=>{
const el=new Audio();el.preload='auto';el.preservesPitch=true;
let ctx=null,src=null,engine='',tok=0,unlocked=false,cur=null,prefer='',lastErr='';
const M=id=>DATA.clips[id]||window.QA?.[id];const packs={},bufs={},urls={},pend={};
const wav=()=>{const n=800,b=new Uint8Array(44+n),d=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt());w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);b.fill(128,44);return'data:audio/wav;base64,'+btoa(String.fromCharCode(...b))};
const SIL=wav();
// Вызывать внутри нажатия: Safari и Chrome разрешают звук только после действия человека.
function unlock(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 try{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch{}
 if(!unlocked&&!cur){el.src=SIL;const p=el.play();p&&p.then(()=>{unlocked=true}).catch(()=>{})}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const limit=(p,ms,m)=>Promise.race([p,wait(ms).then(()=>{throw Error(m)})]);
async function get(url,range){const a=new AbortController(),t=setTimeout(()=>a.abort(),25000);try{const r=await fetch(url,{headers:range?{Range:range}:{},signal:a.signal});if(!r.ok)throw Error('HTTP '+r.status);return[r.status,await r.arrayBuffer()]}finally{clearTimeout(t)}}
function load(id){if(bufs[id])return Promise.resolve(bufs[id]);return pend[id]??=(async()=>{const[o,n,f]=M(id).a,url='a/'+f+'.mp3';let e;
 for(let k=0;k<3;k++){try{if(packs[f])return bufs[id]=packs[f].slice(o,o+n);const[s,b]=await get(url,`bytes=${o}-${o+n-1}`);
   if(s===206&&b.byteLength===n)return bufs[id]=b;if(b.byteLength>=o+n){packs[f]=b;return bufs[id]=b.slice(o,o+n)}
   const[,w]=await get(url);if(w.byteLength<o+n)throw Error('файл неполный');packs[f]=w;return bufs[id]=w.slice(o,o+n)}catch(x){e=x;if(k<2)await wait(400*(k+1)**2)}}
 throw Error('загрузка: '+(e?.message||e))})().finally(()=>delete pend[id])}
const pos=()=>!cur?0:engine==='ctx'?(src?Math.min(cur.dur,cur.from+(ctx.currentTime-cur.t0)*cur.rate):cur.from):el.currentTime;
const emit=s=>{if(cur){cur.state=s;if(!(cur.quiet&&s==='paused'))cur.on?.(s,pos(),cur.dur)}};
function halt(){try{if(src){src.onended=null;src.stop();src=null}}catch{}el.onended=el.onerror=null;el.pause()}
function stop(){tok++;halt();const c=cur;cur=null;c?.end(false)}
async function byEl(id,t){const u=urls[id]??=URL.createObjectURL(new Blob([bufs[id]],{type:'audio/mpeg'}));el.src=u;el.defaultPlaybackRate=el.playbackRate=cur.rate;if(cur.from)el.currentTime=cur.from;
 await limit(el.play(),5000,'плеер не ответил');if(t!==tok)return;const s=el.currentTime;for(let i=0;i<25;i++){await wait(80);if(t!==tok||cur?.state==='paused'||el.ended||el.currentTime>s)return}throw Error('звук не идёт')}
async function byCtx(id,t){if(!ctx)throw Error('нет Web Audio');if(ctx.state!=='running')await limit(ctx.resume(),1500,'браузер ждёт нажатия');cur.buf??=await new Promise((a,b)=>{const p=ctx.decodeAudioData(bufs[id].slice(0),a,b);p?.catch?.(b)});if(t!==tok)return;cur.dur=cur.buf.duration;startCtx(t)}
function startCtx(t){src=ctx.createBufferSource();src.buffer=cur.buf;src.playbackRate.value=cur.rate;src.connect(ctx.destination);cur.t0=ctx.currentTime;src.onended=()=>{if(t===tok&&src)fin(t)};src.start(0,cur.from)}
function fin(t){if(t!==tok||!cur)return;const c=cur;c.on?.('ended',c.dur,c.dur);tok++;halt();cur=null;c.end(true)}
// true: доиграла до конца, false: остановлена. Ошибка: не удалось загрузить или запустить.
async function play(id,{rate=1,from=0,to=0,loop=false,on}={}){stop();const t=++tok;let end;const done=new Promise(r=>end=r);cur={id,rate,from,to,a:from,loop,on,end,dur:M(id).s,state:''};emit('loading');
 try{await load(id);if(t!==tok)return false;let e;const order=prefer==='ctx'?['ctx','el']:['el','ctx'];
  for(const k of order){engine=k;try{if(k==='el'){el.onended=()=>fin(t);await byEl(id,t)}else await byCtx(id,t);if(t!==tok)return done;prefer=k;e=null;break}catch(x){if(t!==tok)return done;halt();lastErr+=(lastErr?'; ':'')+k+': '+(x.name&&x.name!=='Error'?x.name+' ':'')+x.message;e=x}}
  if(e)throw e;if(cur.state!=='paused')emit('playing')}catch(x){if(t===tok){const c=cur;halt();cur=null;tok++;c?.on?.('error',0,c.dur)}lastErr=lastErr||x.message;throw x}
 const iv=setInterval(()=>{if(t!==tok)return clearInterval(iv);if(cur.state==='playing'){const p=pos();if(cur.to&&p>=cur.to){if(cur.loop){if(!cur.gap){cur.gap=1;const c=cur;c.quiet=1;setTimeout(()=>{if(cur===c){c.gap=0;seek(c.a);if(c.hold){c.hold=0;resume()}}},450);pause();c.quiet=0;c.hold=1}return}return fin(t)}cur.on?.('playing',p,cur.dur)}if(engine==='el'&&cur.state==='playing'&&(el.ended||(el.paused&&el.currentTime>=cur.dur-.3)))fin(t)},to?40:120);
 return done}
function setRate(v){if(!cur)return;if(engine==='ctx'){const p=pos(),on=!!src;if(src){src.onended=null;src.stop();src=null}cur.rate=v;cur.from=p;if(on)startCtx(tok)}else{cur.rate=v;el.defaultPlaybackRate=el.playbackRate=v}}
function pause(){if(cur?.hold){cur.hold=0;return emit('paused')}if(!cur||cur.state!=='playing')return;const p=pos();if(engine==='ctx'){src.onended=null;src.stop();src=null;cur.from=p}else el.pause();emit('paused')}
function resume(){if(!cur||cur.state!=='paused')return;if(engine==='ctx')startCtx(tok);else el.play().catch(()=>{});emit('playing')}
function seek(p){if(!cur)return;p=Math.max(0,Math.min(cur.dur-.05,p));if(engine==='ctx'){const on=!!src;if(src){src.onended=null;src.stop();src=null}cur.from=p;if(on)startCtx(tok)}else el.currentTime=p;cur.on?.(cur.state,p,cur.dur)}
return{unlock,load,play,stop,pause,resume,seek,setRate,get loop(){return!!cur?.loop},get from(){return cur?.a||0},get id(){return cur?.id},get state(){return cur?(cur.hold?'playing':cur.state):''},get engine(){return engine},get error(){return lastErr},clear(){lastErr=''},set prefer(v){prefer=v},el}})();
