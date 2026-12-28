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
const group=ids=>{const m=new Map();for(const id of ids){const x=it(id),k=/[tb]/.test(x.k)?x.c+x.k:id;m.has(k)?m.get(k).it.push(id):m.set(k,{c:x.c,it:[id],...(x.k==='p'?{pics:shuf([x.cl.p,...x.cl.px])}:{})})}return[...m.values()]};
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
const player=c=>`<div class="pl" data-c="${c}"><button class="go pp" data-pp="${c}" aria-label="Слушать запись">${svg('play')}</button><div class="pm"><input type="range" class="sk" min="0" max="${C[c].s}" step="0.1" value="0" aria-label="Перемотка"><div class="pt"><span class="ps">Слушать</span><span class="tm">0:00 / ${tt(C[c].s)}</span></div></div><div class="pc"><button data-sk="-3" aria-label="Назад на 3 секунды">−3 с</button><button data-sk="3" aria-label="Вперёд на 3 секунды">+3 с</button><button data-rp aria-label="Слушать сначала">↺ Сначала</button><div class="rs" role="group" aria-label="Скорость">${RATES.map(x=>`<button data-rt="${x}" aria-pressed="${x===rate}">${rl(x)}</button>`).join('')}</div></div></div>`;
let rate=1;
const paint=c=>(st,p,d)=>{follow(c,st,p);document.querySelectorAll(`.pl[data-c="${c}"]`).forEach(e=>{const b=$('.pp',e),on=st==='playing',k=st==='loading'?'wait':on?'pause':'play';if(b.dataset.k!==k){b.dataset.k=k;b.innerHTML=svg(k);b.setAttribute('aria-label',on?'Пауза':'Слушать запись')}const sk=$('.sk',e);if(sk!==document.activeElement||st!=='paused')sk.value=st==='ended'?0:p;sk.max=d;$('.tm',e).textContent=tt(st==='ended'?0:p)+' / '+tt(d);$('.ps',e).textContent={loading:'Загружаю запись…',playing:'Звучит',paused:'Пауза',ended:'Ещё раз',error:'Не удалось включить'}[st]})};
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
const STAT={1:['ok','Сверено с аудио','Два независимых распознавания дали ровно этот текст. Печатного текста учебника у приложения нет.'],2:['pa','Требует проверки','Распознавания расходятся. Спорное место отмечено волнистой линией, не заучивай его без проверки.'],3:['no','Не удалось достоверно распознать','Этот фрагмент лучше проверить на слух или по учебнику.']};
const spk=w=>w==='M'?'男':w==='F'?'女':'';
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
const origin=id=>{const x=it(id);if(x.k!=='q')return x.k==='p'?'картинка тренировочная':x.k==='y'||x.k==='v'?'':'задание тренировочное, по оригинальному аудио';return['вопрос тренировочный, по оригинальному аудио','вопрос из записи, варианты тренировочные','вопрос и варианты из записи учебника'][x.cl.q[x.i][5]]};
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
 if(x.k==='p')return`<div class="it"><div class="ab" role="group" aria-label="Картинка">${t.pics.map((e,i)=>`<button data-a="${esc(e)}" data-id="${id}" ${dis} aria-pressed="${a===e}">${L[i]}</button>`).join('')}</div></div>`;
 if(x.k==='t')return`<div class="it" data-it="${id}"><p class="qt zh">${n}. ${esc(c.t[x.i][0])}</p><div class="tf">${[[1,'✓ Верно'],[0,'✗ Неверно']].map(([v,s])=>`<button data-n="${v}" data-id="${id}" ${dis} aria-pressed="${a===v}">${s}</button>`).join('')}</div></div>`;
 const o=optsOf(id),q=x.k==='q'?qline(t,id):x.k==='y'?'<p class="qt">Какие тоны ты слышишь?</p>':x.k==='v'?'<p class="qt">Что значит слово, которое ты слышишь?</p>':'';
 return`<div class="it" data-it="${id}">${q}<div class="ops ${o.some(s=>s.length>9)?'wide':''}">${t.ord[id].map((k,i)=>`<button class="zh" data-n="${k}" data-id="${id}" ${dis} aria-pressed="${a===k}"><i>${L[i]}</i><span>${esc(o[k])}</span></button>`).join('')}</div></div>`}
