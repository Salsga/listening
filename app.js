{
const C=DATA.clips,PY=DATA.py,GL=DATA.gl,$=(s,e=document)=>e.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),now=()=>Date.now(),TEN=6e5,L='ABCDEF';
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const VAR=DATA.variants,byV=Object.fromEntries(VAR.map(v=>[v.id,v]));
const vnum=v=>v.id[0]==='a'?23+ +v.id.slice(1):+v.id.slice(1);
const vname=v=>v.id==='mix'?'Случайный вариант':'Вариант '+vnum(v);
// ---------- items: "clip#type+index"
const it=id=>{const [c,t]=id.split('#');return{id,c,k:t[0],i:+t.slice(1)||0,cl:C[c]}};
const wt=id=>it(id).k==='q'?2:1;
const TYPES={p:'Картинки',t:'Верно или неверно',s:'Вопрос к предложению',d:'Вопрос к диалогу',w:'Услышанное слово',b:'Пропуски',y:'Тоны',v:'Новые слова'},PNUM={p:1,t:2,s:3,d:4,w:5,b:7};
const typ=id=>{const x=it(id);return x.k==='q'?(x.cl.k==='S'?'s':'d'):x.k};
const PARTS={p1:{n:1,zh:'听录音，选择图片',ru:'Прослушай записи и выбери картинку к каждой.',pt:10,o:'по 1 баллу'},p2:{n:2,zh:'听下列短文或对话，判断正误',ru:'Прослушай тексты и диалоги. Реши, верно ли каждое утверждение.',pt:20,o:'по 1 баллу'},p3:{n:3,zh:'听句子，选择正确答案',ru:'Прослушай предложения и выбери правильный ответ. Варианты в записи не читают, просмотри их заранее.',pt:20,o:'по 2 балла'},p4:{n:4,zh:'听下列对话，选择正确答案',ru:'Прослушай диалоги и выбери правильный ответ.',pt:20,o:'по 2 балла'},p5:{n:5,zh:'选出你在句中听到的词语',ru:'Выбери слово, которое прозвучало в предложении.',pt:10,o:'по 1 баллу'},p7:{n:7,zh:'听后填空',ru:'Прослушай и заполни пропуски. Числа и время можно писать цифрами.',pt:10,o:'по 1 баллу'},rep:{n:0,zh:'复习',ru:'Повторение твоих прошлых ошибок. В баллы варианта не входит.',pt:0,o:'без баллов'}};
const ORDER=['p1','p2','p3','p4','p5','p7'];
// Как в образце преподавателя: в заданиях 1–5 лишняя картинка всегда D
const spareD=g=>{const a=g.pics.filter(e=>g.c.some(c=>C[c].p===e)),x=g.pics.filter(e=>!a.includes(e));return x.length===1?[...a.slice(0,3),x[0],...a.slice(3)]:g.pics};
const tracksOf=(v,p)=>p==='p1'?v.p1.flatMap((g,gi)=>{const pics=gi?g.pics:spareD(g);return g.c.map(c=>({c,g:gi,pics,it:[c+'#p']}))}):p==='p2'?v.p2.map(t=>({c:t.c,it:t.s.map(i=>t.c+'#t'+i)})):p==='p5'?v.p5.map(c=>({c,it:[c+'#w']})):p==='p7'?v.p7.map(t=>({c:t.c,it:t.b.map(i=>t.c+'#b'+i)})):v[p].map(([c,i])=>({c,it:[c+'#q'+i]}));
const itemsOf=v=>v._i??=ORDER.flatMap(p=>tracksOf(v,p).flatMap(t=>t.it));
const setItems=s=>s.i.map(i=>i.includes('#')?i:i+(s.t==='ton'?'#y':'#v'));
const pos0=id=>it(id).cl.b[it(id).i][1];
// Часть 7: в одном тексте 10 пропусков, как на экзамене. Если в записи их больше, берутся наименее освоенные.
const group=ids=>{const m0=new Map();for(const id of ids){const x=it(id),k=/[tb]/.test(x.k)?x.c+x.k:id;m0.has(k)?m0.get(k).it.push(id):m0.set(k,{c:x.c,it:[id],...(x.k==='p'?{pics:shuf([x.cl.p,...x.cl.px])}:{})})}for(const t of m0.values())if(it(t.it[0]).k==='b'){if(t.it.length>10)t.it=[...t.it].sort((a,b)=>m(a)-m(b)).slice(0,10);t.it.sort((a,b)=>pos0(a)-pos0(b))}return[...m0.values()]};
const ALL=[...new Set(VAR.flatMap(itemsOf))];
// ---------- progress
let G={},V={},CFG={},ST={},HI=[],WD={},db=null,store='Подключаю сохранение…',R=null,view='home';
const LS='listening-v1',dirty=new Set();
const local=()=>{try{localStorage.setItem(LS,JSON.stringify({G,V,CFG,ST,HI,WD}))}catch{}};
const run=()=>{if(R)R.at=now();try{localStorage.setItem(LS+'-run',R&&!R.done?JSON.stringify(R):'')}catch{}};
const chain={},put=(p,v)=>{if(!db)return;v=JSON.parse(JSON.stringify(v));chain[p]=(chain[p]||Promise.resolve()).then(()=>db.doc(p).set(v)).catch(()=>toast('Ответы сохранены только на этом устройстве. Проверь интернет.'))};
const les=id=>id.split('-')[0];
const flush=()=>{local();for(const l of dirty){const o={};for(const k in G)if(les(k)===l)o[k]=G[k];put('lesson'+l,{items:o,at:now()})}dirty.clear()};
const m=id=>G[id]?.m||0,isDue=id=>G[id]&&G[id].m<80;
const due=()=>Object.keys(G).filter(id=>isDue(id)&&ESET.has(id)).sort((a,b)=>G[a].m-G[b].m||G[a].at-G[b].at);
function rec(id,s,o={}){const g=G[id]??={m:0,n:0,s:0,e:0},t=now();const soon=g.la!=null&&g.la<1&&t-g.at<TEN;g.n++;
 if(o.hint&&s){g.m=Math.min(25,s*25);g.s=0;g.la=.25}
 else if(s===1){if(soon){g.m=60;g.s=0;}else{if(!g.ok||t-g.ok>TEN)g.s++;g.m=g.s>=2&&!o.study?100:Math.max(80,g.m===100?100:0)}g.ok=t;g.la=1}
 else{g.m=s?50:0;g.s=0;g.e++;g.la=s}
 g.at=t;dirty.add(les(id))}
