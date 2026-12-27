// Голос: распознавание слов (браузер или Claude) и запись себя для сравнения с диктором.
window.Voice=(()=>{
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,APP=/Electron|Claude/i.test(navigator.userAgent),dead={};let dict=null,L=null;
const mode=()=>(APP?['dict','sr']:['sr','dict']).find(m=>!dead[m]&&(m==='sr'?SR:dict))||null;
// listen(live) -> {alts:[тексты]} или {err}
function listen(live){if(L)L.stop();const m=mode();if(!m)return Promise.resolve({err:'none'});
 return new Promise(res=>{let fin='',part='',alts=[],done=false,er='';const l=L={stop(){if(l.st)return;l.st=1;if(m==='sr'){try{r.stop()}catch{}setTimeout(end,2500)}else dict.stop().catch(()=>{}).then(()=>setTimeout(end,400))},part(t){part=t;live(fin+t)},fin(t){fin+=t;part='';live(fin)},end:()=>end()};let r;
  const lim=setTimeout(()=>l.stop(),15000);
  function end(){if(done)return;done=true;clearTimeout(lim);if(L===l)L=null;if(er)return res({err:er});const t=(fin+part).trim();res(t?{alts:[...new Set([t,...alts])]}:{err:'empty'})}
  if(m==='sr'){r=new SR();r.lang='zh-CN';r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
   r.onresult=e=>{part='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal){const pre=fin;alts.push(...[...x].map(a=>pre+a.transcript));fin+=x[0].transcript}else part+=x[0].transcript}live(fin+part)};
   r.onerror=e=>{if(/not-allowed|service|network|language/.test(e.error)){er=e.error;if(dict||!/allowed/.test(e.error))dead.sr=1}else if(e.error==='audio-capture')er='mic'};r.onend=end;try{r.start()}catch{er='start';end()}}
  else dict.start().catch(e=>{er=e?.code||'start';dead.dict=1;end()})})}
// Нажатие по микрофону без распознавания: просто записать себя
let rec=null;
async function record(ms=5000){if(rec){rec.stop();return null}const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}});
 return new Promise((ok,no)=>{const ch=[],R=rec=new MediaRecorder(st);R.ondataavailable=e=>ch.push(e.data);R.onstop=()=>{rec=null;st.getTracks().forEach(t=>t.stop());ok(new Blob(ch,{type:R.mimeType}))};R.onerror=no;R.start();setTimeout(()=>rec===R&&R.state==='recording'&&R.stop(),ms)})}
async function tone(blob,want,ref,cut){const ac=new(window.AudioContext||window.webkitAudioContext)(),pcm=async b=>{const a=await ac.decodeAudioData(await b.arrayBuffer());return{x:a.getChannelData(0),sr:a.sampleRate}};try{const a=await pcm(blob),r=ref&&cut&&cut.length===want.length?{...await pcm(ref),cut}:null;return analyseTones(a.x,a.sr,want,r)}finally{ac.close()}}
function useDict(d){dict=d;d.onPartial(({text})=>L?.part(text));d.onFinal(({text})=>L?.fin(text));d.onState(({state,reason})=>{if(state==='idle'&&reason&&L&&!L.st)L.end()})}
let pp=null;const py=()=>pp??=new Promise(r=>{const s=document.createElement('script');s.src='pinyin-pro.js'+APPV;s.onload=()=>r(window.pinyinPro||null);s.onerror=()=>{pp=null;r(null)};document.head.append(s)});
return{listen,stop:()=>L?.stop(),get on(){return!!L},get ok(){return!!mode()},canRec:()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder),record,get rec(){return!!rec},tone,useDict,py}})();