function gapHTML(t,n0){const c=C[t.c],bs=t.it.map((id,k)=>({id,n:n0+k,b:c.b[it(id).i]}));let base=0,h='';for(const l of c.z.split(/(?=[MF]:)/)){const k=l.match(/^([MF]):/);let s=l,p=0,out='';for(const b of bs){const i=b.b[1]-base;if(i<0||i>=s.length)continue;out+=esc(s.slice(p,i))+`<sup>${b.n}</sup><input id="in-${b.id.replace(/\W/g,'_')}" data-id="${b.id}" value="${esc(R.ans[b.id]||'')}" ${t.fix?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Пропуск ${b.n}">`;p=i+b.b[0].length}out+=esc(s.slice(p));h+=`<div>${k?out.replace(/^[MF]:/,(k[1]==='M'?'男':'女')+'：'):out}</div>`;base+=l.length}return`<div class="gap zh">${h}</div>`}
const picsHTML=(ps,cs)=>`<div class="pics">${ps.map((e,i)=>`<figure>${pic(e,L[i],cs)}<figcaption>${L[i]}</figcaption></figure>`).join('')}</div>`;
const NOD=`<p class="nod"><span class="zh">本题1～5题中，答案没有“D”。</span><span lang="zh-Latn">Běn tí yī dào wǔ tí zhōng, dá'àn méiyǒu “D”.</span> В заданиях 1–5 ответа D нет (так в образце преподавателя).</p>`;
const isGap=t=>it(t.it[0]).k==='b';
const trackBody=(t,n)=>isGap(t)?gapHTML(t,n):t.it.map((id,k)=>itemHTML(t,id,n+k)).join('');
// ---------- pages
const LESS=[...Array(13)].map((_,i)=>String(i+11));
const EXTRA=DATA.sets.filter(s=>s.t==='q').flatMap(setItems),EVERY=[...new Set([...ALL,...EXTRA])],ESET=new Set(EVERY);
const byLesson=EVERY.reduce((o,id)=>((o[les(id)]??=[]).push(id),o),{});
const nextV=()=>VAR.find(v=>!V[v.id]?.n)||VAR.filter(v=>pct(v)<100).sort((a,b)=>pct(a)-pct(b))[0]||VAR[0];
const pc=ids=>{const x=pctOf(ids);return x>=100?100:x>0?Math.max(1,Math.min(99,Math.floor(x))):0};
const tile=(attr,name,p,sub,c='')=>`<button class="vc ${p===100?'done':''} ${c}" ${attr}><span class="nm">${name}</span><b>${p}%</b><div class="bar"><i style="width:${p}%"></i></div><small>${sub}</small></button>`;
const fmt=x=>String(Math.round(x*10)/10).replace('.',',');
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
const leave=()=>{Sound.stop();clearInterval(tm);skip=null;window.closeCard?.()};
const NAV={'home': ['Учёба', 'M3 9.5 12 4l9 5.5-9 5.5zM7 12.5V17c3 2 7 2 10 0v-4.5M21 9.5V15'], 'exam': ['Экзамен', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3'], 'words': ['Словарь', 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11'], 'stats': ['Прогресс', 'M4 20V11M10 20V4M16 20v-7M21 20H3']};
const shell=(tab,body)=>`<header class="bar0"><a class="lg" href="#home"><b>Listening</b><span>уроки 11–23</span></a><nav aria-label="Разделы">${Object.entries(NAV).map(([k,[n,d]])=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${n}</span></a>`).join('')}</nav></header><main class="pg">${body}</main>`;
const good=id=>m(id)>=80,passed=l=>byLesson[l].filter(good).length>=byLesson[l].length*.8;
const totals=()=>{let n=0,e=0,d=0;for(const id of EVERY){const g=G[id];if(g){d++;n+=g.n;e+=g.e}}return{n,e,d,p:n?Math.round((n-e)/n*100):0}};
const DAY=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'],when=t=>{const d=new Date(t),z=new Date;return(d.toDateString()===z.toDateString()?'сегодня':d.getDate()+' '+DAY[d.getMonth()])+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const hist=o=>{HI.unshift({at:now(),...o});HI=HI.slice(0,60);local();put('history',{list:HI,at:now()})};
const VOCAB=()=>Object.keys(WD).length;
function home(){leave();R=null;view='home';const op=pc(EVERY),d=due(),sv=saved(),T=totals(),dn=LESS.filter(passed).length;
 app.innerHTML=shell('home',`<section class="hero"><div class="ring" style="--v:${op}" role="img" aria-label="Готовность ${op}%"><span>${op}%</span></div><div><h1>Подготовка к Listening</h1><p>${T.d?`Решено ${T.d} из ${EVERY.length} заданий, верных ответов ${T.p}%.`:'Оригинальные записи учебника и задания в формате экзамена.'}</p><div class="tools">${sv?`<button class="go" id="go">Продолжить: ${esc(runName(sv))}</button>`:`<button class="go" id="mix0">Пройти экзамен</button>`}${d.length?`<button class="gh" id="rep">Повторить ошибки: ${d.length}</button>`:''}</div></div></section>
<div class="h2r"><h2>Уроки</h2><span class="mut">Пройдено ${dn} из 13</span></div><p class="mut">Внутри урока только задания тех типов, которые преподаватель показал на экране.</p><div class="grid sm">${LESS.map(l=>{const p=pc(byLesson[l]),e=d.filter(i=>les(i)===l).length;return tile(`data-l="${l}"`,'Урок '+l,p,e?`Повторить: ${e}`:byLesson[l].some(i=>G[i])?'Начат':'Не начат',passed(l)?'pass':'')}).join('')}</div>
<h2>Как заниматься</h2><ol class="how"><li><b>Урок.</b> Послушай запись, попробуй понять без текста, потом открой расшифровку.</li><li><b>Экзамен.</b> Запись звучит один раз, вопросы диктор задаёт вслух, как в записях учебника.</li><li><b>Ошибки.</b> Они возвращаются, пока не ответишь верно несколько раз.</li></ol>
<h2>Помощь</h2><details id="ns"><summary>Нет звука?</summary><p>Нажми кнопку: должно прозвучать слово 票 piào (билет).</p><div class="tools"><button id="snd">Проверить звук</button></div><p id="sr" class="note" hidden></p><p>Если тишина: проверь громкость и беззвучный режим телефона. В Telegram открой меню «⋯» и выбери «Открыть в браузере».</p></details><details><summary>Как считаются баллы и проценты</summary><p>Если на экзамене открыть карточку иероглифа, задание отмечается как решённое с подсказкой: баллы за него показаны отдельно, освоение не выше 25%, и оно вернётся на повторение. В тренировке карточки не влияют на результат.</p><p>Баллы и доля верных ответов показывают результат одной попытки. Процент на карточке показывает, насколько задания освоены.</p><p>Первый верный ответ даёт 80%. До 100% задание доходит после второго верного ответа в режиме экзамена, не раньше чем через 10 минут. Верный ответ сразу после ошибки даёт 60%, частичный 50%, ответ с подсказкой 25%, ошибка 0%. Всё, что ниже 80%, возвращается на повторение.</p><p>В пропусках полный балл дают иероглифы. Время и числа можно писать цифрами. Пиньинь или другой иероглиф с тем же звучанием даёт половину. Это правило тренажёра, а не требование преподавателя.</p><label class="ck"><input type="checkbox" id="cpy" ${CFG.py?'checked':''}> Засчитывать пиньинь с верными тонами полностью</label></details><details><summary>О карточках иероглифов</summary><p>Нажми на любой иероглиф: откроются пиньинь, перевод, сочетания, примеры и произношение. Кнопка 字 вверху задания выключает карточки внутри вариантов ответа, если удобнее отвечать нажатием на текст.</p><p>Примеры взяты из записей учебника. Если в записях такого иероглифа нет, пример отмечен как дополнительный. Объяснения написаны для этого тренажёра.</p><p class="cred">Произношение слогов: <a href="https://github.com/hugolpz/audio-cmn" target="_blank" rel="noopener">Audio-CMN</a>, дикторы Chen Wang и Yue Tan, Hugo Pierre Lopez, Nicolas Vion, лицензия CC BY-SA 4.0. Это отдельные записи, не аудио учебника.</p></details><details><summary>Откуда материалы и что проверено</summary><p>Звук вырезан без изменений из записей учебника 汉语听力教程 (Hànyǔ tīnglì jiàochéng, «Курс аудирования китайского языка»), 3-е издание, книга 1.</p><p>Полного печатного учебника у приложения нет, поэтому тексты записей сверены с самим звуком: каждую запись независимо распознавали несколько программ. Если они сошлись, стоит отметка «Сверено с аудио». Если нет, спорное место отмечено.</p><p>Вопросы и варианты ответов частью взяты из записей, частью составлены для тренировки. Что откуда, написано в разборе каждого задания.</p><p>В части 1 чёрно-белые фотографии и рисунки, как на образце преподавателя. Это тренировочные картинки, не страницы учебника. Чтобы увеличить картинку, нажми на неё.</p></details><details><summary>Авторы фотографий</summary><p class="mut">Фотографии с Flickr из наборов Open Images и COCO, обрезаны и переведены в чёрно-белый цвет. Рисунки часов, билетов, банка, ветра и иероглифов сделаны для этого приложения, шрифт LXGW WenKai.</p><p class="cred">${PCRED.map(x=>`<a href="${esc(x[2])}" target="_blank" rel="noopener">${esc(x[1]||'Flickr')}</a> (${x[3]})`).join(', ')}</p></details><section class="share"><h2>Заниматься вместе</h2><p>У каждого, кто откроет ссылку, свой прогресс.</p><div class="tools"><button id="shr">Поделиться</button><button id="cp">Скопировать ссылку</button><a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(LINK)}&text=${encodeURIComponent('Подготовка к Listening, уроки 11–23')}">Отправить в Telegram</a></div></section>
<p class="mut" id="store">${esc(store)}</p>`);scrollTo(0,0)}
const FMT=()=>`<table class="tb">${ORDER.map(k=>{const P=PARTS[k];return`<tr><td><span class="zh">${P.n}. ${P.zh}</span><div class="mut">${P.ru}</div></td><td>${P.pt} б.</td></tr>`}).join('')}</table>`;
const scope=()=>CFG.sc===23?23:21;
function examPage(){leave();R=null;view='exam';const nx=nextV(),sv=saved(),ex=HI.filter(h=>h.x).slice(0,3);
 app.innerHTML=shell('exam',`<h1>Экзамен</h1><p class="lead">70 вопросов, 90 баллов, около 30 минут. Запись звучит один раз, расшифровка закрыта до конца.</p>