const pctOf=ids=>{let a=0,b=0;for(const i of ids){a+=wt(i)*m(i);b+=wt(i)}return b?a/b:0};
const pct=v=>{const x=pctOf(itemsOf(v));return x>=100?100:Math.min(99,Math.round(x))};
const cls=x=>x>=100?'s100':x>=80?'s80':x>=50?'s50':x>=25?'s25':'s0';
// ---------- audio: см. audio.js
const load=c=>Sound.load(c).catch(()=>{});
const IC={play:'<path d="M4 2l13 8-13 8z"/>',pause:'<path d="M4 2h4v16H4zM12 2h4v16h-4z"/>',wait:'<path d="M10 2a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5z"/>'};
const svg=k=>`<svg viewBox="0 0 20 20" aria-hidden="true" class="${k}">${IC[k]}</svg>`;
const tt=x=>`${x/60|0}:${String(Math.floor(x%60)).padStart(2,'0')}`;
const RATES=[.75,1,1.25],rl=x=>String(x).replace('.',',')+'×';
const bars=c=>{const w=window.WAVE?.[c]||'8'.repeat(60);let d='';for(let i=0;i<w.length;i++){const h=Math.max(.9,parseInt(w[i],36)/35*21);d+=`M${i*4+2} ${24-h}V${24+h}`}return d};
const wave=c=>{const d=bars(c),s=k=>`<svg class="${k}" viewBox="0 0 240 48" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;return s('w0')+s('w1')};
const player=c=>`<div class="pl" data-c="${c}"><button class="pp" data-pp="${c}" aria-label="Слушать запись">${svg('play')}</button><div class="pm"><div class="wv">${wave(c)}<input type="range" class="sk" min="0" max="${C[c].s}" step="0.1" value="0" aria-label="Перемотка"></div><div class="pt"><span class="ps">Слушать</span><span class="tm">0:00 / ${tt(C[c].s)}</span></div></div><div class="pc"><button data-rp aria-label="Слушать сначала">↺<span> Сначала</span></button><button data-sk="-3" aria-label="Назад на 3 секунды">−3 с</button><button data-sk="3" aria-label="Вперёд на 3 секунды">+3 с</button><div class="rs" role="group" aria-label="Скорость">${RATES.map(x=>`<button data-rt="${x}" aria-pressed="${x===rate}">${rl(x)}</button>`).join('')}</div></div></div>`;
let rate=1;
const fill=(e,p,d)=>$('.wv',e)?.style.setProperty('--p',Math.min(100,p/d*100)+'%');
const paint=c=>(st,p,d)=>{follow(c,st,p);document.querySelectorAll(`.pl[data-c="${c}"]`).forEach(e=>{const b=$('.pp',e),on=st==='playing',k=st==='loading'?'wait':on?'pause':'play';e.classList.toggle('on',on);if(b.dataset.k!==k){b.dataset.k=k;b.innerHTML=svg(k);b.setAttribute('aria-label',on?'Пауза':'Слушать запись')}const sk=$('.sk',e);if(sk!==document.activeElement||st!=='paused')sk.value=st==='ended'?0:p;sk.max=d;fill(e,st==='ended'?0:p,d);$('.tm',e).textContent=tt(st==='ended'?0:p)+' / '+tt(d);$('.ps',e).textContent={loading:'Загружаю…',playing:'Звучит',paused:'Пауза',ended:'Послушать ещё раз',error:'Не удалось включить'}[st]})};
// Подсветка звучащего предложения в расшифровке
const follow=(c,st,p)=>document.querySelectorAll(`.txt[data-c="${c}"] .ln`).forEach(e=>{const on=(st==='playing'||st==='paused')&&p>=+e.dataset.a&&p<+e.dataset.b;e.classList.toggle('cur',on);$('.sl',e)?.classList.toggle('on',on&&st==='playing'&&!!Sound.loop)});
const piece=(c,a,b,loop)=>{Sound.clear();Sound.play(c,{rate,from:a,to:b,loop,on:paint(c)}).catch(()=>noSound())};
const toggle=(c,from=0)=>{if(Sound.id===c){if(Sound.state==='playing')return Sound.pause();if(Sound.state==='paused')return Sound.resume();if(Sound.state==='loading')return}Sound.clear();Sound.play(c,{rate,from,on:paint(c)}).then(ok=>{const b=ok&&document.querySelector('.tk:not(.rv) [data-qa]');if(b&&it(b.dataset.qa).c===c)setTimeout(()=>{if(b.isConnected&&!Sound.id)playQ(b.dataset.qa)},500)}).catch(()=>noSound())};
const playQ=id=>{Sound.clear();document.querySelectorAll(`[data-qa="${id}"]`).forEach(b=>b.classList.add('on'));return Sound.play(id,{rate}).catch(()=>noSound()).finally(()=>document.querySelectorAll('[data-qa]').forEach(b=>b.classList.remove('on')))};
const noSound=()=>toast('Звук не включился: '+(Sound.error||'неизвестная ошибка')+'. Нажми ещё раз. Если не поможет, открой «Нет звука?» на главной.',9000);
// ---------- text helpers
const HZ=/[\u4e00-\u9fff]/;
const words=s=>esc(s);
const markz=(s,evs)=>{const r=[];for(const e of evs.filter(Boolean)){const i=s.indexOf(e);if(i>=0)r.push([i,i+e.length])}r.sort((a,b)=>a[0]-b[0]);let h='',p=0;for(const[a,b]of r){if(a<p)continue;h+=words(s.slice(p,a))+'<mark>'+words(s.slice(a,b))+'</mark>';p=b}return h+words(s.slice(p))};
const lines=z=>z.split(/(?=[MF]:)/).map(x=>{const k=x.match(/^([MF]):/);return{w:k?(k[1]==='M'?'男':'女'):'',t:x.replace(/^[MF]:/,'').trim()}}).filter(x=>x.t);
const evid=(cl,ids)=>ids.flatMap(id=>{const x=it(id);if(x.k==='q')return cl.q[x.i][3].split('……');if(x.k==='t')return cl.t[x.i][2].split('……');if(x.k==='w')return[cl.w[0]];if(x.k==='b')return[cl.b[x.i][0]];return[]}).flatMap(e=>e.split(/(?<=[。？！，])/).length>1&&!cl.z.includes(e)?e.split(/(?<=[。？！])/):[e]);
const STAT={1:['ok','Проверено автоматически','Текст получен распознаванием: две или больше независимых программ дали одно и то же. С печатным учебником он не сверен, потому что учебника у приложения нет.'],2:['pa','Требует проверки','Программы распознавания расходятся. Спорное место отмечено волнистой линией, не заучивай его без проверки.'],3:['no','Не удалось достоверно распознать','Этот фрагмент лучше проверить на слух или по учебнику.']};
const spk=w=>({M:'男',F:'女',F1:'女1',F2:'女2'})[w]||'';
const doubt=(h,z,ds)=>{if(!ds?.length)return h;return h+`<span class="db">Спорно: ${ds.map(d=>`<span class="zh">${esc(d)}</span>`).join(', ')}</span>`};
const seg=c=>SEG[c]||{v:2,s:lines(C[c].z).map(l=>[l.w==='男'?'M':l.w==='女'?'F':'',l.t,PY[l.t]||'','',0,C[c].s])};
const useful=c=>{const q=C[c].z,o=[];for(const w of Card.split(q.replace(/[MF]:/g,'')))if([...w].length>1&&GL[w]&&PY[w]&&!o.includes(w)&&FREQ(w)<60&&!/^[А-ЯЁ]/.test(GL[w]))o.push(w);return o.sort((a,b)=>FREQ(a)-FREQ(b)).slice(0,10)};
let _f=null;const FREQ=w=>{if(!_f){_f={};for(const k in C)for(const x of new Set(Card.split(C[k].z.replace(/[MF]:/g,''))))_f[x]=(_f[x]||0)+1}return _f[w]||0};
const wbtn=(w,c)=>`<button class="wd ${WD[w]?'in':''}" data-w="${esc(w)}" data-wc="${c||''}" aria-pressed="${!!WD[w]}" aria-label="${WD[w]?'Убрать из словаря':'Добавить в словарь'}: ${esc(w)}"><span class="zh">${esc(w)}</span><span class="y">${esc(PY[w]||'')}</span><span class="ru">${esc(GL[w]||'')}</span><i aria-hidden="true">${WD[w]?'✓':'+'}</i></button>`;
const text=(cl,ids=[],c=Object.keys(C).find(k=>C[k]===cl))=>{const ev=evid(cl,ids),S=seg(c),X=CFG.tx||{},st=STAT[S.v]||STAT[2],us=useful(c);
 return`<div class="txt ${X.z===false?'hz':''} ${X.y===false?'hy':''} ${X.r===false?'hr':''}" data-c="${c}"><div class="th"><b>Расшифровка</b><span class="st ${st[0]}" title="${st[2]}">${st[1]}</span><span class="tg" role="group" aria-label="Что показывать">${[['z','汉字'],['y','pīnyīn'],['r','перевод']].map(([k,n])=>`<button data-tx="${k}" aria-pressed="${X[k]!==false}">${n}</button>`).join('')}</span></div>${S.v>1?`<p class="mut">${st[2]}</p>`:''}
${S.s.map(([w,z,y,ru,a,b,d])=>`<div class="ln" data-a="${a}" data-b="${b}"><div class="lb"><button class="sp" data-sp aria-label="Слушать предложение">${svg('play')}</button><button class="sl" data-sl aria-label="Повторять предложение">⟳</button></div><div class="lt"><div class="z zh">${spk(w)?`<b>${spk(w)}：</b>`:''}${markz(z,ev)}</div><div class="y">${esc(y)}</div>${ru?`<div class="ru">${esc(ru)}</div>`:''}${doubt('',z,d)}</div></div>`).join('')}${S.s.some(x=>x[3])?'':`<div class="ru">${esc(cl.r)}</div>`}
${us.length?`<div class="us"><b>Полезные слова</b><span class="mut">Нажми, чтобы сохранить в словарь.</span><div class="wds">${us.map(w=>wbtn(w,c)).join('')}</div></div>`:''}</div>`};
const src=c=>{const s=C[c].c;return`Урок ${les(c)}, файл HTJ3-1-${c.slice(0,c.lastIndexOf('-'))}.wav, ${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`};
const origin=id=>{const x=it(id);if(x.k!=='q')return x.k==='p'?'Картинка тренировочная':x.k==='y'||x.k==='v'?'':'Задание тренировочное, по оригинальному аудио';return['Вопрос тренировочный, по оригинальному аудио','вопрос из записи, варианты тренировочные','вопрос и варианты из записи учебника'][x.cl.q[x.i][5]]};
// Картинка сюжета: если в группе есть запись с этим ответом, берётся точное фото к этой записи
const pic=(e,l,cs=[])=>{const c=cs.find(c=>C[c].p===e&&PCLIP[c]);return`<img src="${c?PCLIP[c]:PICS[e]}" alt="Картинка ${l||''}" width="440" height="440" decoding="async">`};
const toast=(t,ms=3600)=>{const e=$('#msg');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,ms)};
// ---------- options
const optsOf=id=>{const x=it(id),c=x.cl;if(x.k==='q')return c.q[x.i][1];if(x.k==='w')return c.w;if(x.k==='y')return tones(c.y);if(x.k==='v'){const o=Object.entries(C).filter(([k,z])=>z.k==='V'&&z.r!==c.r&&(k.startsWith('19-8')===x.c.startsWith('19-8'))).map(([,z])=>z.r);return[c.r,...o.sort((a,b)=>hash(a+c.r)-hash(b+c.r)).slice(0,3)]}};
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt())%9973;return h};
const TM={a:'āáǎà',o:'ōóǒò',e:'ēéěè',i:'īíǐì',u:'ūúǔù','ü':'ǖǘǚǜ'};
function tones(y){const re=/[āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ]/g,pos=[...y.matchAll(re)].map(z=>[z.index,Object.values(TM).find(s=>s.includes(z[0]))]);const cur=pos.map(([i,s])=>s.indexOf(y[i]));const mk=t=>{const a=[...y];pos.forEach(([i,s],k)=>a[i]=s[t[k]]);return a.join('')};
 const o=[y],h=hash(y);const c=[[cur[0],(cur[1]+1+h%3)%4],[(cur[0]+1+h%3)%4,cur[1]],[cur[1],cur[0]],[(cur[0]+2)%4,(cur[1]+1)%4],[(cur[0]+3)%4,(cur[1]+3)%4]];for(const t of c){const s=mk(t);if(!o.includes(s))o.push(s);if(o.length===4)break}return o}
const right=id=>{const x=it(id);return x.k==='q'?x.cl.q[x.i][2]:x.k==='t'?x.cl.t[x.i][1]:x.k==='p'?x.cl.p:x.k==='b'?x.cl.b[x.i][0]:0};
const score=(id,a)=>{if(a==null||a==='')return{s:0,why:'empty'};const x=it(id);if(x.k==='b'){const w=x.cl.b[x.i][0];return Grade.blank(a,w,PY[w]||'',CFG.py)}return{s:a===right(id)?1:0}};
const prep=ts=>{for(const t of ts)for(const id of t.it)if('qwyv'.includes(it(id).k))(t.ord??={})[id]=shuf(optsOf(id).map((_,i)=>i));return ts};
// ---------- render tracks
// Вопрос диктора из оригинальной записи. На экзамене он только звучит, в учёбе его можно открыть текстом.
const qline=(t,id)=>{const c=it(id).cl,i=it(id).i,z=`<p class="qt zh">${esc(c.q[i][0])}</p>`;if(!QA[id])return z;const ex=R.mode==='exam';if(ex&&!t.nq)return`<p class="qt hear" data-hq="${id}">Вопрос прозвучит после записи</p>`;if(ex||t.qs)return z;return`<div class="hq"><button data-qa="${id}">${svg('play')}Вопрос</button><button class="ln2" data-qs>Показать вопрос текстом</button></div>`};
function itemHTML(t,id,n){const x=it(id),a=R.ans[id],c=x.cl,dis=t.fix?'disabled':'';
 if(x.k==='p')return`<div class="it" data-it="${id}"><div class="ab" role="group" aria-label="Картинка">${t.pics.map((e,i)=>`<button data-a="${esc(e)}" data-id="${id}" ${dis} aria-pressed="${a===e}">${L[i]}</button>`).join('')}</div></div>`;
 if(x.k==='t')return`<div class="it st1" data-it="${id}"><p class="qt zh"><i>${n}</i>${esc(c.t[x.i][0])}</p><div class="tf">${[[1,'✓','Верно'],[0,'✗','Неверно']].map(([v,k,s])=>`<button data-n="${v}" data-id="${id}" ${dis} aria-pressed="${a===v}"><b aria-hidden="true">${k}</b> ${s}</button>`).join('')}</div></div>`;
 const o=optsOf(id),q=x.k==='q'?qline(t,id):'';
 return`<div class="it" data-it="${id}">${q}<div class="ops ${o.some(s=>s.length>9)?'wide':''}">${t.ord[id].map((k,i)=>`<button class="zh" data-n="${k}" data-id="${id}" ${dis} aria-pressed="${a===k}"><i>${L[i]}</i><span>${esc(o[k])}</span></button>`).join('')}</div></div>`}
function gapHTML(t,n0){const c=C[t.c],bs=t.it.map((id,k)=>({id,n:n0+k,b:c.b[it(id).i]}));let base=0,h='';for(const l of c.z.split(/(?=[MF]:)/)){const k=l.match(/^([MF]):/);let s=l,p=0,out='';for(const b of bs){const i=b.b[1]-base;if(i<0||i>=s.length)continue;out+=esc(s.slice(p,i))+`<span class="gn"><sup>${b.n}</sup><input id="in-${b.id.replace(/\W/g,'_')}" data-id="${b.id}" value="${esc(R.ans[b.id]||'')}" ${t.fix?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Пропуск ${b.n}"></span>`;p=i+b.b[0].length}out+=esc(s.slice(p));h+=`<div>${k?out.replace(/^[MF]:/,(k[1]==='M'?'男':'女')+'：'):out}</div>`;base+=l.length}return`<div class="gap zh">${h}</div>`}
const picsHTML=(ps,cs)=>`<div class="pics">${ps.map((e,i)=>`<figure>${pic(e,L[i],cs)}<figcaption>${L[i]}</figcaption></figure>`).join('')}</div>`;
const NOD=`<p class="nod"><span class="zh">本题1～5题中，答案没有“D”。</span><span lang="zh-Latn">Běn tí yī dào wǔ tí zhōng, dá'àn méiyǒu “D”.</span> В заданиях 1–5 ответа D нет (так в образце преподавателя).</p>`;
const isGap=t=>it(t.it[0]).k==='b';
const trackBody=(t,n)=>isGap(t)?gapHTML(t,n):t.it.map((id,k)=>itemHTML(t,id,n+k)).join('');
// ---------- pages
const LESS=[...Array(13)].map((_,i)=>String(i+11));
// Задания подготовки: всё, что совпадает с шестью типами преподавателя. DATA.ex хранит исключённые задания с причиной, сами данные остаются.
// Короткий набор «Главное» (DATA.core) показывается по умолчанию, CFG.all возвращает все задания.
const EXC=DATA.ex||{},FULL=(()=>{const o=[];for(const k in C){const c=C[k],a=(t,n)=>{for(let i=0;i<n;i++)o.push(k+'#'+t+i)};a('q',c.q?.length||0);a('t',c.t?.length||0);a('b',c.b?.length||0);if(c.w)o.push(k+'#w');if(c.p)o.push(k+'#p')}return o.filter(i=>!EXC[i])})(),MAIN=(DATA.core||FULL).filter(i=>!EXC[i]);
let EVERY,ESET,CORE,byLesson;const setMode=()=>{EVERY=CFG.all?FULL:MAIN;ESET=new Set(EVERY);CORE=EVERY.filter(inEx);byLesson=EVERY.reduce((o,id)=>((o[les(id)]??=[]).push(id),o),{})};
const inEx=id=>+les(id)<=21;setMode();
const nextV=()=>VX.find(v=>!V[v.id]?.n)||VX.filter(v=>pct(v)<100).sort((a,b)=>pct(a)-pct(b))[0]||VX[0];
const VX=VAR.filter(v=>v.id[0]==='v'),VY=VAR.filter(v=>v.id[0]!=='v');
const ruOf=s=>GL[s]||DATA.tr?.[s]||'';
const pc=ids=>{const x=pctOf(ids);return x>=100?100:x>0?Math.max(1,Math.min(99,Math.floor(x))):0};
const ZHT={p:'听录音，选择图片',t:'判断正误',s:'听句子，选择正确答案',d:'听对话，选择正确答案',w:'选出你听到的词语',b:'听后填空'};
const LW={};{for(const l of ['11','12','13','14','15','16','17','18','19','20','21','22','23']){let b='',s=0;for(const k in C)if(les(k)===l&&C[k].k==='D'&&C[k].s>s&&window.WAVE?.[k]){s=C[k].s;b=k}LW[l]=b}}
const mini=(c,p)=>`<span class="wv mw" style="--p:${p}%">${wave(c)}</span>`;
const fmt=x=>String(Math.round(x*10)/10).replace('.',',');
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
const leave=()=>{Sound.stop();clearInterval(tm);skip=null;window.closeCard?.()};
const NAV={home:['Главная','M4 11.2 12 4l8 7.2V20h-5.2v-5.4H9.2V20H4z'],lessons:['Уроки','M4 5h6.5A1.5 1.5 0 0 1 12 6.5V20a2 2 0 0 0-2-1.6H4zM20 5h-6.5A1.5 1.5 0 0 0 12 6.5V20a2 2 0 0 1 2-1.6h6z'],exam:['Экзамен','M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4.2l2.6 1.8M9.5 2.5h5'],stats:['Прогресс','M4 14v-2M8 17V8M12 20V4M16 17V8M20 14v-2']};
const shell=(tab,body)=>`<header class="bar0"><a class="lg" href="#home" aria-label="Listening, главная"><svg viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8"/><path d="M7 12v4M11 8.5v11M15 6v16M19 10v8M23 12.5v3"/></svg><b>Listening</b></a><nav aria-label="Разделы">${Object.entries(NAV).map(([k,[n,d]])=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${n}</span></a>`).join('')}</nav><div class="more"><a href="#words" ${tab==='words'?'aria-current="page"':''}>Словарь</a><a href="#help" ${tab==='help'?'aria-current="page"':''}>Помощь</a></div></header><main class="pg">${body}</main>`;
const good=id=>m(id)>=80,passed=l=>byLesson[l].filter(good).length>=byLesson[l].length*.8;
const totals=()=>{let n=0,e=0,d=0;for(const id of EVERY){const g=G[id];if(g){d++;n+=g.n;e+=g.e}}return{n,e,d,p:n?Math.round((n-e)/n*100):0}};
const EXDAY=new Date(2026,11,29),daysTo=()=>Math.round((EXDAY-new Date(new Date().toDateString()))/864e5);
const byType=(ids=CORE)=>{const o={p:[],t:[],s:[],d:[],w:[],b:[]};for(const i of ids)o[typ(i)].push(i);return o};
const DAY=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'],when=t=>{const d=new Date(t),z=new Date;return(d.toDateString()===z.toDateString()?'сегодня':d.getDate()+' '+DAY[d.getMonth()])+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const hist=o=>{HI.unshift({at:now(),...o});HI=HI.slice(0,60);local();put('history',{list:HI,at:now()})};
const VOCAB=()=>Object.keys(WD).length;
function home(){leave();R=null;view='home';const op=pc(CORE),d=due().filter(inEx),sv=saved(),T=totals(),n=daysTo(),bt=byType(),lx=HI.find(h=>h.x),wk=LESS.slice(0,11).filter(l=>!passed(l)).sort((a,b)=>pc(byLesson[a])-pc(byLesson[b]))[0];
 const h=n===1?'Завтра экзамен по Listening':n===0?'Сегодня экзамен по Listening':n>1?`До экзамена ${n} ${plural(n,'день','дня','дней')}`:'Подготовка к Listening';
 app.innerHTML=shell('home',`<section class="hero"><div class="ht"><h1>${h}</h1><p>${CFG.all?`Все задания уроков 11–21, запись звучит один раз.`:`Здесь только главное: ${MAIN.length} ${plural(MAIN.length,'задание','задания','заданий')} из уроков 11–21, примерно 2 часа на всё.`}</p><div class="tools">${sv?`<button class="go" id="go">Продолжить: ${esc(runName(sv))}</button><button class="gh" id="mix0">Новый экзамен</button>`:`<button class="go" id="mix0">Пройти экзамен</button>${wk?`<button class="gh" data-l="${wk}">Открыть урок ${wk}</button>`:''}`}</div></div>
<div class="hw" role="img" aria-label="Готовность ${op}%"><div class="hp"><b>${op}<small>%</small></b><span>готовность к экзамену</span></div>${mini('21-10-1',op)}</div></section>
<button class="g7b" data-go="gaps"><i>7</i><span><b>Тренировать пропуски</b><small>Последнее задание экзамена: прослушать текст и вписать 10 слов. ${Object.keys(G7T).length} текстов из уроков 11–23</small></span><em>→</em></button>
<div class="kp"><div><b>${T.d}</b><span>${plural(T.d,'задание решено','задания решено','заданий решено')} из ${EVERY.length}</span></div><div><b>${T.n?T.p+'%':'–'}</b><span>верных ответов</span></div><div><b>${lx?fmt(lx.b):'–'}</b><span>${lx?`баллов из ${lx.mx} на последнем экзамене`:'экзамен ещё не пройден'}</span></div><button id="rep" ${d.length?'':'disabled'}><b>${d.length}</b><span>${d.length?'повторить ошибки →':'ошибок на повторение нет'}</span></button></div>
<div class="h2r"><h2>Тренировка по типам</h2><span class="mut">До 20 заданий, сначала новые и слабые</span></div><div class="ty">${Object.entries(bt).map(([k,a])=>{const p=pc(a);return`<button data-ty="${k}"><i>${PNUM[k]}</i><span class="tn"><b>${TYPES[k]}</b><span class="zh" lang="zh">${ZHT[k]}</span></span><span class="tp"><b>${p}%</b><span class="bar"><i style="width:${p}%"></i></span></span></button>`}).join('')}</div>
<div class="h2r"><h2>Уроки</h2><a class="lk" href="#lessons">Все уроки</a></div>${lgrid(LESS.slice(0,11),d)}
<footer class="ft"><a href="#words">Словарь</a><a href="#help">Помощь и источники</a><button id="shr">Поделиться</button><p class="mut" id="store">${esc(store)}</p></footer>`);scrollTo(0,0)}
const lgrid=(ls,d=due())=>`<div class="lsn">${ls.map(l=>{const p=pc(byLesson[l]),e=d.filter(i=>les(i)===l).length;return`<button data-l="${l}" class="${passed(l)?'pass':''}" aria-label="Урок ${l}, освоено ${p}%"><b>${l}</b><span class="lp">${passed(l)?'✓ ':''}${p}%</span>${mini(LW[l],p)}<small>${e?`Повторить: ${e}`:byLesson[l].some(i=>G[i])?'Начат':'Не начат'}</small></button>`}).join('')}</div>`;
const MODE=()=>`<section class="mode"><div><h2>${CFG.all?'Показаны все задания':'Показано только главное'}</h2><p class="mut">${CFG.all?`Сейчас ${FULL.length} заданий, вместе с похожими и дополнительными. Короткий набор это ${MAIN.length} заданий.`:`${MAIN.length} заданий из ${FULL.length}. Похожие задания и уроки 22–23 скрыты, но не удалены.`} Прогресс сохраняется в обоих режимах.</p></div><button id="md">${CFG.all?'Оставить только главное':'Показать все задания'}</button></section>`;
const bindMode=f=>{$('#md').onclick=()=>{CFG.all=!CFG.all;CFG.at=now();setMode();local();put('settings',CFG);f();toast(CFG.all?'Показаны все задания.':'Осталось только главное.')}};
function lessonsPage(){leave();R=null;view='lessons';const dn=LESS.slice(0,11).filter(passed).length;
 app.innerHTML=shell('lessons',`<h1>Уроки</h1><p class="lead">Пройдено ${dn} из 11. Урок считается пройденным, когда решено верно не меньше 80% его заданий.</p>${lgrid(LESS.slice(0,11))}${MODE()}${!CFG.all?'':`<h2>Дополнительно: уроки 22 и 23</h2><p class="mut">На слайде преподавателя указаны уроки 11–21, поэтому в экзамен эти два урока не попадают.</p>${lgrid(LESS.slice(11))}`}`);bindMode(lessonsPage);scrollTo(0,0)}
function helpPage(){leave();R=null;view='help';
 app.innerHTML=shell('help',`<h1>Помощь</h1><div class="hlp"><details id="ns" open><summary>Нет звука?</summary><p>Нажми кнопку: должно прозвучать слово 票 piào (билет).</p><div class="tools"><button id="snd">Проверить звук</button></div><p id="sr" class="note" hidden></p><p>Если тишина: проверь громкость и беззвучный режим телефона. В Telegram открой меню «⋯» и выбери «Открыть в браузере».</p></details>
<details><summary>Что значит «главное»</summary><p>${MAIN.length} заданий, отобранных из ${FULL.length}: только уроки 11–21 и шесть типов с фотографий. В части 4 оставлены диалоги, где вопрос и варианты взяты из самих записей учебника. В части 7 только рассказы одного человека, как в образце. Каждая запись встречается один раз.</p><p>Отбор сделан для тренажёра. Какие именно записи будут на экзамене, неизвестно.</p><p>Все задания можно вернуть внизу страницы <a href="#lessons">«Уроки»</a>.</p></details>
<details><summary>Как заниматься</summary><p><b>Урок.</b> Послушай запись, попробуй понять без текста, ответь, потом открой расшифровку.</p><p><b>Экзамен.</b> Запись звучит один раз, вопросы диктор задаёт вслух, если они есть в записи учебника.</p><p><b>Ошибки.</b> Они возвращаются, пока не ответишь верно несколько раз.</p></details>
<details><summary>Как считаются баллы и проценты</summary><p>Баллы показывают результат одной попытки. Процент показывает, насколько задания освоены.</p><p>Первый верный ответ даёт 80%. До 100% задание доходит после второго верного ответа в режиме экзамена, не раньше чем через 10 минут. Верный ответ сразу после ошибки даёт 60%, частичный 50%, ответ с подсказкой 25%, ошибка 0%. Всё, что ниже 80%, возвращается на повторение.</p><p>В пропусках полный балл дают иероглифы. Время и числа можно писать цифрами. Пиньинь или другой иероглиф с тем же звучанием даёт половину. Это правило тренажёра, а не требование преподавателя.</p><label class="ck"><input type="checkbox" id="cpy" ${CFG.py?'checked':''}> Засчитывать пиньинь с верными тонами полностью</label></details>
<details><summary>Карточки иероглифов</summary><p>Нажми на любой иероглиф: откроются пиньинь, перевод, сочетания, примеры и произношение. В вариантах ответа нажатие выбирает ответ. Чтобы открывать карточки и там, включи кнопку 字 вверху задания.</p><p>На экзамене карточка считается подсказкой: баллы за такое задание показаны отдельно, и оно вернётся на повторение.</p><p class="cred">Произношение слогов: <a href="https://github.com/hugolpz/audio-cmn" target="_blank" rel="noopener">Audio-CMN</a>, дикторы Chen Wang и Yue Tan, Hugo Pierre Lopez, Nicolas Vion, лицензия CC BY-SA 4.0. Это отдельные записи, не аудио учебника.</p></details>
<details><summary>Что взято у преподавателя, а что предположение</summary><p><b>Со слайдов:</b> типы частей и баллы, уроки 11–21, запись звучит один раз, 1,5 минуты на чтение каждой части, варианты в части 3 в записи не читают, в заданиях 1–5 нет ответа D, в части 7 десять пропусков в одном тексте.</p><p><b>Предположительно:</b> число картинок в части 1 и длина пауз между записями. Части 6 на фотографиях нет, поэтому здесь 90 баллов из 100.</p></details>
<details><summary>Откуда материалы и что проверено</summary><p>Звук вырезан без изменений из записей учебника 汉语听力教程 (Hànyǔ tīnglì jiàochéng, «Курс аудирования китайского языка»), 3-е издание, книга 1.</p><p>Печатного учебника у приложения нет. Тексты записей получены распознаванием речи: каждую запись независимо слушали несколько программ. Совпадение программ это не официальный текст учебника, поэтому отметка звучит так: «Проверено автоматически». Спорные места отмечены отдельно.</p><p>Часть вопросов и вариантов взята из самих записей, часть составлена для тренировки по содержанию записи. Что откуда, написано в разборе каждого задания.</p><p>Картинки в части 1 тренировочные, это не страницы учебника. Чтобы увеличить картинку, нажми на неё.</p></details>
<details><summary>Авторы фотографий</summary><p class="mut">Фотографии с Flickr из наборов Open Images и COCO, обрезаны и переведены в чёрно-белый цвет. Рисунки часов, билетов, банка, ветра и иероглифов сделаны для этого приложения, шрифт LXGW WenKai.</p><p class="cred">${PCRED.map(x=>`<a href="${esc(x[2])}" target="_blank" rel="noopener">${esc(x[1]||'Flickr')}</a> (${x[3]})`).join(', ')}</p></details>
<details><summary>Заниматься вместе</summary><p>У каждого, кто откроет ссылку, свой прогресс.</p><div class="tools"><button id="shr">Поделиться</button><button id="cp">Скопировать ссылку</button><a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(LINK)}&text=${encodeURIComponent('Подготовка к Listening, уроки 11–21')}">Отправить в Telegram</a></div></details></div>`);scrollTo(0,0)}
const FMT=()=>`<ol class="fm">${ORDER.map(k=>{const P=PARTS[k];return`<li><i>${P.n}</i><span><b class="zh" lang="zh">${P.zh}</b><small>${P.ru}</small></span><em>${P.pt}<small>${plural(P.pt,'балл','балла','баллов')}</small></em></li>`}).join('')}</ol>`;
const scope=()=>21;
const vtile=v=>{const s=V[v.id];return`<button data-v="${v.id}" class="${s?.n?'dn':''}"><b>${vnum(v)}</b><small>${s?.n?fmt(s.best)+' из 90':'не пройден'}</small></button>`};
function examPage(){leave();R=null;view='exam';const sv=saved(),ex=HI.filter(h=>h.x).slice(0,5);
 app.innerHTML=shell('exam',`<section class="exh"><div><h1>Экзамен</h1><p>70 вопросов, около 30 минут. Каждая запись звучит один раз, расшифровка закрыта до конца. ${CFG.all?'Набор каждый раз новый, к одной и той же записи могут прозвучать разные вопросы.':'Набор каждый раз собирается заново из главных заданий.'}</p><div class="tools"><button class="go" id="ex">Начать экзамен</button>${sv?`<button class="gh" id="go">Продолжить: ${esc(runName(sv))}</button>`:''}</div><button class="ln2" id="st">Те же задания без экзамена</button></div><dl><div><dt>Уроки</dt><dd>11–21</dd></div><div><dt>Вопросов</dt><dd>70</dd></div><div><dt>Баллов</dt><dd>90</dd></div></dl></section>
<h2>Как устроен экзамен</h2>${FMT()}<p class="mut">Части 6 на фотографиях преподавателя нет, поэтому здесь 90 баллов из 100.</p>
${ex.length?`<h2>Последние результаты</h2>${hrows(ex)}`:''}
${!CFG.all?'':`<h2>Готовые варианты</h2><p class="mut">Состав постоянный, удобно пройти ещё раз и сравнить. Уроки 11–21.</p><div class="vts">${VX.map(vtile).join('')}</div>
<details><summary>Варианты по урокам 22 и 23</summary><p class="mut">Вне диапазона, который указал преподаватель. Только для дополнительной подготовки.</p><div class="vts">${VY.map(vtile).join('')}</div></details>`}`);
 $('#ex').onclick=()=>exam(mix());$('#st').onclick=()=>{const v=mix();study('Случайный набор',ORDER.flatMap(k=>tracksOf(v,k)))};scrollTo(0,0)}
