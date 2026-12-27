// Звук: AUDIO[текст]=[номер файла, начало, длина]. Если записи нет, читает голос устройства.
window.Sound=(()=>{
const el=new Audio();el.preload='auto';const packs={},urls={};let tok=0,open=false;
const sil='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
addEventListener('pointerdown',()=>{if(open)return;open=true;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}if(!el.src){el.src=sil;el.play().catch(()=>{})}},{capture:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(n,h){for(let k=0;;k++)try{const r=await fetch(`a/p${n}.mp3${window.APPV}`,h);if(!r.ok)throw Error(r.status);return[r.status,await r.arrayBuffer()]}catch(e){if(k>1)throw e;await wait(500*(k+1))}}
const pack=n=>packs[n]??=get(n).then(x=>x[1]).catch(e=>{delete packs[n];throw e});
// Сервер, который отдаёт часть файла (GitHub Pages), присылает только нужную запись, около 8 КБ. Иначе файл грузится целиком.
let whole=false;
async function clip([n,from,len]){if(packs[n]||whole)return(await pack(n)).slice(from,from+len);
 const[st,b]=await get(n,{headers:{Range:`bytes=${from}-${from+len-1}`}});if(st===206&&b.byteLength===len)return b;
 whole=true;if(st===200&&b.byteLength>=from+len){packs[n]??=Promise.resolve(b);return b.slice(from,from+len)}return(await pack(n)).slice(from,from+len)}
const url=k=>urls[k]??=clip(AUDIO[k]).then(b=>URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))).catch(e=>{delete urls[k];throw e});
function device(t,rate){return new Promise((ok,no)=>{const s=window.speechSynthesis;if(!s)return no(Error('нет голоса'));const v=s.getVoices().find(v=>/^zh[-_]?(CN|Hans)/i.test(v.lang));if(!v)return no(Error('нет китайского голоса'));s.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=rate*.9;u.onend=ok;u.onerror=no;s.speak(u)})}
const key=t=>AUDIO[t]?t:null;
async function play(t,rate=1){const n=++tok;el.pause();const k=key(t);
 if(k)try{const u=await url(k);if(n!==tok)return;el.src=u;el.defaultPlaybackRate=el.playbackRate=rate;el.preservesPitch=true;await el.play();await new Promise(r=>{el.onended=r;el.onpause=r;el.onerror=r});return}catch(e){if(n!==tok||e.name==='AbortError')return;if(e.name==='NotAllowedError')throw Error('Нажми на кнопку звука ещё раз.')}
 if(t.startsWith('s:'))throw Error('Звук не загрузился. Проверь интернет.');
 try{await device(t,rate)}catch{if(n===tok)throw Error('Звук не загрузился. Проверь интернет и попробуй ещё раз.')}}
const has=t=>!!key(t);
const blob=async k=>key(k)?new Blob([await clip(AUDIO[k])],{type:'audio/mpeg'}):null;
return{play,has,blob,warm:t=>{if(key(t))url(t).catch(()=>{})},stop(){tok++;el.pause()}}})();