<section class="big"><h2>Новый экзамен</h2><p>Каждый раз новый набор из разных уроков. Чаще попадает то, что ещё не освоено.</p><div class="seg" role="group" aria-label="Уроки"><button data-sc="21" aria-pressed="${scope()===21}">Уроки 11–21</button><button data-sc="23" aria-pressed="${scope()===23}">Уроки 11–23</button></div><p class="mut">На слайде преподавателя указаны уроки 11–21.</p><div class="tools"><button class="go" id="ex">Начать экзамен</button>${sv?`<button id="go">Продолжить: ${esc(runName(sv))}</button>`:''}<button id="st">Те же задания без экзамена</button></div></section>
${ex.length?`<h2>Последние результаты</h2>${hrows(ex)}`:''}
<h2>Готовые варианты</h2><p class="mut">Состав постоянный, удобно пройти ещё раз и сравнить.</p><div class="grid">${VAR.map(v=>tile(`data-v="${v.id}"`,'Вариант '+vnum(v),pct(v),V[v.id]?.n?`Экзамен: ${fmt(V[v.id].last)} из 90`:v.id[0]==='a'?'Уроки 22–23':'Уроки 11–21',v===nx?'nx':'')).join('')}</div>
<details open><summary>Структура экзамена</summary>${FMT()}<p><b>Точно со слайдов:</b> типы частей и баллы, уроки 11–21, запись звучит один раз, 1,5 минуты на чтение каждой части, варианты в части 3 в записи не читают, в заданиях 1–5 нет ответа D.</p><p><b>Предположительно:</b> число картинок в части 1 и длина пауз между записями. Части 6 на фотографиях нет, поэтому здесь 90 баллов.</p></details>`);
 $('#ex').onclick=()=>exam(mix());$('#st').onclick=()=>{const v=mix();study('Случайный набор',ORDER.flatMap(k=>tracksOf(v,k)))};scrollTo(0,0)}
const hrows=a=>`<div class="hl">${a.map(h=>`<div><span><b>${esc(h.n)}</b><small>${when(h.at)}${h.x?', экзамен':''}</small></span><span class="hv ${cls(h.p)}">${h.x?`${fmt(h.b)} из ${h.mx}`:`${h.ok} из ${h.t}`}<small>${h.p}%</small></span></div>`).join('')}</div>`;
function stats(){leave();R=null;view='stats';const T=totals(),d=due(),op=pc(EVERY),L0=LESS.map(l=>{const a=byLesson[l];let n=0,e=0;a.forEach(i=>{if(G[i]){n+=G[i].n;e+=G[i].e}});return{l,p:pc(a),n,e,r:n?Math.round((n-e)/n*100):null,d:d.filter(i=>les(i)===l).length,s:a.filter(i=>G[i]).length,t:a.length}});
 const hard=L0.filter(x=>x.n>=5&&x.e).sort((a,b)=>a.r-b.r).slice(0,3),K={};for(const i of EVERY)if(G[i]){const k=K[typ(i)]??={n:0,e:0};k.n+=G[i].n;k.e+=G[i].e}
 app.innerHTML=shell('stats',`<h1>Прогресс</h1><div class="stat"><div><b>${op}%</b><span>общая готовность</span></div><div><b>${LESS.filter(passed).length} из 13</b><span>уроков пройдено</span></div><div><b>${T.d}</b><span>заданий выполнено из ${EVERY.length}</span></div><div><b>${T.n?T.p+'%':'0'}</b><span>верных ответов</span></div><div><b>${T.e}</b><span>${plural(T.e,'ошибка','ошибки','ошибок')} всего</span></div><div><b>${d.length}</b><span>нужно повторить</span></div><div><b>${VAR.filter(v=>V[v.id]?.n).length} из 26</b><span>вариантов пройдено</span></div><div><b>${VOCAB()}</b><span>слов в словаре</span></div></div>