const hrows=a=>`<div class="hl">${a.map(h=>`<div><span><b>${esc(h.n)}</b><small>${when(h.at)}${h.x?', экзамен':''}</small></span><span class="bar"><i style="width:${h.p}%"></i></span><span class="hv">${h.x?`${fmt(h.b)} из ${h.mx}`:`${h.ok} из ${h.t}`}<small class="${cls(h.p)}">${h.p}%</small></span></div>`).join('')}</div>`;
function stats(){leave();R=null;view='stats';const T=totals(),d=due(),op=pc(CORE),TK=['p','t','s','d','w','b'],K={};for(const i of EVERY)if(G[i]){const k=K[typ(i)]??={n:0,e:0};k.n+=G[i].n;k.e+=G[i].e}
 const cell=(l,k)=>{const a=byLesson[l].filter(i=>typ(i)===k),n=a.filter(i=>G[i]).length,p=pc(a);return!a.length?'<td class="na" aria-label="нет заданий"></td>':`<td><button data-l="${l}" data-k="${k}" class="hc ${n?cls(p):'nw'}" style="--v:${p}" aria-label="Урок ${l}, ${TYPES[k]}: ${n?p+'%':'не начато'}">${n?p:'·'}</button></td>`};
 app.innerHTML=shell('stats',`<h1>Прогресс</h1><div class="kp"><div><b>${op}%</b><span>готовность, уроки 11–21</span></div><div><b>${LESS.slice(0,11).filter(passed).length}<small> из 11</small></b><span>уроков пройдено</span></div><div><b>${T.n?T.p+'%':'–'}</b><span>верных ответов${T.e?`, ${T.e} ${plural(T.e,'ошибка','ошибки','ошибок')}`:''}</span></div><button id="rep" ${d.length?'':'disabled'}><b>${d.length}</b><span>${d.length?'повторить ошибки →':'ошибок на повторение нет'}</span></button></div>
<h2>Где слабые места</h2><p class="mut">Число показывает, на сколько процентов освоены задания. Нажми на клетку, чтобы открыть их.</p><div class="hmw"><table class="hm"><thead><tr><th>Урок</th>${TK.map(k=>`<th><b>${PNUM[k]}</b><span>${TYPES[k]}</span></th>`).join('')}</tr></thead><tbody>${LESS.filter(l=>byLesson[l]).map(l=>`<tr><th>${l}</th>${TK.map(k=>cell(l,k)).join('')}</tr>`).join('')}</tbody></table></div>
<h2>Верные ответы по типам</h2>${Object.keys(K).length?`<div class="brs">${Object.entries(K).sort((a,b)=>b[1].e/b[1].n-a[1].e/a[1].n).map(([k,x])=>{const p=Math.round((x.n-x.e)/x.n*100);return`<div class="br"><span>${PNUM[k]}. ${TYPES[k]}</span><span class="bar"><i style="width:${p}%"></i></span><b class="${cls(p)}">${p}%</b></div>`}).join('')}</div>`:'<p class="mut">Появится после первых ответов.</p>'}
<h2>Последние занятия</h2>${HI.length?hrows(HI.slice(0,10)):'<p class="mut">Здесь появятся результаты тренировок и экзаменов.</p>'}
${d.length?`<details><summary>Самые сложные задания: ${d.length}</summary>${weak(d)}</details>`:''}<p class="mut" id="store">${esc(store)}</p>`);
 app.querySelectorAll('.hc').forEach(b=>b.onclick=e=>{e.stopPropagation();const{l,k}=b.dataset;CFG.op=l+k;study(`Урок ${l}: ${TYPES[k].toLowerCase()}`,lessT(l)[k],{learn:1})});scrollTo(0,0)}
