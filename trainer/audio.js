// Звук: AUDIO[текст]=[номер файла, начало, длина]. Если записи нет, читает голос устройства.
window.Sound=(()=>{
const el=new Audio();el.preload='auto';const packs={},urls={};let tok=0,open=false;
const sil='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
addEventListener('pointerdown',()=>{if(open)return;open=true;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}if(!el.src){el.src=sil;el.play().catch(()=>{})}},{capture:true});
const pack=n=>packs[n]??=(async()=>{for(let k=0;;k++)try{const r=await fetch(`a/p${n}.mp3${window.APPV}`);if(!r.ok)throw Error(r.status);return await r.arrayBuffer()}catch(e){if(k>1){delete packs[n];throw e}await new Promise(r=>setTimeout(r,500*(k+1)))}})();
async function url(k){const a=AUDIO[k];return urls[k]??=URL.createObjectURL(new Blob([(await pack(a[0])).slice(a[1],a[1]+a[2])],{type:'audio/mpeg'}))}
function device(t,rate){return new Promise((ok,no)=>{const s=window.speechSynthesis;if(!s)return no(Error('нет голоса'));const v=s.getVoices().find(v=>/^zh[-_]?(CN|Hans)/i.test(v.lang));if(!v)return no(Error('нет китайского голоса'));s.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=rate*.9;u.onend=ok;u.onerror=no;s.speak(u)})}
const key=t=>AUDIO[t]?t:null;
async function play(t,rate=1){const n=++tok;el.pause();const k=key(t);
 if(k)try{const u=await url(k);if(n!==tok)return;el.src=u;el.defaultPlaybackRate=el.playbackRate=rate;el.preservesPitch=true;await el.play();await new Promise(r=>{el.onended=r;el.onpause=r;el.onerror=r});return}catch(e){if(n!==tok||e.name==='AbortError')return;if(e.name==='NotAllowedError')throw Error('Нажми на кнопку звука ещё раз.')}
 if(t.startsWith('s:'))throw Error('Звук не загрузился. Проверь интернет.');
 try{await device(t,rate)}catch{if(n===tok)throw Error('Звук не загрузился. Проверь интернет и попробуй ещё раз.')}}
const has=t=>!!key(t);
return{play,has,warm:t=>{const a=AUDIO[t];if(a)pack(a[0]).catch(()=>{})},stop(){tok++;el.pause()}}})();