${d.length?`<div class="tools"><button class="go" id="rep">Повторить ошибки: ${d.length}</button></div>`:''}
<h2>По урокам</h2><p class="mut">Урок считается пройденным, когда решено верно не меньше 80% его заданий.</p><div class="lb0">${L0.map(x=>`<button data-l="${x.l}"><b>${x.l}</b><span class="bar"><i style="width:${x.p}%"></i></span><span class="pv">${x.p}%</span><small>${x.n?`верно ${x.r}%`:'не начат'}${x.d?`, повторить ${x.d}`:''}</small></button>`).join('')}</div>
<h2>Самые сложные уроки</h2>${hard.length?`<ul class="pls">${hard.map(x=>`<li>Урок ${x.l}: верно ${x.r}% ответов, ошибок ${x.e}</li>`).join('')}</ul>`:'<p class="mut">Появятся, когда в уроке будет хотя бы пять ответов.</p>'}
<h2>По типам заданий</h2>${Object.keys(K).length?`<table class="tb">${Object.entries(K).sort((a,b)=>b[1].e/b[1].n-a[1].e/a[1].n).map(([k,x])=>`<tr><td>Часть ${PNUM[k]}. ${TYPES[k]}</td><td>${Math.round((x.n-x.e)/x.n*100)}% верно<div class="mut">${x.e} ${plural(x.e,'ошибка','ошибки','ошибок')}</div></td></tr>`).join('')}</table>`:'<p class="mut">Пока нет ответов.</p>'}
<h2>Последние тренировки</h2>${HI.length?hrows(HI.slice(0,12)):'<p class="mut">Здесь появятся результаты тренировок и экзаменов.</p>'}
${d.length?`<details><summary>Задания на повторение</summary>${weak(d)}</details>`:''}`);scrollTo(0,0)}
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
function lesson(l){leave();R=null;view='l';const ids=byLesson[l],p=pc(ids),d=due().filter(i=>les(i)===l),o=lessT(l),all=Object.values(o).flat(),cnt=[0,0,0,0];all.forEach(t=>cnt[stOf(t)]++);
 app.innerHTML=head('Урок '+l,p+'%')+`<main><div class="wrap"><h2>Урок ${l}</h2><p class="lead">${ids.length} ${plural(ids.length,'задание','задания','заданий')}, решено верно ${ids.filter(good).length}.</p>