function wordsPage(){leave();R=null;view='words';const a=Object.entries(WD).sort((x,y)=>y[1].at-x[1].at),hr=CFG.wh;
 app.innerHTML=shell('words',`<h1>Словарь</h1><p class="lead">${a.length?`${a.length} ${plural(a.length,'слово','слова','слов')} из расшифровок.`:'Пока пусто. Открой расшифровку записи и нажми на полезное слово, оно появится здесь с примером из записи.'}</p>${a.length?`<div class="tools"><button data-wh aria-pressed="${!!hr}">Скрыть перевод</button></div><div class="wl ${hr?'hrw':''}">${a.map(([w,x])=>{const e=x.x&&seg(x.x).s.find(l=>l[1].includes(w));return`<article><div class="wh"><span class="zh">${esc(w)}</span><span class="y">${esc(PY[w]||x.y||'')}</span><span class="ru">${esc(GL[w]||x.r||'')}</span><button class="wx" data-w="${esc(w)}" aria-label="Убрать из словаря: ${esc(w)}">×</button></div>${e?`<div class="we"><button class="sp" data-pf="${x.x}" data-a="${e[4]}" data-b="${e[5]}" aria-label="Слушать пример">${svg('play')}</button><div><div class="zh">${markz(e[1],[w])}</div><div class="y">${esc(e[2])}</div><div class="ru">${esc(e[3])}</div><div class="mut">Из записи, урок ${les(x.x)}</div></div></div>`:''}</article>`}).join('')}</div>`:''}`);scrollTo(0,0)}