<div class="two"><button class="md go" id="ln"><b>Изучать</b><span>Послушать, открыть расшифровку, ответить. Начнём с первого неизученного.</span></button><button class="md" data-t="all"><b>Тренировка</b><span>До 20 случайных заданий, сначала новые и слабые.</span></button></div>${d.length?`<div class="tools" style="margin-top:12px"><button data-t="due">Повторить ошибки: ${d.length}</button></div>`:''}
<div class="stl">${STN.map((n,i)=>`<span class="sd s${i}">${n}: ${cnt[i]}</span>`).join('')}</div>
<h3>Все задания урока</h3>${Object.entries(o).filter(x=>x[1].length).map(([k,a])=>`<details class="pt0" ${CFG.op===l+k?'open':''} data-op="${l+k}"><summary><span>Часть ${PNUM[k]}. ${TYPES[k]}</span><small>${pc(a.flatMap(t=>t.it))}%, записей: ${a.length}</small></summary><div class="tl">${a.map((t,i)=>`<button data-ln="${k}" data-i="${i}"><i class="s${stOf(t)}" aria-label="${STN[stOf(t)]}"></i><span>${i+1}. ${tline(t)}</span><small>${tt(C[t.c].s)}</small></button>`).join('')}</div></details>`).join('')}</div></main>`;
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
const head=(t,r='')=>`<header class="sm"><div class="top"><button id="out" aria-label="Выйти">←<span> Выйти</span></button><b>${esc(t)}</b><span class="rt0">${R&&!R.done?`<button id="zt" aria-pressed="${CFG.zi!==false}" aria-label="Карточки иероглифов"><span>字</span></button>`:''}<b>${r}</b></span></div></header>`;
function vpage(id){leave();R=null;view='v';const v=byV[id],p=pct(v),s=V[id];app.innerHTML=head(vname(v),p+'%')+`<main><div class="wrap"><h2>${vname(v)}</h2><p class="lead">70 вопросов, 90 баллов.${s?.n?` Экзамен пройден ${s.n} ${plural(s.n,'раз','раза','раз')}, лучший результат ${fmt(s.best)}.`:''}</p>
<div class="two"><button class="md go" id="st"><b>Тренировка</b><span>Запись можно слушать сколько нужно. Ответ и разбор сразу.</span></button><button class="md" id="ex"><b>Экзамен</b><span>Запись звучит один раз. Около 30 минут, разбор в конце.</span></button></div>
<h3 style="margin-top:28px">Из чего состоит</h3><table class="tb">${ORDER.map(k=>{const P=PARTS[k],q=pc(tracksOf(v,k).flatMap(t=>t.it));return`<tr><td><span class="zh">${P.n}. ${P.zh}</span><div class="mut">${P.ru}</div></td><td>${P.pt} б.<div class="mut">${q}%</div></td></tr>`}).join('')}</table></div></main>`;
 $('#ex').onclick=()=>exam(v);$('#st').onclick=()=>study(vname(v),ORDER.flatMap(k=>tracksOf(v,k)));load(v.p1[0].c[0]);scrollTo(0,0)}
// ---------- exam
function exam(v){ R={mode:'exam',v:v.id,name:vname(v),ans:{},hint:{},p:0,parts:ORDER.map(k=>({k,t:prep(JSON.parse(JSON.stringify(tracksOf(v,k)))),ph:'read'}))};view='run';mark();
 part()}
// Случайный вариант: свежий набор из всех уроков, слабые и новые задания чаще.
function mix(){const mx=scope(),inS=c=>+les(c)<=mx,used=new Set(),w=id=>(G[id]?m(id)/100:.2)+Math.random()-(QA[id]?.7:0),v={id:'mix'},free=c=>!used.has(c);
 const pool=k=>ALL.filter(i=>it(i).k===k&&inS(i)).map(i=>({i,w:w(i)})).sort((a,b)=>a.w-b.w).map(x=>x.i);
 const gs=shuf(VAR.flatMap(x=>x.p1).filter(g=>g.c.every(inS)));v.p1=[gs[0],gs.find(g=>g!==gs[0]&&!g.c.some(c=>gs[0].c.includes(c))&&!g.pics.some(p=>gs[0].pics.includes(p)))||gs[1]];v.p1.forEach(g=>g.c.forEach(c=>used.add(c)));
 const lg=shuf([...new Set(VAR.map(x=>x.p7[0].c))].filter(c=>free(c)&&inS(c))).sort((a,b)=>(C[b].b.length>7)-(C[a].b.length>7))[0],ix=shuf(C[lg].b.map((_,i)=>i)).slice(0,10).sort((a,b)=>a-b);v.p7=[{c:lg,b:ix}];used.add(lg);let n=10-ix.length;
 for(const i of pool('b')){if(!n)break;const x=it(i);if(!free(x.c)||C[x.c].b.length>5)continue;v.p7.push({c:x.c,b:[x.i]});used.add(x.c);n--}
 v.p2=[];n=20;const T=new Map();for(const i of pool('t')){const x=it(i);T.set(x.c,[...(T.get(x.c)||[]),x.i])}const ts=[...T].filter(([c])=>free(c));for(const[c,s]of[...ts.filter(t=>t[1].length>3).slice(0,2),...ts.filter(t=>t[1].length<4)]){if(!n)break;const a=s.slice(0,n).sort((a,b)=>a-b);v.p2.push({c,s:a});used.add(c);n-=a.length}
 const qs=pool('q');for(const[k,z]of[['p4','D'],['p3','S']]){v[k]=[];for(const i of qs){if(v[k].length===10)break;const x=it(i);if(x.cl.k!==z||!free(x.c))continue;v[k].push([x.c,x.i]);used.add(x.c)}}
 v.p5=[];for(const i of pool('w')){if(v.p5.length===10)break;const c=it(i).c;if(free(c)){v.p5.push(c);used.add(c)}}
 return v}
let tm=0,skip=null;
const gapSec=t=>{const k=it(t.it[0]).k,n=t.it.length;return k==='t'?3+3*n:k==='q'?9:k==='b'?4+7*n:7};
function part(){leave();view='run';const P=R.parts[R.p],I=PARTS[P.k];(async()=>{for(const t of P.t){if(R?.parts?.[R.p]!==P)return;if(!t.done)await load(t.c);for(const i of t.it)if(QA[i])await load(i)}})();
 let n=1,h='',lg=-1;P.t.forEach((t,i)=>{if(t.pics&&P.k==='p1'&&t.g!==lg){lg=t.g;h+=(i?'</section>':'')+`<section><div class="stick">${picsHTML(t.pics,P.t.filter(x=>x.g===lg).map(x=>x.c))}</div>${lg===0?NOD:''}`}
  h+=`<div class="tk ${t.done?'past':''}" id="tk${i}"><div class="hd"><span>${P.k==='p2'||P.k==='p7'?'Запись '+(i+1):'№ '+(i+1)}</span><span class="tag">${t.done?'прозвучала':'ещё не звучала'}</span></div>${t.pics&&P.k!=='p1'?picsHTML(t.pics,[t.c]):''}${trackBody(t,n)}</div>`;n+=t.it.length});if(lg>=0)h+='</section>';
 app.innerHTML=head(R.name,`${R.p+1}/${R.parts.length}`)+`<main><div class="wrap"><div class="ins"><h2>${I.n?`Часть ${I.n}. `:''}<span class="zh" style="font-size:inherit">${I.zh}</span></h2><p style="margin-top:8px">${I.ru} <span class="mut">${I.pt?`${I.pt} баллов, ${I.o}.`:I.o+'.'}</span></p>${P.k==='p1'?'':'<p class="mut">Нажатие на иероглиф открывает карточку. На экзамене это подсказка: такое задание не засчитается как самостоятельное. Чтобы ответить, нажми на букву или рядом с текстом.</p>'}</div>${h}</div></main><div class="dock"><div id="ds"></div><button class="go" id="dk"></button></div>`;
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
 {const ids=Object.keys(R.res);hist({n:R.name,x:1,b:own,mx:max,ok:ids.filter(i=>R.res[i].s===1&&!R.res[i].h).length,t:ids.length,p:Math.round(own/max*100)})}
 if(R.v&&byV[R.v]){const o=V[R.v]??={n:0,best:0};o.n++;o.last=own;o.best=Math.max(o.best,own);o.at=now();put('variant-'+R.v,o)}
 flush();run();put('run',{done:1,at:now()});result()}
function result(all){view='res';const v=byV[R.v],bad=R.parts.flatMap(P=>P.t.flatMap(t=>t.it)).filter(i=>R.res[i].s<1||R.res[i].h),et={};bad.forEach(i=>et[typ(i)]=(et[typ(i)]||0)+1);
 let h='';for(const P of R.parts){const ts=P.t.filter(t=>all||t.it.some(i=>R.res[i].s<1||R.res[i].h));if(ts.length)h+=`<h2 style="margin:26px 0 12px">${PARTS[P.k].n?'Часть '+PARTS[P.k].n:'Повторение ошибок'}</h2>`+ts.map(t=>review(t)).join('')}
 app.innerHTML=head(R.name,'')+`<main><div class="wrap">${sums(Object.values(R.res))}<p class="lead">Результат: <b>${fmt(R.own??R.tot)} из ${R.max} баллов</b>.${R.own!=null&&R.own<R.tot?` Ещё ${fmt(R.tot-R.own)} за ответы с подсказкой, они не засчитаны как самостоятельные.`:''}${v?` Вариант освоен на ${pct(v)}%.`:''}</p>
<table class="tb">${R.parts.map((P,i)=>`<tr><td>${PARTS[P.k].n?'Часть '+PARTS[P.k].n+'. ':''}<span class="zh">${PARTS[P.k].zh}</span></td><td>${P.k==='rep'?`${P.t.flatMap(t=>t.it).filter(i=>R.res[i].s===1&&!R.res[i].h).length} из ${P.t.flatMap(t=>t.it).length}`:fmt(R.sum[i])+' из '+PARTS[P.k].pt}</td></tr>`).join('')}</table>${brk(R.res)}
${bad.length?`<p>Чаще всего ошибки и подсказки в заданиях «${TYPES[Object.entries(et).sort((a,b)=>b[1]-a[1])[0][0]]}». Они вернутся на повторение и чаще попадут в новые экзамены.</p>`:'<p>Ошибок нет. Чтобы закрепить на 100%, ответь верно ещё раз на экзамене, не раньше чем через 10 минут.</p>'}
<div class="tools">${bad.length?'<button class="go" id="fix">Повторить ошибки: '+bad.length+'</button>':''}<button id="hm">К экзаменам</button><button id="al">${all?'Только ошибки':'Показать все ответы'}</button></div>${h}</div></main>`;
 if(bad.length)$('#fix').onclick=()=>study('Повторение ошибок',group(bad));$('#hm').onclick=()=>go('exam');$('#al').onclick=()=>result(!all);scrollTo(0,0)}
const brk=res=>{const g=(f,n)=>{const o={};for(const i in res){const k=f(i),x=o[k]??={n:0,ok:0};x.n++;x.ok+=res[i].h?0:res[i].s}return Object.entries(o).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).map(([k,x])=>{const p=Math.round(x.ok/x.n*100);return`<div class="br"><span>${n(k)}</span><span class="bar"><i style="width:${p}%"></i></span><b class="${cls(p)}">${fmt(x.ok)}/${x.n}</b></div>`}).join('')};return`<div class="two brk"><section><h3>По урокам</h3>${g(les,k=>'Урок '+k)}</section><section><h3>По типам заданий</h3>${g(typ,k=>TYPES[k])}</section></div>`};
const sums=r=>{const hn=r.filter(x=>x.h&&x.s>0).length,ok=r.filter(x=>x.s===1&&!x.h).length,pa=r.filter(x=>x.s>0&&x.s<1&&!x.h).length,no=r.length-ok-pa-hn,p=r.length?Math.round(r.reduce((a,x)=>a+(x.h?0:x.s),0)/r.length*100):0;return`<div class="sum"><div class="big ${cls(p)}">${p}%</div><div><b class="ok">${ok}</b><span>верно</span></div><div><b class="no">${no}</b><span>${plural(no,'ошибка','ошибки','ошибок')}</span></div>${pa?`<div><b class="pa">${pa}</b><span>частично</span></div>`:''}${hn?`<div><b class="s25">${hn}</b><span>с подсказкой</span></div>`:''}</div>`};
// ---------- review
const WHY={empty:'Ответа не было.',pinyin:'Звуки и тоны верны, но нужны иероглифы.',notone:'Звуки верны, но нужны иероглифы.',same:'Звучит так же, но иероглифы другие.',one:'Почти верно: отличается один иероглиф.'};
const zl=w=>`<span class="zh">${words(w)}</span> <span class="y" style="color:var(--redt)">${esc(PY[w]||'')}</span>${GL[w]?` <span class="ru">${esc(GL[w])}</span>`:''}`;
function itemRev(t,id,n){const x=it(id),c=x.cl,a=R.ans[id],g=R.res[id],s=g.s,o=optsOf(id),mk=s===1?'<span class="res ok">✓ Верно.</span>':s?'<span class="res pa">◐ Частично.</span>':'<span class="res no">✗ Неверно.</span>',none=a==null||a==='';let q='',b='';
 if(x.k==='q'){const Q=c.q[x.i];q=zl(Q[0]);b=`${s<1&&!none?`<p>Твой ответ: ${zl(o[a])}</p>`:''}<p>Правильно: ${zl(o[Q[2]])}</p><p>${esc(Q[4])}</p>`}
 else if(x.k==='t'){const Q=c.t[x.i];q=zl(Q[0]);b=`<p>Правильно: <b>${Q[1]?'верно':'неверно'}</b>. ${esc(Q[3])}</p>`}
 else if(x.k==='p')b=`${s<1&&!none?`<p>Твой ответ: ${L[t.pics.indexOf(a)]}</p>`:''}<p>Правильно: ${L[t.pics.indexOf(c.p)]}</p><div class="pics" style="grid-template-columns:96px">${`<figure>${pic(c.p,'',[x.c])}</figure>`}</div>`;
 else if(x.k==='w')b=`${o.map((w,i)=>`<div class="${i===0?'ok':i===a?'no':''}">${i===0?'✓':i===a?'✗':'·'} ${zl(w)}</div>`).join('')}<p style="margin-top:8px">В записи звучит ${esc(PY[o[0]])}. Сравни тоны и начальные звуки.</p>`;
 else if(x.k==='b')b=`<p>${n}. ${none?'':`Твой ответ: <span class="zh">${esc(a)}</span>. `}Правильно: ${zl(c.b[x.i][0])}</p>`;
 else if(x.k==='y')b=`${s<1&&!none?`<p>Твой ответ: ${esc(o[a])}</p>`:''}<p>Правильно: <b>${esc(c.y)}</b></p>`;
 else b=`${s<1&&!none?`<p>Твой ответ: ${esc(o[a])}</p>`:''}<p>Правильно: ${esc(c.r)}</p>`;
 return`<div class="it">${q?`<p class="qt">${q}</p>`:''}<p>${mk} ${g.why?WHY[g.why]:''}${R.hint?.[id]?' С помощью подсказки, поэтому задание вернётся.':''}</p>${b}${place(id)}<p class="mut">${origin(id)}</p></div>`}
// Отрывок записи, где звучит ответ
const place=id=>{const x=it(id),S=seg(x.c),ev=evid(x.cl,[id]).filter(Boolean),h=S.s.filter(l=>ev.some(e=>l[1].includes(e)||e.includes(l[1])));if(!h.length||S.s.length<2)return'';return`<button class="pf" data-pf="${x.c}" data-a="${Math.min(...h.map(l=>l[4]))}" data-b="${Math.max(...h.map(l=>l[5]))}">▶ Слушать место с ответом</button>`};
const review=t=>`<div class="tk rv"><div class="hd"><span class="tag">${src(t.c)}</span></div>${player(t.c)}${t.it.map((id,k)=>itemRev(t,id,k+1)).join('')}${text(C[t.c],t.it,t.c)}<p class="mut" style="margin:8px 0 0">Жёлтым отмечено место с ответом. Нажми на любой иероглиф, чтобы открыть карточку.</p></div>`;
// ---------- training: одна запись на экране
function study(name,ts,o={}){if(!ts.length)return;R={mode:'study',name,ans:{},res:{},hint:{},i:o.i||0,...(o.learn?{learn:1}:{}),t:prep(JSON.parse(JSON.stringify(ts)))};view='run';mark();card1()}
const NAME={p:'Выбери картинку к записи',t:'Верно ли утверждение?',q:'Выбери правильный ответ',w:'Какое слово прозвучало?',b:'Заполни пропуски',y:'Определи тоны',v:'Выбери значение слова'};
function card1(){leave();view='run';const t=R.t[R.i],k=it(t.it[0]).k,last=R.i===R.t.length-1,n=R.t.filter(x=>x.fix).length;if(R.learn&&!stOf(t))setST(t,1);load(t.c).then(()=>{t.it.forEach(i=>QA[i]&&load(i));R?.t?.[R.i+1]&&load(R.t[R.i+1].c)});
 app.innerHTML=head(R.name,`${R.i+1} из ${R.t.length}`)+`<div class="bar line"><i style="width:${n/R.t.length*100}%"></i></div><main><div class="wrap">${t.fix?review(t):`<div class="tk"><p class="num">Задание ${R.i+1}</p><h2 class="ask">${NAME[k]}</h2>${player(t.c)}${t.pics?picsHTML(t.pics,[t.c]):''}${trackBody(t,1)}${k==='y'||k==='v'?'':`<div class="hint">${t.hint?'':`<button id="hn"><b>Показать расшифровку</b><small>Засчитается как подсказка</small></button>`}</div>`}<div id="hx">${t.hint?text(C[t.c],[],t.c):''}</div>${k==='p'||k==='y'||k==='v'?'':'<p class="mut tip">Нажми на любой иероглиф, чтобы открыть карточку. Чтобы ответить, нажми на букву или рядом с текстом.</p>'}</div>`}${R.learn?`<div class="ss" role="group" aria-label="Статус задания">${STN.map((n,i)=>i?`<button data-ss="${i}" aria-pressed="${stOf(t)===i}">${n}</button>`:'').join('')}${t.fix?'<button id="ag">Решить ещё раз</button>':''}</div>`:''}</div></main>