const LINK=/claudeusercontent|frame\.localhost/.test(location.hostname)||location.origin==='null'?'https://salsga.github.io/listening/':location.origin+location.pathname;
async function copy(){try{await navigator.clipboard.writeText(LINK);toast('Ссылка скопирована.')}catch{toast(LINK,12000)}}
async function share(){if(navigator.share)try{return await navigator.share({title:'Подготовка к Listening',url:LINK})}catch(e){if(e.name==='AbortError')return}copy()}
async function test(){const r=$('#sr');r.hidden=false;r.textContent='Загружаю…';Sound.clear();try{const p=Sound.play('19-1-1',{on:s=>{if(s==='playing')r.textContent='Запись звучит. Если её не слышно, проверь громкость и беззвучный режим.'}});await p}catch{r.textContent='Не сработало: '+(Sound.error||'неизвестно')+'. Браузер: '+(navigator.userAgent.match(/(Edg|OPR|Chrome|CriOS|FxiOS|Firefox|Version)\/[\d.]+/)?.[0]||'неизвестен')+'. Пришли этот текст, и ошибку можно будет найти.'}}
const tk=t=>/[tb]/.test(it(t.it[0]).k)?t.c+'#'+it(t.it[0]).k:t.it[0];
const STN=['Не изучено','Изучаю','Понял','Повторить'],stOf=t=>ST[tk(t)]?.s||0,setST=(t,v)=>{ST[tk(t)]={s:v,at:now()};local();const l=les(t.c),o={};for(const k in ST)if(les(k)===l)o[k]=ST[k];put('study-'+l,{items:o,at:now()})};
const cnum=c=>c.split('-').map(Number),byC=(a,b)=>{const x=cnum(a.c),y=cnum(b.c);return x[1]-y[1]||x[2]-y[2]};
const lessT=l=>{const ts=group(byLesson[l]),o={p:[],t:[],s:[],d:[],w:[],b:[]};for(const t of ts)o[typ(t.it[0])].push(t);for(const k in o)o[k].sort(byC);return o};
const tline=t=>{const x=it(t.it[0]);return x.k==='q'?(QA[x.id]?'Вопрос звучит в записи':`<span class="zh">${esc(x.cl.q[x.i][0])}</span>`):x.k==='t'?`${t.it.length} ${plural(t.it.length,'утверждение','утверждения','утверждений')}`:x.k==='b'?`${t.it.length} ${plural(t.it.length,'пропуск','пропуска','пропусков')}`:x.k==='p'?'Выбрать картинку':'Выбрать слово'};
function lesson(l){if(!byLesson[l])return lessonsPage();leave();R=null;view='l';const ids=byLesson[l],p=pc(ids),d=due().filter(i=>les(i)===l),o=lessT(l),all=Object.values(o).flat(),cnt=[0,0,0,0];all.forEach(t=>cnt[stOf(t)]++);
 app.innerHTML=shell('lessons',`<a class="bk" href="#lessons">← Все уроки</a><section class="lh"><div><h1>Урок ${l}</h1><p>${ids.length} ${plural(ids.length,'задание','задания','заданий')}, решено верно ${ids.filter(good).length}.${+l>21?' Вне диапазона экзамена 11–21.':''}</p><div class="tools"><button class="go" id="ln">${cnt[1]+cnt[2]+cnt[3]?'Продолжить урок':'Начать урок'}</button>${ids.length>30?'<button class="gh" data-t="all">20 случайных</button>':''}${d.length?`<button class="gh" data-t="due">Повторить ошибки: ${d.length}</button>`:''}</div></div><div class="hw"><div class="hp"><b>${p}<small>%</small></b><span>освоено</span></div>${mini(LW[l],p)}</div></section>
<div class="stl">${STN.map((n,i)=>`<span class="sd s${i}">${n}: ${cnt[i]}</span>`).join('')}</div>
${Object.entries(o).filter(x=>x[1].length).map(([k,a])=>{const q=pc(a.flatMap(t=>t.it));return`<details class="pt0" ${CFG.op===l+k?'open':''} data-op="${l+k}"><summary><i>${PNUM[k]}</i><span class="tn"><b>${TYPES[k]}</b><span class="zh" lang="zh">${ZHT[k]}</span></span><span class="tp"><b>${q}%</b><span class="bar"><i style="width:${q}%"></i></span></span></summary><div class="tl">${a.map((t,i)=>`<button data-ln="${k}" data-i="${i}"><i class="s${stOf(t)}" aria-label="${STN[stOf(t)]}"></i><span>${i+1}. ${tline(t)}</span><small>${tt(C[t.c].s)}</small></button>`).join('')}</div></details>`}).join('')}`);
 const learn=(a,i,n)=>study(`Урок ${l}`+(n?`: ${TYPES[n].toLowerCase()}`:''),a,{learn:1,i});
 $('#ln').onclick=()=>learn(all,Math.max(0,all.findIndex(t=>stOf(t)!==2)));
 app.querySelectorAll('[data-ln]').forEach(b=>b.onclick=()=>learn(o[b.dataset.ln],+b.dataset.i,b.dataset.ln));
 app.querySelectorAll('[data-op]').forEach(e=>e.ontoggle=()=>{if(e.open){CFG.op=e.dataset.op;local()}});
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>study(`Урок ${l}`,pickn(b.dataset.t==='due'?d:ids,20)));scrollTo(0,0)}
// Случайный набор: сначала новые и слабые задания, одна запись встречается один раз.
function pickn(ids,n){const w=id=>(G[id]?m(id)/100:.15)+Math.random()*.6,ts=group(ids).map(t=>({t,w:Math.min(...t.it.map(w))})).sort((a,b)=>a.w-b.w),o=[],cs=new Set();let k=0;for(const {t} of ts){if(k>=n)break;if(cs.has(t.c))continue;t.it=t.it.slice(0,Math.max(1,n-k));o.push(t);cs.add(t.c);k+=t.it.length}return shuf(o)}
function weak(d){return`${d.length?`<table class="tb">${d.slice(0,40).map(id=>{const x=it(id),w=x.k==='w'?x.cl.w[0]:x.k==='b'?x.cl.b[x.i][0]:x.k==='q'?x.cl.q[x.i][0]:x.k==='t'?x.cl.t[x.i][0]:x.cl.z.replace(/[MF]:/g,'').slice(0,24);return`<tr><td><span class="zh">${esc(w)}</span><div class="mut">${esc(x.cl.y||PY[w]||'')}${GL[w]?' · '+esc(GL[w]):''}</div><div class="mut">${TYPES[typ(id)]}, ${src(x.c)}</div></td><td class="${cls(G[id].m)}">${G[id].m}%</td></tr>`}).join('')}</table>${d.length>40?`<p class="mut">И ещё ${d.length-40}.</p>`:''}`:'<p>Ошибок для повторения пока нет.</p>'}`}
const saved=()=>{try{return JSON.parse(localStorage.getItem(LS+'-run')||'null')}catch{return null}};
const runName=r=>r.name+(r.mode==='exam'&&r.parts.length>1?`, часть ${PARTS[r.parts[r.p].k].n||'повторения'}`:'');
// ---------- variant page
const head=(t,r='',p)=>`<header class="sm"><div class="top"><button id="out" aria-label="Выйти"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button><div class="hdt"><b>${esc(t)}</b>${p!=null?`<span class="bar"><i style="width:${p}%"></i></span>`:''}</div><span class="rt0">${R&&!R.done?`<button id="zt" aria-pressed="${!!CFG.zo}" aria-label="Карточки иероглифов в вариантах ответа" title="Карточки иероглифов в вариантах ответа"><span>字</span></button>`:''}<b>${r}</b></span></div></header>`;
function vpage(id){leave();R=null;view='v';const v=byV[id],p=pct(v),s=V[id];app.innerHTML=shell('exam',`<a class="bk" href="#exam">← Экзамен</a><section class="lh"><div><h1>${vname(v)}</h1><p>70 вопросов, 90 баллов, уроки ${v.id[0]==='a'?'22–23':'11–21'}.${s?.n?` Экзамен пройден ${s.n} ${plural(s.n,'раз','раза','раз')}, лучший результат ${fmt(s.best)}.`:''}</p><div class="tools"><button class="go" id="ex">Начать экзамен</button><button class="gh" id="st">Тренировка без экзамена</button></div></div><div class="hw"><div class="hp"><b>${p}<small>%</small></b><span>освоено</span></div>${mini(v.p7[0].c,p)}</div></section>
<h2>Из чего состоит</h2>${FMT()}`);
 $('#ex').onclick=()=>exam(v);$('#st').onclick=()=>study(vname(v),ORDER.flatMap(k=>tracksOf(v,k)));load(v.p1[0].c[0]);scrollTo(0,0)}
// ---------- exam
function exam(v){ R={mode:'exam',v:v.id,name:vname(v),ans:{},hint:{},p:0,parts:ORDER.map(k=>({k,t:prep(JSON.parse(JSON.stringify(tracksOf(v,k)))),ph:'read'}))};view='run';mark();
 part()}
// Случайный вариант: свежий набор из всех уроков, слабые и новые задания чаще.
// Случайный экзамен: уроки 11–21, новые и слабые задания чаще, к одной записи каждый раз может попасть другой вопрос.
function mix(){const inS=c=>+les(c)<=21,used=new Set(),w=id=>(G[id]?m(id)/100:.2)+Math.random()-(QA[id]?.3:0),v={id:'mix'},free=c=>!used.has(c);
 const pool=k=>CORE.filter(i=>it(i).k===k).map(i=>({i,w:w(i)})).sort((a,b)=>a.w-b.w).map(x=>x.i);
 const gs=shuf(VX.flatMap(x=>x.p1).filter(g=>g.c.every(inS)));v.p1=[gs[0],gs.find(g=>g!==gs[0]&&!g.c.some(c=>gs[0].c.includes(c))&&!g.pics.some(p=>gs[0].pics.includes(p)))||gs[1]];if(!CFG.all){const ps=pool('p').map(i=>it(i).c),a=ps.slice(0,10),z=ps.slice(10).filter(c=>PICS[C[c].p]);v.p1=[0,1].map(n=>{const c=shuf(a.slice(n*5,n*5+5)),q=shuf(c.map(k=>C[k].p));q.splice(n?Math.random()*6|0:3,0,C[z[n]].p);return{c,pics:q}})}v.p1.forEach(g=>g.c.forEach(c=>used.add(c)));
 const bs=pool('b').filter(i=>free(it(i).c)),lg=it(bs[Math.min(bs.length-1,Math.random()*12|0)]).c;v.p7=[{c:lg,b:bs.filter(i=>it(i).c===lg).slice(0,10).sort((a,b)=>pos0(a)-pos0(b)).map(i=>it(i).i)}];used.add(lg);
 v.p2=[];let n=20;const T=new Map();for(const i of pool('t')){const x=it(i);T.set(x.c,[...(T.get(x.c)||[]),x.i])}const ts=[...T].filter(([c])=>free(c));for(const[c,s]of[...ts.filter(t=>t[1].length>3).slice(0,3),...ts.filter(t=>t[1].length<4),...ts.filter(t=>t[1].length>3).slice(3)]){if(!n)break;const a=s.slice(0,Math.min(n,5)).sort((a,b)=>a-b);v.p2.push({c,s:a});used.add(c);n-=a.length}
 const qs=pool('q');for(const[k,z]of[['p4','D'],['p3','S']]){v[k]=[];for(const i of qs){if(v[k].length===10)break;const x=it(i);if(x.cl.k!==z||!free(x.c))continue;v[k].push([x.c,x.i]);used.add(x.c)}}
 v.p5=[];for(const i of pool('w')){if(v.p5.length===10)break;const c=it(i).c;if(free(c)){v.p5.push(c);used.add(c)}}
 return v}
let tm=0,skip=null;
const gapSec=t=>{const k=it(t.it[0]).k,n=t.it.length;return k==='t'?3+3*n:k==='q'?9:k==='b'?4+7*n:7};
function part(){leave();view='run';const P=R.parts[R.p],I=PARTS[P.k];(async()=>{for(const t of P.t){if(R?.parts?.[R.p]!==P)return;if(!t.done)await load(t.c);for(const i of t.it)if(QA[i])await load(i)}})();
 let n=1,h='',lg=-1;P.t.forEach((t,i)=>{if(t.pics&&P.k==='p1'&&t.g!==lg){lg=t.g;h+=(i?'</section>':'')+`<section><div class="stick">${picsHTML(t.pics,P.t.filter(x=>x.g===lg).map(x=>x.c))}</div>${lg===0?NOD:''}`}
  h+=`<div class="tk ${t.done?'past':''}" id="tk${i}"><div class="hd"><span>${P.k==='p2'||P.k==='p7'?'Запись '+(i+1):'№ '+(i+1)}</span><span class="tag">${t.done?'прозвучала':'ещё не звучала'}</span></div>${t.pics&&P.k!=='p1'?picsHTML(t.pics,[t.c]):''}${trackBody(t,n)}</div>`;n+=t.it.length});if(lg>=0)h+='</section>';
 app.innerHTML=head(R.name,`${R.p+1} / ${R.parts.length}`,R.p/R.parts.length*100)+`<main class="xm"><div class="wrap"><div class="kk"><i>${I.n||"↺"}</i><div><h1 class="zh" lang="zh">${I.zh}</h1><span>${I.ru}</span><small>${I.pt?`${I.pt} баллов, ${I.o}`:I.o}</small></div></div>${h}</div></main><div class="dock"><div id="ds"></div><button class="go" id="dk"></button></div>`;
 scrollTo(0,0);run();P.t.every(t=>t.done)?ended():reading()}