<div class="dock nav"><button id="pv" ${R.i?'':'disabled'} aria-label="Предыдущее задание">← Назад</button><div id="ds" class="mid">${t.fix?(t.it.every(i=>R.res[i].s===1)?'<b class="ok">✓ Верно</b>':'<b class="no">Есть ошибка</b>'):''}</div>${t.fix?`<button class="go" id="nx">${last?'Результат':'Дальше →'}</button>`:`<button id="sk">${last?'Закончить':'Пропустить'}</button><button class="go" id="nx">Проверить</button>`}</div>`;
 const step=()=>{if(last)summary();else{R.i++;card1()}};
 if($('#hn'))$('#hn').onclick=()=>{t.hint=1;t.it.forEach(i=>R.hint[i]=1);$('#hx').innerHTML=text(C[t.c],[],t.c);$('#hn').remove();run()};
 if($('#ag'))$('#ag').onclick=()=>{t.fix=0;t.hint=0;t.qs=0;t.it.forEach(i=>{delete R.ans[i];delete R.res[i];delete R.hint[i]});prep([t]);card1()};
 app.querySelectorAll('[data-ss]').forEach(b=>b.onclick=()=>{setST(t,+b.dataset.ss);app.querySelectorAll('[data-ss]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('#pv').onclick=()=>{R.i--;card1()};if($('#sk'))$('#sk').onclick=step;
 $('#nx').onclick=t.fix?step:()=>{const e=t.it.filter(i=>R.ans[i]==null||String(R.ans[i]).trim()==='');if(e.length){toast(e.length===t.it.length?'Сначала выбери или впиши ответ.':`Осталось ответить: ${e.length}.`);(document.querySelector(`[data-id="${e[0]}"]`)||app).focus?.();return}
  t.it.forEach(id=>{const g=score(id,R.ans[id]);if(R.hint[id])g.h=1;R.res[id]=g;rec(id,g.s,{hint:R.hint[id],study:1})});if(t.it.some(i=>R.res[i].s<1))setST(t,3);t.fix=1;flush();card1()};
 scrollTo(0,0);run()}
function summary(){leave();view='res';const dn=R.t.filter(t=>t.fix),bad=dn.filter(t=>t.it.some(i=>R.res[i].s<1||R.hint[i])),ids=bad.flatMap(t=>t.it.filter(i=>R.res[i].s<1||R.hint[i])),sk=R.t.length-dn.length,hn=Object.keys(R.hint).filter(i=>R.res[i]?.s===1).length;flush();if(dn.length&&!R.done){const rs=Object.values(R.res),ok=rs.filter(x=>x.s===1&&!x.h).length;hist({n:R.name,ok,t:rs.length,p:Math.round(ok/rs.length*100)})}R.done=1;run();
 app.innerHTML=head(R.name)+`<main><div class="wrap"><h2>Результат</h2>${sums(Object.values(R.res))}<p class="lead">${[sk?`Пропущено: ${sk}.`:'',hn?`С подсказкой: ${hn}, они вернутся на повторение.`:'',!ids.length&&dn.length?'Ошибок нет. Проверь себя позже в режиме экзамена, чтобы дойти до 100%.':''].filter(Boolean).join(' ')}</p><div class="tools">${ids.length?`<button class="go" id="fix">Пройти ошибки ещё раз: ${ids.length}</button>`:''}<button id="hm">На главную</button></div>${dn.length?brk(R.res):''}${bad.length?'<h2 style="margin:28px 0 12px">Разбор ошибок</h2>'+bad.map(review).join(''):''}</div></main>`;
 if(ids.length)$('#fix').onclick=()=>study('Повторение ошибок',group(ids));$('#hm').onclick=()=>go('home');scrollTo(0,0)}
// ---------- events
for(const x of['pointerup','touchend','click','keydown'])addEventListener(x,Sound.unlock,{capture:true,passive:true});
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(b.id==='zt'){CFG.zi=CFG.zi===false;CFG.at=now();local();put('settings',CFG);b.setAttribute('aria-pressed',CFG.zi);return toast(CFG.zi?'Карточки включены: нажми на любой иероглиф.':'Карточки в вариантах ответа выключены: нажатие на иероглиф выбирает ответ.')}
 if(d.id){R.ans[d.id]=d.a??+d.n;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));run();upd()}
 else if(d.pp)toggle(d.pp,+$('.sk',b.parentElement).value||0);
 else if(d.rt){rate=+d.rt;CFG.rate=rate;local();document.querySelectorAll('[data-rt]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.rt===rate));Sound.setRate(rate)}
 else if(d.sk){const p=b.closest('.pl'),c=p.dataset.c,k=$('.sk',p);if(Sound.id===c&&!Sound.loop)Sound.seek(+k.value+ +d.sk);else{k.value=Math.max(0,Math.min(C[c].s,+k.value+ +d.sk));$('.tm',p).textContent=tt(+k.value)+' / '+tt(C[c].s)}}
 else if('rp'in d){const c=b.closest('.pl').dataset.c;Sound.stop();toggle(c,0)}
 else if('sp'in d||'sl'in d){const e=b.closest('.ln'),c=b.closest('.txt').dataset.c,lp='sl'in d,on=b.classList.contains('on');document.querySelectorAll('.sl.on').forEach(x=>x.classList.remove('on'));if(on){Sound.stop();paint(c)('ended',0,C[c].s);return}piece(c,+e.dataset.a,+e.dataset.b,lp);if(lp)b.classList.add('on')}
 else if(d.pf)piece(d.pf,+d.a,+d.b);
 else if(d.qa)playQ(d.qa);
 else if('qs'in d){const t=R.t[R.i];t.qs=1;b.closest('.hq').outerHTML=qline(t,t.it[0]);run()}
 else if(d.tx){const X=CFG.tx??={};X[d.tx]=X[d.tx]===false;local();document.querySelectorAll('.txt').forEach(e=>e.classList.toggle('h'+d.tx,X[d.tx]===false));document.querySelectorAll(`[data-tx="${d.tx}"]`).forEach(e=>e.setAttribute('aria-pressed',X[d.tx]!==false))}
 else if(d.w)word(d.w,d.wc,b);
 else if('wh'in d){CFG.wh=!CFG.wh;local();wordsPage()}
 else if(d.sc){CFG.sc=+d.sc;CFG.at=now();local();put('settings',CFG);b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
 else if(d.v)go(d.v);else if(d.l)go('lesson-'+d.l);
 else if(b.id==='mix0')go('exam');else if(b.id==='rep')study('Повторение ошибок',pickn(due(),20));
 else if(b.id==='shr')share();else if(b.id==='cp')copy();else if(b.id==='snd')test();
 else if(b.id==='out'){if(R&&!R.done){run();toast('Место сохранено. Вернуться можно кнопкой «Продолжить».')}go(R?.mode==='exam'||view==='v'?'exam':'home')}
 else if(b.id==='go'){const s=saved();s?resume(s):go(nextV().id)}});
function word(w,c,b){if(WD[w])delete WD[w];else WD[w]={at:now(),x:c||'',...(PY[w]?{}:{y:ZI[w]?.r[0]||'',r:ZI[w]?.g||''})};local();put('words',{items:WD,at:now()});if(view==='words')return wordsPage();const on=!!WD[w];document.querySelectorAll('.wd[data-w]').forEach(e=>{if(e.dataset.w===w){e.classList.toggle('in',on);e.setAttribute('aria-pressed',on);$('i',e).textContent=on?'✓':'+'}});toast(on?'Слово в словаре.':'Слово убрано из словаря.')}
// Адреса: #home, #v1 … #a3, #lesson-11, #random. Во время занятия #task, кнопка «Назад» браузера возвращает на главную.
const mark=()=>{if(location.hash!=='#task')history.pushState?.(null,'','#task')};
function route(){const h=location.hash.slice(1);if(h==='task'){if(!R){const s=saved();s?resume(s):home()}return}if(R&&!R.done)run();if(byV[h])vpage(h);else if(h==='exam'||h==='random')examPage();else if(h==='words')wordsPage();else if(h==='stats')stats();else if(/^lesson-(1[1-9]|2[0-3])$/.test(h))lesson(h.slice(7));else home()}
addEventListener('hashchange',route);addEventListener('popstate',route);
const upd=()=>{const e=$('#em');if(e){const n=R.parts[R.p].t.flatMap(t=>t.it).filter(i=>R.ans[i]==null||R.ans[i]==='').length;e.textContent=n?`Без ответа: ${n}`:'Все ответы отмечены'}};
app.addEventListener('click',e=>{const l=e.target.closest('.hz .lt,.hy .lt,.hr .lt');if(l&&!e.target.closest('z-i'))l.classList.toggle('sh')});
app.addEventListener('input',e=>{if(e.target.matches('.sk')){const c=e.target.closest('.pl').dataset.c;if(Sound.id===c&&!Sound.loop)Sound.seek(+e.target.value);else $('.tm',e.target.closest('.pl')).textContent=tt(+e.target.value)+' / '+tt(C[c].s);return}if(e.target.dataset.id){R.ans[e.target.dataset.id]=e.target.value;run();upd()}});
app.addEventListener('change',e=>{if(e.target.id==='cpy'){CFG.py=e.target.checked;CFG.at=now();local();put('settings',CFG)}});
app.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.gap input')){const a=[...document.querySelectorAll('.gap input')];a[a.indexOf(e.target)+1]?.focus()}});
function resume(s){R=s;if(R.done)return R.mode==='exam'?result():home();view='run';mark();R.mode==='exam'?part():card1()}
// ---------- start
try{const o=JSON.parse(localStorage.getItem(LS)||'{}');G=o.G||{};V=o.V||{};CFG=o.CFG||{};ST=o.ST||{};HI=o.HI||[];WD=o.WD||{}}catch{}
rate=RATES.includes(CFG.rate)?CFG.rate:1;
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
  if((docs.settings?.at||0)>(CFG.at||0))CFG={...CFG,...docs.settings};
  for(const k in docs)if(k.startsWith('study-')){const o=docs[k].items||{};for(const i in o)if(!ST[i]||o[i].at>ST[i].at)ST[i]=o[i]}
  if(docs.words)WD={...docs.words.items,...WD};if(docs.history){const u=new Map([...docs.history.list,...HI].map(h=>[h.at,h]));HI=[...u.values()].sort((a,b)=>b.at-a.at).slice(0,60)}
  if(docs.run&&!docs.run.done&&docs.run.parts&&!saved()&&!R)try{localStorage.setItem(LS+'-run',JSON.stringify(docs.run))}catch{}
  flush();say('Прогресс сохраняется в твоём аккаунте Claude, на всех устройствах.');if(view==='home'&&!R)home();else if(view==='stats')stats()}catch{off()}finally{clearTimeout(slow)}})();
window.__L={studyNow:(n,t,o)=>study(n,t,o),lessT,stOf,totals,seg,word,get WD(){return WD},get HI(){return HI},get ST(){return ST},repaint:()=>part(),finishNow:()=>finish(),C,PY,GL,esc,toast,get CFG(){return CFG},useHint:id=>{(R.hint??={})[id]=1;run()},get R(){return R},get G(){return G},get V(){return V},pct,score,rec,ALL,byV,itemsOf,tracksOf,due,right,optsOf,tones,group,setItems,mix,pickn,byLesson,EVERY};
}
// ---------- увеличение картинки по нажатию
document.addEventListener('click',e=>{const z=document.getElementById('zoom');if(z){z.remove();return}const i=e.target.closest?.('.pics img');if(!i)return;const d=document.createElement('div');d.id='zoom';d.innerHTML=`<figure><img src="${i.getAttribute('src')}" alt="${i.alt}"><figcaption>${i.closest('figure').querySelector('figcaption')?.textContent||''}</figcaption></figure>`;document.body.append(d)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('zoom')?.remove()});