const dock=(t,b,f,p)=>{const d=$('#ds'),k=$('#dk');if(!d)return;d.innerHTML=t+(p!=null?`<div class="bar"><i style="width:${p}%"></i></div>`:'');k.hidden=!b;k.textContent=b||'';k.onclick=f};
function reading(){const P=R.parts[R.p];if(P.ph!=='read')return dock('<b>Пауза</b>Уже прозвучавшие записи не повторяются.','▶ Продолжить запись',seq);
 let s=P.left??90;const f=()=>{dock(`<b>Время на чтение: ${tt(s)}</b>Потом запись включится сама.`,'▶ Включить сейчас',seq,(1-s/90)*100);P.left=s;if(s--<=0){clearInterval(tm);seq()}};clearInterval(tm);f();tm=setInterval(f,1000)}
async function seq(){clearInterval(tm);const r=R,P=R.parts[R.p];P.ph='play';const alive=()=>R===r&&r.parts[r.p]===P&&view==='run';
 for(let i=0;i<P.t.length;i++){const t=P.t[i];if(t.done)continue;const el=$('#tk'+i);document.querySelectorAll('.tk.now').forEach(e=>e.classList.remove('now'));el.classList.add('now');$('.tag',el).textContent='слушай';
  el.scrollIntoView({block:el.offsetHeight>innerHeight-220?'start':'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  const say=x=>dock(`<b>Запись ${i+1} из ${P.t.length}</b>${x}`,'',null,i/P.t.length*100);say('Загружаю…');Sound.clear();
  let ok;try{ok=await Sound.play(t.c,{on:s=>{if(s==='playing')say('Звучит один раз.')}})}catch(e){if(alive()){$('.tag',el).textContent='не включилась';dock(`<b>Запись не включилась</b>Она не считается прозвучавшей. ${esc(Sound.error)}`,'Попробовать ещё раз',seq)}return}
  if(!alive()||!ok)return;
  for(const q of t.it)if(QA[q]&&!t.nq){await new Promise(r=>setTimeout(r,900));if(!alive())return;say('Звучит вопрос.');try{if(!await Sound.play(q))return}catch(e){t.nq=1;const h=$(`[data-hq="${q}"]`);if(h){h.className='qt zh';h.textContent=it(q).cl.q[it(q).i][0]}toast('Вопрос не включился, поэтому он показан текстом.')}if(!alive())return}
  t.done=1;$('.tag',el).textContent='отвечай';run();
  await new Promise(res=>{let s=gapSec(t);skip=res;const last=i===P.t.length-1;const f=()=>{dock(`<b>${last?'Записи закончились':'Следующая запись через '+s+' с'}</b>${last?`Заверши ответы: ${s} с`:'Отметь ответ.'}`,last?'':'Дальше',()=>{clearInterval(tm);res()},(i+1)/P.t.length*100);if(s--<=0){clearInterval(tm);res()}};clearInterval(tm);f();tm=setInterval(f,1000)});
  if(!alive())return;$('.tag',el).textContent='прозвучала'}
 document.querySelectorAll('.tk.now').forEach(e=>e.classList.remove('now'));ended()}
function ended(){const P=R.parts[R.p],ids=P.t.flatMap(t=>t.it),e=ids.filter(i=>R.ans[i]==null||R.ans[i]==='').length,last=R.p===R.parts.length-1;P.ph='end';run();
 dock(`<b>Часть закончена</b><span id="em">${e?`Без ответа: ${e}`:'Все ответы отмечены'}</span>`,last?'Показать результат':'Следующая часть',()=>{if(last)finish();else{R.p++;part();put('run',R)}})}
function finish(){leave();const res={};R.hint??={};let tot=0,max=0,own=0;R.res={};R.sum=[];const bef={};
 for(const P of R.parts){let s=0;for(const t of P.t)for(const id of t.it){const g=score(id,R.ans[id]);if(R.hint[id])g.h=1;R.res[id]=g;s+=g.s*wt(id);if(P.k!=='rep'&&!g.h)own+=g.s*wt(id);rec(id,g.s,{hint:g.h})}R.sum.push(s);if(P.k!=='rep'){tot+=s;max+=PARTS[P.k].pt}}
 R.tot=tot;R.own=own;R.max=max;R.done=1;
 {const ids=Object.keys(R.res);hist({n:R.name,x:R.g7?0:1,b:own,mx:max,ok:ids.filter(i=>R.res[i].s===1&&!R.res[i].h).length,t:ids.length,p:Math.round(own/max*100)})}
 if(R.v&&byV[R.v]){const o=V[R.v]??={n:0,best:0};o.n++;o.last=own;o.best=Math.max(o.best,own);o.at=now();put('variant-'+R.v,o)}
 flush();run();put('run',{done:1,at:now()});result()}
function result(all){view='res';const v=byV[R.v],bad=R.parts.flatMap(P=>P.t.flatMap(t=>t.it)).filter(i=>R.res[i].s<1||R.res[i].h),own=R.own??R.tot,p=Math.round(own/R.max*100),et={};bad.forEach(i=>et[typ(i)]=(et[typ(i)]||0)+1);
 let h='';for(const P of R.parts){const ts=P.t.filter(t=>all||t.it.some(i=>R.res[i].s<1||R.res[i].h));if(ts.length)h+=`<h2>${PARTS[P.k].n?'Часть '+PARTS[P.k].n+'. '+PARTS[P.k].ru.split('.')[0]:'Повторение ошибок'}</h2>`+ts.map(t=>review(t)).join('')}
 app.innerHTML=head(R.name,'')+`<main class="rs1"><div class="wrap"><section class="score"><div class="sc0"><b>${fmt(own)}</b><span>из ${R.max} баллов</span></div><div class="sc1"><p>${p>=90?'Отличный результат.':p>=75?'Хороший результат, осталось закрепить ошибки.':p>=60?'Основа есть. Разбери ошибки и повтори слабые части.':'Начни с разбора ошибок ниже, потом пройди слабые части отдельно.'}${v?` Вариант освоен на ${pct(v)}%.`:''}</p>${sums(Object.values(R.res))}</div>
<div class="cols">${R.parts.filter(P=>PARTS[P.k].n).map(P=>{const i=R.parts.indexOf(P),q=Math.round(R.sum[i]/PARTS[P.k].pt*100);return`<div><span class="cb"><i style="height:${Math.max(q,2)}%"></i></span><b>${fmt(R.sum[i])}<small>/${PARTS[P.k].pt}</small></b><small>Часть ${PARTS[P.k].n}</small></div>`}).join('')}</div></section>
${R.own!=null&&R.own<R.tot?`<p class="note">Ещё ${fmt(R.tot-R.own)} за ответы с подсказкой, они не засчитаны как самостоятельные.</p>`:''}
<div class="tools">${bad.length?'<button class="go" id="fix">Повторить ошибки: '+bad.length+'</button>':''}<button id="al">${all?'Только ошибки':'Показать все ответы'}</button><button id="hm">${R.g7?'Ко всем текстам':'К экзаменам'}</button></div>
${bad.length?`<p class="mut">Чаще всего ошибки в заданиях «${TYPES[Object.entries(et).sort((a,b)=>b[1]-a[1])[0][0]]}». Они вернутся на повторение и чаще попадут в новые экзамены.</p>`:'<p>Ошибок нет. Чтобы закрепить на 100%, ответь верно ещё раз на экзамене, не раньше чем через 10 минут.</p>'}
${brk(R.res)}${h}</div></main>`;
 if(bad.length)$('#fix').onclick=()=>{const f=R.g7;study('Повторение ошибок',group(bad));if(f){R.g7=1;run()}};$('#hm').onclick=()=>go(R.g7?'gaps':'exam');$('#al').onclick=()=>result(!all);scrollTo(0,0)}
const brk=res=>{const g=(f,n)=>{const o={};for(const i in res){const k=f(i),x=o[k]??={n:0,ok:0};x.n++;x.ok+=res[i].h?0:res[i].s}return Object.entries(o).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).map(([k,x])=>{const p=Math.round(x.ok/x.n*100);return`<div class="br"><span>${n(k)}</span><span class="bar"><i style="width:${p}%"></i></span><b class="${cls(p)}">${fmt(x.ok)}/${x.n}</b></div>`}).join('')};return`<div class="two brk"><section><h3>По урокам</h3>${g(les,k=>'Урок '+k)}</section><section><h3>По типам заданий</h3>${g(typ,k=>TYPES[k])}</section></div>`};
const sums=r=>{const hn=r.filter(x=>x.h&&x.s>0).length,ok=r.filter(x=>x.s===1&&!x.h).length,pa=r.filter(x=>x.s>0&&x.s<1&&!x.h).length,no=r.length-ok-pa-hn,p=r.length?Math.round(r.reduce((a,x)=>a+(x.h?0:x.s),0)/r.length*100):0;return`<div class="sum"><div class="big ${cls(p)}">${p}%</div><div><b class="ok">${ok}</b><span>верно</span></div><div><b class="no">${no}</b><span>${plural(no,'ошибка','ошибки','ошибок')}</span></div>${pa?`<div><b class="pa">${pa}</b><span>частично</span></div>`:''}${hn?`<div><b class="s25">${hn}</b><span>с подсказкой</span></div>`:''}</div>`};
// ---------- часть 7 отдельно: все тексты с десятью пропусками
const G7=DATA.g7||{},G7T={"21-10-1": "День Чжан Мина", "21-2-1": "День Мэри", "17-4-1": "Уроки и планы на день", "14-9-1": "Адвокат и новая машина", "15-13-1": "Фотография семьи брата", "13-10-1": "Магазин", "20-10-1": "Три друга", "11-8-1": "Ищу учителя Лю", "12-9-2": "Знакомство в школе", "13-9-2": "Покупка сумки", "14-12-3": "Велосипеды и машины", "15-11-2": "Кто дома готовит", "15-12-1": "Муж работает юристом", "16-3-2": "Планы на субботу", "17-4-2": "День рождения Мэри", "18-4-1": "Едем в книжный", "18-4-2": "Поездка в Сиань", "19-4-2": "Какой урок легче", "20-4-1": "Поездка Ямагути по Китаю", "21-4-1": "Режим дня двух студентов", "22-10-1": "Японец учит китайский", "23-4-2": "Фотография класса", "23-10-1": "Как дойти до дома", "22-4-1": "Как задают уроки", "22-4-2": "Конкурс по китайскому"};
const g7g=[['Рассказы, как на фото преподавательницы',c=>+les(c)<=21&&!/F:.*M:|M:.*F:/.test(C[c].z)],['Диалоги из уроков 11–21',c=>+les(c)<=21&&/F:.*M:|M:.*F:/.test(C[c].z)],['Дополнительно: уроки 22 и 23',c=>+les(c)>21]].map(([n,f])=>[n,Object.keys(G7T).filter(c=>G7[c]&&f(c))]);
const g7i=(c,k)=>G7[c][k].map(i=>c+'#b'+i),g7p=(c,k)=>pctOf(g7i(c,k)),g7k=c=>G7[c].length>1&&G7[c].some((_,k)=>k&&(g7p(c,k)<g7p(c,0)))?1:0,g7all=c=>Math.round(G7[c].reduce((a,_,k)=>a+g7p(c,k),0)/G7[c].length),g7t=(c,k=g7k(c))=>({c,it:g7i(c,k)});
const g7list=()=>g7g.flatMap(([,a])=>[...a].sort((x,y)=>g7all(x)-g7all(y)));
const g7exam=c=>{R={mode:'exam',v:'g7',g7:1,name:'Часть 7: '+G7T[c],ans:{},hint:{},p:0,parts:[{k:'p7',t:prep([g7t(c)]),ph:'read'}]};view='run';mark();part()};
const g7study=(l,n)=>{study(n||'Часть 7: пропуски',l.map(c=>g7t(c)));R.g7=1;run()};
function gapsPage(){leave();R=null;view='gaps';const L7=g7list(),sv=saved(),nx=L7[0];
 app.innerHTML=shell('gaps',`<section class="exh g7h"><div><h1>Часть 7: пропуски</h1><p>${L7.length} текстов из уроков 11–23, в каждом 10 пропусков. Слушай и вписывай слова.</p><div class="tools"><button class="go" id="g7go">${L7.some(c=>g7all(c)>0)?'Продолжить с самого слабого':'Начать тренировку'}</button><button class="gh" id="g7ex">Один текст как на экзамене</button></div>${sv?.g7?`<button class="ln2" id="go">Вернуться: ${esc(runName(sv))}</button>`:''}</div></section>
<p class="mut g7n">В тренировке запись можно слушать сколько угодно. «Как на экзамене»: 1,5 минуты на чтение, запись звучит один раз. Время и числа здесь принимаются и цифрами, но на экзамене надёжнее писать иероглифами.</p>
${g7g.map(([n,a])=>`<h2>${n}</h2><div class="g7l">${a.map(c=>`<section><div class="g7r"><div><b>${esc(G7T[c])}</b><small>Урок ${les(c)} · ${tt(C[c].s)}${G7[c].length>1?' · два набора пропусков':''}</small></div><b class="g7p">${g7all(c)}%</b><div class="tools"><button data-g7="${c}">Тренировать</button><button data-g7x="${c}">Как на экзамене</button></div></div><details><summary>Какие слова нужно уметь написать</summary><div class="g7w">${[...new Set(G7[c].flat().sort((x,y)=>C[c].b[x][1]-C[c].b[y][1]).map(i=>C[c].b[i][0]))].map(w=>`<div>${zb(w)}</div>`).join('')}</div></details></section>`).join('')}</div>`).join('')}`);
 $('#g7go').onclick=()=>g7study(g7list());$('#g7ex').onclick=()=>{const a=g7g[0][1],m0=Math.min(...a.map(g7all)),b=a.filter(c=>g7all(c)===m0);g7exam(b[Math.random()*b.length|0])};scrollTo(0,0)}
// ---------- review
const WHY={empty:'Ответа не было.',pinyin:'Звуки и тоны верны, но нужны иероглифы.',notone:'Звуки верны, но нужны иероглифы.',same:'Звучит так же, но иероглифы другие.',one:'Почти верно: отличается один иероглиф.'};
const zl=w=>`<span class="zh">${words(w)}</span> <span class="y">${esc(PY[w]||'')}</span>${ruOf(w)?` <span class="ru">${esc(ruOf(w))}</span>`:''}`;
const zb=w=>`<span class="zh">${words(w)}</span><span class="y">${esc(PY[w]||'')}</span>${ruOf(w)?`<span class="ru">${esc(ruOf(w))}</span>`:''}`;
function itemRev(t,id,n){const x=it(id),c=x.cl,a=R.ans[id],g=R.res[id],s=g.s,o=optsOf(id),mk=s===1?'<span class="res ok">✓ Верно.</span>':s?'<span class="res pa">◐ Частично.</span>':'<span class="res no">✗ Неверно.</span>',none=a==null||a==='';let q='',b='',ex='';
 const opts=(r,f)=>`<ul class="rv0">${(t.ord?.[id]||o.map((_,i)=>i)).map((k,i)=>`<li class="${k===r?'y1':k===a?'n1':''}"><i>${k===r?'✓':k===a?'✗':L[i]}</i><div>${f(o[k])}${k===a&&k!==r?'<em>Твой ответ</em>':k===r?`<em>${k===a?'Твой ответ':'Правильно'}</em>`:''}</div></li>`).join('')}</ul>`;
 if(x.k==='q'){const Q=c.q[x.i];q=zb(Q[0]);b=opts(Q[2],zb);ex=Q[4]}
 else if(x.k==='t'){const Q=c.t[x.i];q=zb(Q[0]);b=`<p>Правильно: <b>${Q[1]?'верно':'неверно'}</b>.</p>`;ex=Q[3]}
 else if(x.k==='p')b=`${s<1&&!none?`<p>Твой ответ: ${L[t.pics.indexOf(a)]}</p>`:''}<p>Правильно: ${L[t.pics.indexOf(c.p)]}</p><div class="pics one">${`<figure>${pic(c.p,'',[x.c])}</figure>`}</div>`;
 else if(x.k==='w'){b=opts(0,zb);ex=`В записи звучит ${PY[o[0]]}. Сравни тоны и начальные звуки.`}
 else if(x.k==='b')b=`<p>${n}. ${none?'':`Твой ответ: <span class="zh">${esc(a)}</span>. `}Правильно: ${zl(c.b[x.i][0])}</p>`;
 else if(x.k==='y')b=`${s<1&&!none?`<p>Твой ответ: ${esc(o[a])}</p>`:''}<p>Правильно: <b>${esc(c.y)}</b></p>`;
 else b=`${s<1&&!none?`<p>Твой ответ: ${esc(o[a])}</p>`:''}<p>Правильно: ${esc(c.r)}</p>`;
 return`<div class="it">${q?`<p class="qt zbk">${q}</p>`:''}<p class="vd">${mk} ${g.why?WHY[g.why]:''}${R.hint?.[id]?' С помощью подсказки, поэтому задание вернётся.':''}</p>${b}${ex?`<p class="why">${esc(ex)}</p>`:''}${place(id)}<p class="mut org">${origin(id)}</p></div>`}
// Отрывок записи, где звучит ответ
const place=id=>{const x=it(id),S=seg(x.c),ev=evid(x.cl,[id]).filter(Boolean),h=S.s.filter(l=>ev.some(e=>l[1].includes(e)||e.includes(l[1])));if(!h.length||S.s.length<2)return'';return`<button class="pf" data-pf="${x.c}" data-a="${Math.min(...h.map(l=>l[4]))}" data-b="${Math.max(...h.map(l=>l[5]))}">▶ Слушать место с ответом</button>`};
const review=t=>`<div class="tk rv"><p class="mut src">${src(t.c)}</p>${player(t.c)}${t.it.map((id,k)=>itemRev(t,id,k+1)).join('')}${text(C[t.c],t.it,t.c)}</div>`;
// ---------- training: одна запись на экране
function study(name,ts,o={}){if(!ts.length)return;R={mode:'study',name,ans:{},res:{},hint:{},i:o.i||0,...(o.learn?{learn:1}:{}),t:prep(JSON.parse(JSON.stringify(ts)))};view='run';mark();card1()}
const NAME={p:'Выбери картинку к записи',t:'Верно или неверно?',q:'Выбери правильный ответ',w:'Какое слово прозвучало?',b:'Заполни пропуски',y:'Определи тоны',v:'Выбери значение слова'};
// Другие задания к этой же записи, которых ещё нет в наборе
const other=t=>{const inR=new Set(R.t.flatMap(x=>x.it)),k=it(t.it[0]).k,a=EVERY.filter(i=>it(i).c===t.c&&!inR.has(i)&&/[qt]/.test(it(i).k));if(!a.length)return null;a.sort((x,y)=>(it(y).k===k)-(it(x).k===k)||m(x)-m(y));const f=a[0];return it(f).k==='t'?{c:t.c,it:a.filter(i=>it(i).k==='t').sort((x,y)=>it(x).i-it(y).i)}:{c:t.c,it:[f]}};
function card1(){leave();view='run';const t=R.t[R.i],k=it(t.it[0]).k,ty=typ(t.it[0]),last=R.i===R.t.length-1,n=R.t.filter(x=>x.fix).length,P=PARTS['p'+PNUM[ty]],ot=t.fix&&/[qt]/.test(k)?other(t):null;if(R.learn&&!stOf(t))setST(t,1);load(t.c).then(()=>{t.it.forEach(i=>QA[i]&&load(i));R?.t?.[R.i+1]&&load(R.t[R.i+1].c)});
 app.innerHTML=head(R.name,`${R.i+1} / ${R.t.length}`,(n/R.t.length)*100)+`<main class="tm0 k-${k} ${t.fix?'fx':''}"><div class="wrap"><div class="kk"><i>${P.n}</i><div><h1>${NAME[k]}</h1><span class="zh" lang="zh">${P.zh}</span></div></div>${t.fix?review(t):`<div class="tk">${player(t.c)}<div class="bd">${t.pics?picsHTML(t.pics,[t.c]):''}${trackBody(t,1)}</div><div class="hint">${t.hint?'':`<button id="hn"><b>Показать расшифровку</b><small>Засчитается как подсказка</small></button>`}</div><div id="hx">${t.hint?text(C[t.c],[],t.c):''}</div></div>`}${t.fix?`<div class="aft">${ot?'<button id="ot">Другой вопрос к этой записи</button>':''}<button id="ag">Решить ещё раз</button></div>`:''}${R.learn?`<div class="ss" role="group" aria-label="Статус задания"><span class="mut">Отметить:</span>${STN.map((n,i)=>i?`<button data-ss="${i}" aria-pressed="${stOf(t)===i}">${n}</button>`:'').join('')}</div>`:''}</div></main>
<div class="dock nav ${t.fix?(t.it.every(i=>R.res[i].s===1)?'yes':'nope'):''}"><button id="pv" ${R.i?'':'disabled'} aria-label="Предыдущее задание">←<span> Назад</span></button><div id="ds" class="mid">${t.fix?(t.it.every(i=>R.res[i].s===1)?'<b class="ok">✓ Верно</b>':`<b class="no">${t.it.length>1?`Верно ${t.it.filter(i=>R.res[i].s===1).length} из ${t.it.length}`:'Есть ошибка'}</b>`):''}</div>${t.fix?`<button class="go" id="nx">${last?'Результат':'Дальше →'}</button>`:`<button id="sk">${last?'Закончить':'Пропустить'}</button><button class="go" id="nx">Проверить</button>`}</div>`;
 const step=()=>{if(last)summary();else{R.i++;card1()}};
 if($('#hn'))$('#hn').onclick=()=>{t.hint=1;t.it.forEach(i=>R.hint[i]=1);$('#hx').innerHTML=text(C[t.c],[],t.c);$('#hn').remove();run()};
 if($('#ot'))$('#ot').onclick=()=>{R.t.splice(R.i+1,0,prep([ot])[0]);R.i++;card1()};
 if($('#ag'))$('#ag').onclick=()=>{t.fix=0;t.hint=0;t.qs=0;t.it.forEach(i=>{delete R.ans[i];delete R.res[i];delete R.hint[i]});prep([t]);card1()};
 app.querySelectorAll('[data-ss]').forEach(b=>b.onclick=()=>{setST(t,+b.dataset.ss);app.querySelectorAll('[data-ss]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('#pv').onclick=()=>{R.i--;card1()};if($('#sk'))$('#sk').onclick=step;
 $('#nx').onclick=t.fix?step:()=>{const e=t.it.filter(i=>R.ans[i]==null||String(R.ans[i]).trim()==='');if(e.length){toast(e.length===t.it.length?'Сначала выбери или впиши ответ.':`Осталось ответить: ${e.length}.`);(document.querySelector(`[data-id="${e[0]}"]`)||app).focus?.();return}
  t.it.forEach(id=>{const g=score(id,R.ans[id]);if(R.hint[id])g.h=1;R.res[id]=g;rec(id,g.s,{hint:R.hint[id],study:1})});if(t.it.some(i=>R.res[i].s<1))setST(t,3);t.fix=1;flush();card1()};
 scrollTo(0,0);run()}
function summary(){leave();view='res';const dn=R.t.filter(t=>t.fix),bad=dn.filter(t=>t.it.some(i=>R.res[i].s<1||R.hint[i])),ids=bad.flatMap(t=>t.it.filter(i=>R.res[i].s<1||R.hint[i])),sk=R.t.length-dn.length,hn=Object.keys(R.hint).filter(i=>R.res[i]?.s===1).length;flush();if(dn.length&&!R.done){const rs=Object.values(R.res),ok=rs.filter(x=>x.s===1&&!x.h).length;hist({n:R.name,ok,t:rs.length,p:Math.round(ok/rs.length*100)})}R.done=1;run();
 app.innerHTML=head(R.name)+`<main><div class="wrap"><h2>Результат</h2>${sums(Object.values(R.res))}<p class="lead">${[sk?`Пропущено: ${sk}.`:'',hn?`С подсказкой: ${hn}, они вернутся на повторение.`:'',!ids.length&&dn.length?'Ошибок нет. Проверь себя позже в режиме экзамена, чтобы дойти до 100%.':''].filter(Boolean).join(' ')}</p><div class="tools">${ids.length?`<button class="go" id="fix">Пройти ошибки ещё раз: ${ids.length}</button>`:''}<button id="hm">${R.g7?'Ко всем текстам':'На главную'}</button></div>${dn.length?brk(R.res):''}${bad.length?'<h2 style="margin:28px 0 12px">Разбор ошибок</h2>'+bad.map(review).join(''):''}</div></main>`;
 if(ids.length)$('#fix').onclick=()=>{const f=R.g7;study('Повторение ошибок',group(ids));if(f){R.g7=1;run()}};$('#hm').onclick=()=>go(R.g7?'gaps':'home');scrollTo(0,0)}
// ---------- events
for(const x of['pointerup','touchend','click','keydown'])addEventListener(x,Sound.unlock,{capture:true,passive:true});
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(b.id==='zt'){CFG.zo=!CFG.zo;CFG.at=now();local();put('settings',CFG);b.setAttribute('aria-pressed',CFG.zo);return toast(CFG.zo?'Карточки в вариантах включены: нажатие на иероглиф открывает карточку.':'Нажатие на вариант выбирает ответ.')}
 if(d.id){R.ans[d.id]=d.a??+d.n;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));run();upd()}
 else if(d.pp)toggle(d.pp,+$('.sk',b.parentElement).value||0);
 else if(d.rt){rate=+d.rt;CFG.rate=rate;local();document.querySelectorAll('[data-rt]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.rt===rate));Sound.setRate(rate)}
 else if(d.sk){const p=b.closest('.pl'),c=p.dataset.c,k=$('.sk',p);if(Sound.id===c&&!Sound.loop)Sound.seek(+k.value+ +d.sk);else{k.value=Math.max(0,Math.min(C[c].s,+k.value+ +d.sk));$('.tm',p).textContent=tt(+k.value)+' / '+tt(C[c].s);fill(p,+k.value,C[c].s)}}
 else if('rp'in d){const c=b.closest('.pl').dataset.c;Sound.stop();toggle(c,0)}
 else if('sp'in d||'sl'in d){const e=b.closest('.ln'),c=b.closest('.txt').dataset.c,lp='sl'in d,on=b.classList.contains('on');document.querySelectorAll('.sl.on').forEach(x=>x.classList.remove('on'));if(on){Sound.stop();paint(c)('ended',0,C[c].s);return}piece(c,+e.dataset.a,+e.dataset.b,lp);if(lp)b.classList.add('on')}
 else if(d.pf)piece(d.pf,+d.a,+d.b);
 else if(d.qa)playQ(d.qa);
 else if('qs'in d){const t=R.t[R.i];t.qs=1;b.closest('.hq').outerHTML=qline(t,t.it[0]);run()}
 else if(d.tx){const X=CFG.tx??={};X[d.tx]=X[d.tx]===false;local();document.querySelectorAll('.txt').forEach(e=>e.classList.toggle('h'+d.tx,X[d.tx]===false));document.querySelectorAll(`[data-tx="${d.tx}"]`).forEach(e=>e.setAttribute('aria-pressed',X[d.tx]!==false))}
 else if(d.w)word(d.w,d.wc,b);
 else if('wh'in d){CFG.wh=!CFG.wh;local();wordsPage()}
 
 else if(d.go)go(d.go);else if(d.g7)g7study([d.g7],'Часть 7: '+G7T[d.g7]);else if(d.g7x)g7exam(d.g7x);else if(d.v)go(d.v);else if(d.l)go('lesson-'+d.l);
 else if(b.id==='mix0')go('exam');else if(b.id==='rep')study('Повторение ошибок',pickn(view==='home'?due().filter(inEx):due(),20));else if(d.ty)study(TYPES[d.ty],pickn(byType()[d.ty],20));
 else if(b.id==='shr')share();else if(b.id==='cp')copy();else if(b.id==='snd')test();
 else if(b.id==='out'){if(R&&!R.done){run();toast('Место сохранено. Вернуться можно кнопкой «Продолжить».')}go(R?.g7?'gaps':R?.mode==='exam'?'exam':/^Урок (\d+)/.test(R?.name||'')?'lesson-'+RegExp.$1:'home')}
 else if(b.id==='go'){const s=saved();s?resume(s):go(nextV().id)}});
function word(w,c,b){if(WD[w])delete WD[w];else WD[w]={at:now(),x:c||'',...(PY[w]?{}:{y:ZI[w]?.r[0]||'',r:ZI[w]?.g||''})};local();put('words',{items:WD,at:now()});if(view==='words')return wordsPage();const on=!!WD[w];document.querySelectorAll('.wd[data-w]').forEach(e=>{if(e.dataset.w===w){e.classList.toggle('in',on);e.setAttribute('aria-pressed',on);$('i',e).textContent=on?'✓':'+'}});toast(on?'Слово в словаре.':'Слово убрано из словаря.')}
// Адреса: #home, #v1 … #a3, #lesson-11, #random. Во время занятия #task, кнопка «Назад» браузера возвращает на главную.
const mark=()=>{if(location.hash!=='#task')history.pushState?.(null,'','#task')};
function route(){const h=location.hash.slice(1);if(h==='task'){if(!R){const s=saved();s?resume(s):home()}return}if(R&&!R.done)run();if(byV[h])vpage(h);else if(h==='exam'||h==='random')examPage();else if(h==='lessons')lessonsPage();else if(h==='gaps')gapsPage();else if(h==='help')helpPage();else if(h==='words')wordsPage();else if(h==='stats')stats();else if(/^lesson-(1[1-9]|2[0-3])$/.test(h))lesson(h.slice(7));else home()}
addEventListener('hashchange',route);addEventListener('popstate',route);
const upd=()=>{const e=$('#em');if(e){const n=R.parts[R.p].t.flatMap(t=>t.it).filter(i=>R.ans[i]==null||R.ans[i]==='').length;e.textContent=n?`Без ответа: ${n}`:'Все ответы отмечены'}};
app.addEventListener('click',e=>{const l=e.target.closest('.hz .lt,.hy .lt,.hr .lt');if(l&&!e.target.closest('z-i'))l.classList.toggle('sh')});
app.addEventListener('input',e=>{if(e.target.matches('.sk')){const c=e.target.closest('.pl').dataset.c;if(Sound.id===c&&!Sound.loop)Sound.seek(+e.target.value);else{const p=e.target.closest('.pl');$('.tm',p).textContent=tt(+e.target.value)+' / '+tt(C[c].s);fill(p,+e.target.value,C[c].s)}return}if(e.target.dataset.id){R.ans[e.target.dataset.id]=e.target.value;run();upd()}});
app.addEventListener('change',e=>{if(e.target.id==='cpy'){CFG.py=e.target.checked;CFG.at=now();local();put('settings',CFG)}});
app.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.gap input')){const a=[...document.querySelectorAll('.gap input')];a[a.indexOf(e.target)+1]?.focus()}});
function resume(s){R=s;if(R.done)return R.mode==='exam'?result():home();view='run';mark();R.mode==='exam'?part():card1()}
// ---------- start
try{const o=JSON.parse(localStorage.getItem(LS)||'{}');G=o.G||{};V=o.V||{};CFG=o.CFG||{};ST=o.ST||{};HI=o.HI||[];WD=o.WD||{}}catch{}
setMode();rate=RATES.includes(CFG.rate)?CFG.rate:1;
const boot=d=>{d?.R?resume(d.R):route()};
// Запуск после card.js: расшифровке нужен разбор на слова
window.__start=()=>{window.claude?.hot?.snapshot?.(()=>({R}));window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
if(!app.querySelector('main button,nav'))route();};
(async()=>{const say=t=>{store=t;if($('#store'))$('#store').textContent=t},off=()=>{db=null;say('Прогресс сохраняется в этом браузере на этом устройстве.')};
 if(!window.claude?.use)return off();say('Подключаю сохранение…');const slow=setTimeout(()=>say('Прогресс сохраняется в этом браузере на этом устройстве.'),10000);
 try{const[d,u]=await Promise.all([window.claude.use('db'),window.claude.use('user')]),id=await u?.id();if(!d||!id)return off();const col='data/users/'+id,cp=x=>JSON.parse(JSON.stringify(x));
  const q=await d.collection(col).get(),docs={};q.docs.forEach(x=>docs[x.id]=cp(x.data()));db={doc:p=>d.doc(col+'/'+p)};
  const seen={};for(const k in docs)if(k.startsWith('lesson')){const o=docs[k].items||{};for(const i in o){seen[i]=o[i].at;if(!G[i]||o[i].at>=G[i].at)G[i]=o[i]}}
  for(const i in G)if(!seen[i]||G[i].at>seen[i])dirty.add(les(i));
  for(const k in docs)if(k.startsWith('variant-')){const v=k.slice(8);if(!V[v]||docs[k].at>=V[v].at)V[v]=docs[k]}
  for(const v in V)if(!docs['variant-'+v]||docs['variant-'+v].at<V[v].at)put('variant-'+v,V[v]);
  if((docs.settings?.at||0)>(CFG.at||0)){CFG={...CFG,...docs.settings};setMode()}
  for(const k in docs)if(k.startsWith('study-')){const o=docs[k].items||{};for(const i in o)if(!ST[i]||o[i].at>ST[i].at)ST[i]=o[i]}
  if(docs.words)WD={...docs.words.items,...WD};if(docs.history){const u=new Map([...docs.history.list,...HI].map(h=>[h.at,h]));HI=[...u.values()].sort((a,b)=>b.at-a.at).slice(0,60)}
  if(docs.run&&!docs.run.done&&docs.run.parts&&!saved()&&!R)try{localStorage.setItem(LS+'-run',JSON.stringify(docs.run))}catch{}
  flush();say('Прогресс сохраняется в твоём аккаунте Claude, на всех устройствах.');if(view==='home'&&!R)home();else if(view==='stats')stats()}catch{off()}finally{clearTimeout(slow)}})();
window.__L={studyNow:(n,t,o)=>study(n,t,o),lessT,stOf,totals,seg,word,get WD(){return WD},get HI(){return HI},get ST(){return ST},repaint:()=>part(),finishNow:()=>finish(),C,PY,GL,esc,toast,get CFG(){return CFG},useHint:id=>{(R.hint??={})[id]=1;run()},get R(){return R},get G(){return G},get V(){return V},pct,score,rec,ALL,byV,itemsOf,tracksOf,due,right,optsOf,tones,group,setItems,mix,pickn,get CORE(){return CORE},EXC,other,ruOf,get byLesson(){return byLesson},get EVERY(){return EVERY},FULL,MAIN,mode:a=>{CFG.all=a;setMode()}};
}
// ---------- увеличение картинки по нажатию
document.addEventListener('click',e=>{const z=document.getElementById('zoom');if(z){z.remove();return}const i=e.target.closest?.('.pics img');if(!i)return;const d=document.createElement('div');d.id='zoom';d.innerHTML=`<figure><img src="${i.getAttribute('src')}" alt="${i.alt}"><figcaption>${i.closest('figure').querySelector('figcaption')?.textContent||''}</figcaption></figure>`;document.body.append(d)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('zoom')?.remove()});
