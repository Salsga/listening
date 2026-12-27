(()=>{
const $=(s,e=document)=>e.querySelector(s),app=$('#app'),sheet=$('#sheet'),veil=$('#veil'),LS='speaking-final-v1',now=()=>Date.now();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`),jget=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1e3));return`${s/60|0}:${String(s%60).padStart(2,'0')}`};
const MIN=6e4,ST=[['Самые сложные слова',7],['Основные темы',5],['Все вопросы и ответы',12],['Устная проверка',6]],IDS=Object.keys(F.I),NV=F.V.length;
const TEACH='附近 旁边 还是 怎么 又 价钱 可以 现在 便宜 有一点儿 教 送'.split(' ');
const CHECK=['附近 对面 旁边 抽屉 台灯 书包 圆珠笔 铅笔 教学楼 办公楼 图书馆 留学生 宿舍楼 运动场 教室 邮局 药店 银行 超市 电影院 医院 大夫 记者 司机','售货员 经理 年纪 家庭 介绍 工作 一刻 差 起床 早饭 周末 见面 左右 大概 一共 价钱 便宜 质量 牌子 样子 饮料 米饭 鱼香肉丝 麻婆豆腐','酸辣汤 烧鹅 食物 巧克力 水果 西红柿 尝尝 听说 有意思 骑车 地铁 公共汽车 出租车 机票 季节 秋天 冬天 技术 舒服 乱 或者 不过 应该 有一点儿'].map(x=>x.split(' '));
const HARDSET=new Set([...CHECK.flat(),...TEACH]);
const KN={r:'Чтение вслух',w:'Предложение со словом',p:'Диалог по картинке',t:'Рассказ по теме'},KD={r:'Прочитай вслух',w:'Составь предложение с этим словом',p:'Закончи диалог по картинке',t:'Расскажи на тему'};
const ZK={r:'朗读句子',w:'根据所给的词造句',p:'看图完成对话',t:'从所给话题中选出一个，说一说'};
const vn=v=>v>108&&v<115?'Финальный '+(v-108):'Вариант '+(v>114?v-6:v);
const VO=F.V.map((_,i)=>i+1).sort((a,b)=>{const f=i=>i>108&&i<115;return f(a)-f(b)||a-b});

// ---------- состояние. h: сложное (слово или задание -> время), ok: снято со сложных, chk: входная проверка, imp: перенесённые ошибки
let S={v:1,run:null,h:{},ok:{},chk:null,imp:{t:{},w:{}},c:{},snd:1,py:0,runs:0,used:[]};
{const o=jget(LS);if(o?.v===1)S={...S,...o}}
let lost=false;const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{if(!lost){lost=true;toast('Браузер не разрешает сохранять прогресс. Открой страницу в обычном окне, не в приватном.')}}};
const b64=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un64=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function importHash(){const m=location.hash.match(/^#h=([\w-]+)/);if(!m)return;try{const o=JSON.parse(un64(m[1]));for(const id in o.t||{}){const x=o.t[id];if(F.I[id]&&Array.isArray(x)&&!(S.imp.t[id]?.[1]>=x[1]))S.imp.t[id]=[+x[0]||0,+x[1]||0]}for(const w in o.w||{})if(F.W[w])S.imp.w[w]=Math.max(S.imp.w[w]||0,Math.min(30,+o.w[w]||0));for(const k in o.c||{})if(F.I[k]?.n?.v[o.c[k]]&&!S.c[k])S.c[k]=String(o.c[k]);save()}catch{}}
importHash();

// ---------- что даётся трудно: ошибки из основного тренажёра, тренажёра слов, перенос и отметки здесь
let TS={},WS={},WHY={},EV=0;
function rank(){TS={};WS={};WHY={};EV=0;const G=jget('speaking-v2')?.G||{},P=jget('cvgt-v1')||{};
 for(const id of IDS){const g=G[id],m=S.imp.t[id];let s=null,n=0;if(g&&(!m||g.at>=m[1])){s=g.s;n=(g.h||[]).filter(x=>x<80).length}else if(m){s=m[0];n=1}
  let v=s==null?0:s<80?(100-s)/20+n:s<100?1:Math.min(1.5,n*.5);if(S.h[id])v+=6;else if(S.ok[id]>(g?.at||m?.[1]||0))v=0;if(v)TS[id]=v}
 const why=(w,t,p)=>{if(!WHY[w]||WHY[w][1]<p)WHY[w]=[t,p]};const add=(w,n,t,p=n)=>{if(!F.W[w])return;WS[w]=(WS[w]||0)+n;why(w,t,p)};
 for(const w in P.w||{}){const c=P.w[w],e=k=>+c?.[k]?.[2]||0,low=k=>c?.[k]?.[3]&&c[k][0]<1?1:0,rd=e('r')*3+low('r')*2,mem=e('k')*2+e('t')*2+low('k')+low('t'),au=e('a')+e('u');
  if(rd+mem+au>0&&F.W[w]){EV++;if(rd)add(w,rd,'Раньше ошибался в чтении или тоне');if(mem)add(w,mem,'Раньше забывал');if(au)add(w,au,'Раньше ошибался')}}
 for(const w in P.f||{})if(P.f[w]?.[0]){add(w,3,'Ты добавил в повторение');EV++}
 for(const w in S.imp.w)add(w,S.imp.w[w],'Раньше ошибался');
 for(const id in TS){if(TS[id]<2)continue;const o=F.I[id];if(o.k==='w'){const w={'A 还是 B':'还是','又……又……':'又'}[o.w]||o.w;add(w,TS[id]+3,'Не получалось составить предложение')}
  for(const l of o.l)for(const[w]of l.s)if(HARDSET.has(w))add(w,1.2,'Из фразы, где была ошибка')}
 if(S.chk){for(const w of S.chk.bad)add(w,7,'Не прочитал сразу на проверке');for(const w of S.chk.ok)if((WS[w]||0)<5)delete WS[w]}
 for(const w of TEACH)if(!WS[w]&&!S.chk?.ok.includes(w)&&!S.ok[w]){WS[w]=.5;WHY[w]=['Слово из списка преподавателя',0]}
 for(const w in S.h)if(F.W[w])add(w,8,'Ты отметил как сложное',99);for(const w in S.ok)if(!S.h[w]&&F.W[w]&&WS[w])WS[w]*=.3}
const words=()=>Object.keys(WS).filter(w=>WS[w]>=.5).sort((a,b)=>WS[b]-WS[a]).slice(0,36),tasks=()=>Object.keys(TS).filter(i=>TS[i]>=2).sort((a,b)=>TS[b]-TS[a]);
const hard=k=>!!S.h[k];
function mark(k,on=true){if(on){S.h[k]=now();delete S.ok[k]}else{delete S.h[k];S.ok[k]=now()}save()}

// ---------- разметка
const IC={snd:'<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.200a8.200 8.200 0 0 1 0 11.600"/></svg>',star:'<svg viewBox="0 0 24 24"><path d="m12 3.800 2.500 5.200 5.700.800-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.800z"/></svg>',back:'<svg viewBox="0 0 24 24"><path d="m14.500 5-7 7 7 7"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M9 5.500v13M15 5.500v13"/></svg>',play:'<svg viewBox="0 0 24 24"><path d="M8 5.500v13l10-6.500z"/></svg>',more:'<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg>',grid:'<svg viewBox="0 0 24 24"><path d="M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z"/></svg>',mic:'<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6.500a3 3 0 0 0-6 0V12a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21"/></svg>'};
const CT=['','M14 9H86','M16 27Q52 24 84 6','M14 12Q40 36 56 27T88 11','M16 5 84 29'];
const contour=t=>`<div class="ct" aria-hidden="true">${[...t].map(x=>`<svg viewBox="0 0 100 34" preserveAspectRatio="xMidYMid meet">${+x?`<path d="${CT[x]}"/>`:'<circle cx="50" cy="20" r="5"/>'}</svg>`).join('')}</div>`;
const sbtn=(t,k='')=>{const v=Array.isArray(t)?t.join('|'):t,u=(Array.isArray(t)?t:[t]).some(Snd.unv);return`<div><div class="snd"><button class="btn" data-say="${esc(v)}">${IC.snd}Слушать</button><button class="btn" data-say="${esc(v)}" data-r=".62">Медленно</button>${k}</div>${u?'<p class="unv">Озвучка здесь не подтверждена проверкой. Сверяйся с пиньинем.</p>':''}</div>`};
// пиньинь во фразах включает одна кнопка (S.py); в карточках «Я совсем забыл» он виден всегда (FP)
let FP=false;const pyOn=()=>FP||!!S.py;
const seg=(s)=>`<span class="ln" lang="zh-CN">${s.map(([w,p,e])=>`<button class="tk" tabindex="-1" data-w="${esc(w)}"><span class="hz">${esc(w)}</span>${pyOn()&&p?`<i>${esc(p)}</i>`:''}</button>${e?`<span class="pn">${esc(e)}</span>`:''}`).join('')}</span>`;
const W=w=>F.W[w]||F.X[w];
const wcard=(w,o={})=>{const[py,ru,ex,t]=W(w);return`<div class="word" style="--n:${Math.max(w.length,2)}"><div class="hz" lang="zh-CN">${esc(w)}</div>${o.t?contour(t):''}${o.p?`<div class="py">${esc(py)}</div><div class="ru">${esc(ru)}</div>`:''}${o.x&&ex?`<p class="ex">${esc(ex)}</p>`:''}</div>`};
// ответ к задании t с выбранными фактами о себе
const fact=id=>{const v=F.I[id].n.v;return v[S.c[id]]?S.c[id]:defC(id)};
let CC=null;const defC=id=>{const n=F.I[id].n;CC??=jget('speaking-v2')?.C||{};const p=CC[id]||{},k=(n.o||[]).map((_,i)=>+p['ab'[i]]||0).join();return n.v[k]?k:Object.keys(n.v)[0]};
const ans=id=>{const o=F.I[id];return o.k==='t'?o.n.v[fact(id)].l:o.l.filter(l=>!l.q)},ansru=id=>{const o=F.I[id];return o.k==='t'?o.n.v[fact(id)].r:ans(id).map(l=>l.r).join(' ')};
const slots=id=>{const o=F.I[id],n=o.n;if(!n?.o)return'';const c=fact(id).split(',');return`<details><summary>Изменить под себя</summary>${n.o.map(([t,a],k)=>`<p class="sm mut">${esc(t)}</p><div class="sl">${a.map((x,i)=>`<button data-act="fact" data-id="${id}" data-k="${k}" data-n="${i}" aria-pressed="${+c[k]===i}">${esc(x[1])}</button>`).join('')}</div>`).join('')}</details>`};
// вопрос. open: показать ответ; py: пиньинь в вопросе
function qa(id,open){const py=pyOn();const o=F.I[id],a=()=>ans(id);let q='',r='';
 if(o.k==='r')r=`<div class="ans" style="--fs:${o.l[0].h.length>26?27:o.l[0].h.length>14?31:36}px">${seg(o.l[0].s)}${open?`<p class="rr">${esc(o.l[0].r)}</p>`:''}</div>${o.o&&open?`<p class="sm mut">${esc(o.o)}</p>`:''}`;
 if(o.k==='w'){q=`<div class="word" style="--n:6"><div class="hz" style="font-size:52px" lang="zh-CN">${esc(o.w)}</div>${py||open?`<div>${py?`<span class="py" style="font-size:21px">${esc(o.wp)}</span> `:''}${open?`<span class="mut">${esc(o.wr)}</span>`:''}</div>`:''}</div>`;r=open?`<div class="ans me" style="--fs:36px;margin-left:0">${seg(a()[0].s)}<p class="rr">${esc(a()[0].r)}</p></div>`:''}
 if(o.k==='p'){q=`<img class="pic" src="../speaking/img/${id}.jpg" alt="${esc(o.d)}">`;r=`<div class="dl" style="margin-left:${o.l.some(l=>l.n)?12:14}px">${o.l.map(l=>`<div class="sp ${l.q?'giv':'me'}" ${l.n?'':'style="grid-template-columns:1fr"'}>${l.n?`<b>${l.n}</b>`:''}<div>${l.q?`<div class="pl">${seg(l.s)}<button class="ic" data-say="${esc(l.h)}" aria-label="Послушать вопрос">${IC.snd}</button></div>${open?`<p class="rr">${esc(l.r)}</p>`:''}`:open?seg(l.s)+(open?`<p class="rr">${esc(l.r)}</p>`:''):l.gap?`<span class="ln hz" style="font-size:27px;align-items:end">${esc(l.gap).replace(/_+/,'<span class="gap"></span>')}</span>`:`<span class="gap"></span>${/？$/.test(l.h)?'<span class="hz" style="font-size:27px">？</span>':''}`}</div></div>`).join('')}</div>${o.o&&open?`<p class="sm mut">${esc(o.o)}</p>`:''}`}
 if(o.k==='t'){const l=o.l[0];q=`<div class="giv"><div class="pl">${seg(l.s)}<button class="ic" data-say="${esc(l.h)}" aria-label="Послушать вопрос">${IC.snd}</button></div>${open?`<p class="rr mut" style="margin-top:4px">${esc(l.r)}</p>`:''}</div>`;r=open?`<div class="ans me dl" style="margin-left:0;gap:6px;--fs:31px">${a().map(x=>seg(x.s)).join('')}<p class="rr">${esc(ansru(id))}</p></div>${slots(id)}`:''}
 return q+r}
const sayOf=id=>ans(id).map(l=>l.h);
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',4200)}
async function say(t,rate=1,btn){const r=await Snd.play(t,rate);if(r==='net')toast('Звук не загрузился. Проверь интернет и нажми ещё раз.');else if(r==='tap'&&btn)toast('Нажми «Слушать» ещё раз.');else if(r==='none')toast('Для этой фразы нет проверенной записи.');return r}

// ---------- время. Часы идут, только когда страница открыта и нет паузы
let on=false,paused=false,last=0,lock=null;
const R=()=>S.run,left=()=>30*MIN-R().el;
function budget(st){const n=ST.slice(st).reduce((a,x)=>a+x[1],0);return Math.max(MIN,left()*ST[st][1]/n)}
function tick(){const t=now(),d=Math.min(1500,t-last);last=t;if(!on||paused||document.hidden||!R()||R().st>3)return;const r=R();r.el+=d;r.se+=d;if(cd&&!cd.done){cd.t+=d;ring()}
 const c=$('#clk');if(c){c.textContent=mmss(left());c.classList.toggle('lo',left()<2*MIN)}const s=$('#stl');if(s)s.textContent=stl();
 if(r.se>=r.sb&&!r.ov){r.ov=1;save();over()}if(t-sv>4e3){sv=t;save()}}
let sv=0;setInterval(tick,250);
const stl=()=>{const r=R(),x=r.sb-r.se;return x>0?`ещё ${mmss(x)} на этап`:'время этапа вышло'};
addEventListener('visibilitychange',()=>{last=now();if(document.hidden){save();Snd.stop();autoOff()}else wake()});addEventListener('pagehide',save);
const wake=async()=>{try{if(on&&!document.hidden&&(!lock||lock.released))lock=await navigator.wakeLock?.request('screen')}catch{}};

// ---------- этапы
const prog=i=>{const r=R();if(!r)return 0;if(r.dn[i])return 100;if(i===0)return r.w?100*r.w.done.length/Math.max(1,r.w.n):0;if(i===1)return r.t?100*Math.min(r.t.i,F.topics.length)/F.topics.length:0;if(i===2)return 100*Object.keys(r.q.seen).length/IDS.length;return r.o?100*Math.min(r.o.i,r.o.list.length)/r.o.list.length:0};
const total=()=>Math.round(ST.reduce((a,x,i)=>a+prog(i)*x[1],0)/30);
function start(){Snd.stop();rank();S.run={v:1,at:now(),st:0,el:0,se:0,sb:7*MIN,ov:0,dn:{},w:null,t:null,q:{order:order(),i:0,seen:{}},o:null,miss:{}};S.runs++;enter(0)}
function enter(i){const r=R();autoOff();cd=null;stopMic();r.st=i;r.se=0;r.ov=0;if(i<4){r.sb=budget(i);if(i===0&&r.dn[0]){r.w=null}r.dn[i]=0}
 if(i===1&&(!r.t||r.t.i>=r.t.order.length))r.t={order:torder(),i:0};if(i===2&&r.q.i>=r.q.order.length)r.q={order:order(),i:0,seen:r.q.seen};if(i===3&&(!r.o||r.o.end))ticket();on=true;paused=false;last=now();save();wake();draw(1)}
let next=function(){const r=R();r.dn[r.st]=1;if(r.st===3){r.st=4;on=false;save();return draw(1)}enter(r.st+1)}
function over(){const b=$('.ft');if(!b||$('.over'))return;b.insertAdjacentHTML('afterbegin',`<div class="over"><span>Время этапа вышло.</span><span style="display:flex;gap:16px"><button data-act="more">Ещё 2 минуты</button><button data-act="stage">${R().st<3?'Дальше':'Закончить'}</button></span></div>`)}
// 1. слова: показ, потом по памяти с линией тона, потом совсем без подсказки
function winit(){const L=words(),q=[];for(let i=0;i<L.length;i+=4){const b=L.slice(i,i+4);b.forEach(w=>q.push([w,0]));b.forEach(w=>q.push([w,1]))}R().w={q,n:L.length,done:[],miss:{},open:0};save()}
const wcur=()=>R().w.q[0];
function wdone(w){const x=R().w;if(!x.done.includes(w))x.done.push(w);x.q=x.q.filter(a=>a[0]!==w)}
function wans(ok){const x=R().w,[w,m]=x.q.shift();x.open=0;if(m===0)x.q=x.q;else if(ok){const n=x.miss[w]||0;if(n>0){x.miss[w]=n-1;x.q.splice(Math.min(5,x.q.length),0,[w,2])}else wdone(w)}else{x.miss[w]=1;R().miss[w]=1;mark(w);x.q.splice(Math.min(3,x.q.length),0,[w,x.q.length>1?1:2])}if(!x.q.length){save();return next()}save();draw()}
// 2. темы: сначала те, где больше трудных слов
const torder=()=>F.topics.map((t,i)=>[t.all.reduce((a,w)=>a+(WS[w]>1?WS[w]:0),0)/t.all.length,i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(x=>x[1]);
// 3. все вопросы: сначала трудные, потом по главным вариантам, вместе в них весь материал
function order(){const o=tasks();const s=new Set(o),K=[...F.K].sort((a,b)=>F.V[b-1].filter(i=>s.has(i)).length-F.V[a-1].filter(i=>s.has(i)).length);for(const v of K)for(const i of F.V[v-1])s.add(i);for(const i of IDS)s.add(i);return[...s]}
const vdone=()=>{const s=R()?.q.seen||{};return F.V.filter(v=>v.every(i=>s[i])).length};
let PM=false; // тренажёр по картинкам: S.pm={q:[задания],n,miss:{},open}
let VM=null,auto=0,atok=0; // VM: просмотр одного варианта {v,i}
const qid=()=>VM?F.V[VM.v-1][VM.i]:R().q.order[Math.min(R().q.i,R().q.order.length-1)];
function qmove(d){const r=R();if(d>0){r.q.seen[qid()]=1}if(VM){VM.i+=d;if(VM.i<0||VM.i>=F.V[VM.v-1].length){if(VM.i<0){VM.i=0}else{const n=VO[VO.indexOf(VM.v)+1];if(n)VM={v:n,i:0,b:VM.b};else{VM.i--;toast('Это последний вариант.')}}}save();return draw(1)}
 r.q.i=Math.max(0,r.q.i+d);if(r.q.i>=r.q.order.length){save();return next()}save();draw(1)}
function autoOff(){atok++;if(auto){auto=0;const b=$('[data-act=auto]');if(b)b.textContent='Авто'}}
async function autoRun(){const n=++atok;auto=1;for(;;){if(n!==atok||(R().st!==2&&!VM))return;const id=qid(),t=now(),r=await say(sayOf(id));if(n!==atok)return;if(r!=='ok'){autoOff();return}await new Promise(k=>setTimeout(k,Math.max(1100,(now()-t)*.9)));if(n!==atok)return;while(paused||!sheet.hidden){await new Promise(k=>setTimeout(k,300));if(n!==atok)return}const i=VM?0:R().q.i+1;if(!VM&&i>=R().q.order.length){autoOff();return qmove(1)}qmove(1)}}
// 4. устная проверка: билет, где больше всего трудных заданий
let cd=null;const LIM={r:22,w:25,p:25,t:45};
function ticket(){const sc=v=>v.reduce((a,i)=>a+(TS[i]||0)+(R().miss[i]?4:0),0),L=F.V.map((v,i)=>[S.used.includes(i+1)?-1:sc(v)+Math.random()*.5,i+1]).sort((a,b)=>b[0]-a[0]),v=L[0][1];S.used=[...S.used,v].slice(-100);const s=F.V[v-1];R().o={v,list:[...s.slice(0,8),s.slice(8)],i:0,open:0,log:{},r2:0}}
const oid=()=>{const x=R().o.list[R().o.i];return Array.isArray(x)?null:x};
function ograde(g){const o=R().o,id=oid();o.log[id]=g;if(g<2){mark(id);R().miss[id]=1}else if(S.h[id]&&g===2&&o.r2)mark(id,false);o.i++;o.open=0;cd=null;
 if(o.i>=o.list.length){const b=Object.keys(o.log).filter(i=>o.log[i]<2);if(b.length&&!o.r2&&left()>40e3){o.r2=1;o.list=o.list.concat(b);toast('Теперь ещё раз то, где ты запнулся.')}else{o.end=1;save();return next()}}save();draw(1)}
function ring(){const e=$('.ring');if(!e||!cd)return;const x=cd.l*1e3-cd.t;e.style.setProperty('--p',Math.max(0,100*x/(cd.l*1e3)));const s=Math.max(0,Math.ceil(x/1e3));e.textContent=s;if(x<=0&&!cd.done){cd.done=1;e.classList.add('z')}}

// ---------- микрофон: распознаёт слова, тоны не оценивает
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let mic=null,heard=null;
const DG='零一二三四五六七八九',cn=n=>{n=+n;if(n<10)return DG[n];if(n<20)return'十'+(n%10?DG[n%10]:'');if(n<100)return DG[n/10|0]+'十'+(n%10?DG[n%10]:'');if(n<1e3)return DG[n/100|0]+'百'+(n%100?(n%100<10?'零':'')+cn(n%100):'');if(n<1e4)return(n/1e3|0)===2?'两千'+(n%1e3?cn(n%1e3):''):DG[n/1e3|0]+'千'+(n%1e3?cn(n%1e3):'');return String(n)};
const norm=t=>String(t).replace(/(\d{1,2})[:：](\d\d)/g,(_,a,b)=>(+a===2?'两':cn(a))+'点'+(+b?(b[0]==='0'?'零':'')+cn(b):'')).replace(/(\d+)\.(\d)\d?\s*(元|块)?/g,(_,a,b)=>(a==='2'?'两':cn(a))+'块'+DG[b]).replace(/\d+/g,cn).replace(/元/g,'块').replace(/[^\u4e00-\u9fff]/g,'');
let pp=null;const loadPy=()=>pp??=new Promise(r=>{const s=document.createElement('script');s.src='../speaking/pinyin-pro.js';s.onload=()=>r(window.pinyinPro);s.onerror=()=>{pp=null;r(null)};document.head.append(s)});
function lcs(a,b){const n=a.length,m=b.length,d=Array.from({length:n+1},()=>Array(m+1).fill(0));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);const o=[];let i=0,j=0;while(i<n&&j<m)if(a[i]===b[j]){o[i++]=1;j++}else if(d[i+1][j]>=d[i][j+1])i++;else j++;return o}
function stopMic(){if(mic){const m=mic;mic=null;try{m.abort()}catch{}}heard=null}
function listen(){if(mic){try{mic.stop()}catch{}return}autoOff();Snd.stop();loadPy();Snd.mode('play-and-record');const r=mic=new SR(),id=oid();let fin='',part='',er='';r.lang='zh-CN';r.interimResults=true;r.continuous=true;
 r.onresult=e=>{fin='';part='';for(const x of e.results)if(x.isFinal)fin+=x[0].transcript;else part+=x[0].transcript;const l=$('#live');if(l)l.textContent=fin+part};r.onerror=e=>{er=e.error};
 r.onend=async()=>{Snd.mode('playback');if(mic!==r)return;mic=null;const t=(fin+part).trim();if(!t){toast(/not-allowed|service/.test(er)?'Нет доступа к микрофону. Отвечай вслух без него, это не обязательно.':'Ничего не услышал. Попробуй ещё раз или отвечай без микрофона.');return draw()}
  const want=[...norm(sayOf(id).join(''))],got=[...norm(t)],P=await loadPy(),py=a=>P?P.pinyin(a.join(''),{type:'array',toneType:'none'}):a;let a=py(want),b=py(got);if(a.length!==want.length||b.length!==got.length){a=want;b=got}if(oid()!==id||R()?.st!==3)return;const m=lcs(a,b);heard={id,t,want,m,n:want.filter((_,i)=>m[i]).length};R().o.open=1;save();draw(1)};
 try{r.start()}catch{mic=null}draw()}
const heardBox=()=>{if(!heard||heard.id!==oid())return'';const{t,want,m,n}=heard,k=F.I[heard.id].k,all=n===want.length;return`<div class="hear"><p class="mut sm">Телефон услышал</p><p class="hz">${esc(t)}</p>${all?'<p>Все слова на месте. Тоны он не проверяет.</p>':`<p class="mut sm" style="margin-top:6px">Не услышал в эталоне</p><p class="hz">${want.map((c,i)=>m[i]?esc(c):`<span class="x">${esc(c)}</span>`).join('')}</p>${/[wtp]/.test(k)?'<p class="sm mut">Сказал иначе, но верно по смыслу? Это не ошибка.</p>':'<p class="sm mut">Распознавание тоже ошибается, решай сам.</p>'}`}</div>`};

// ---------- экраны
const head=(t,s)=>{const r=R();return`<header class="hd"><div class="in"><button class="ic" data-act="home" aria-label="На главный экран">${IC.back}</button><div class="ti"><b>${esc(t)}</b><span id="stl">${s??stl()}</span></div>${VM?.b||PM?'':`<div class="clk ${left()<2*MIN?'lo':''}" id="clk" role="timer" aria-label="Осталось времени">${mmss(left())}</div><button class="ic" data-act="pause" aria-label="Пауза">${IC.pause}</button>`}<button class="ic" data-act="menu" aria-label="Меню">${IC.more}</button></div>${VM?.b||PM?'':`<div class="bar" aria-hidden="true">${ST.map((x,i)=>`<i style="flex:${x[1]};--p:${prog(i)}"></i>`).join('')}</div>`}</header>`};
const FG='<button class="forgot" data-act="forgot">Я совсем забыл</button>';
const PB=()=>`<button class="pyb" data-act="py" aria-pressed="${!!S.py}">Пиньинь: ${S.py?'вкл':'выкл'}</button>`,FR=(f=FG)=>`<div class="r low">${PB()}${f}</div>`;
const page=(h,b,f)=>{app.innerHTML=`<div class="run">${h}<main class="bd">${b}</main><footer class="ft">${f}</footer></div>`;if(R()?.ov&&on&&!VM?.b)over()};
function draw(fresh){const y=$('.bd')?.scrollTop||0;if(PM)sPic();else if(VM)vq();else if(!on&&R()?.st!==4||!R())return home();else[sWords,sTopics,vq,sOral,sEnd][R().st]();if(!fresh){const b=$('.bd');if(b)b.scrollTop=y}}
function home(){on=false;rank();VM=null;PM=false;const r=R(),go=r&&r.st<4&&r.el>400,W_=words(),T_=tasks(),p=r?total():0;
 const src=EV||Object.keys(S.imp.t).length||Object.keys(S.imp.w).length;let at=0;
 app.innerHTML=`<main class="home"><div><h1>SPEAKING EXAM</h1><p class="sub">Final 30-Minute Preparation</p></div>
 <div class="cta"><button class="btn go" data-act="${go?'resume':'start'}">${go?`Продолжить, осталось ${mmss(left())}`:r?.st===4?'Повторить ещё раз':'Начать экспресс-повторение'}</button>${go?'<button class="btn line" data-act="restart">Начать заново</button>':''}</div>
 <div class="nums"><div><b>${p}%</b><span>повторено<br>сегодня</span></div><div><b>${IDS.length}</b><span>вопросов<br>с ответами</span></div><div><b>${NV}</b><span>${pl(NV,'вариант','варианта','вариантов')}</span></div><div><b>${W_.length}</b><span>сложных<br>слов</span></div></div>
 <div class="side"><div class="plan">${ST.map((x,i)=>{const h=[84,68,120,72][i],o=`<span class="tm">${at}</span><button class="st ${go&&r.st===i?'cur':''}" style="min-height:${h}px;--p:${r?prog(i):0}" data-act="jump" data-n="${i}"><b>${x[0]}</b><span>${[`${W_.length} ${pl(W_.length,'слово','слова','слов')}, пиньинь постепенно исчезает`,`${F.topics.length} тем: слова, конструкция, пример, частая ошибка`,`${IDS.length} вопросов, из них собраны все ${NV} вариантов.${r?` Освежено вариантов: ${vdone()}`:''}`,'Билет из 9 заданий: отвечаешь вслух, потом сверяешься'][i]}</span><span class="mn">${x[1]} мин</span></button>`;at+=x[1];return o}).join('')}<span class="tm">30</span><span></span></div></div>
 <div class="links"><button class="btn" style="grid-column:1/-1" data-act="pics">Тренажёр по картинкам: ${S.pm?.q.length?`осталось ${S.pm.q.length} из ${S.pm.n}`:PICS.length}</button><button class="btn" data-act="search">Я совсем забыл слово</button><button class="btn" data-act="variants">Открыть любой вариант</button></div>
 <section class="sec"><h2>Мои сложные слова</h2><p class="mut sm">${src||S.chk?'Отобраны по твоим ошибкам и отметкам.':'Здесь пока слова из списка преподавателя. В начале будет проверка на минуту, и список станет твоим.'}</p><div class="chips">${W_.slice(0,S.all?99:12).map(w=>`<button class="chip" data-w="${w}"><span class="hz">${w}</span><small>${esc(F.W[w][0])}</small></button>`).join('')}${W_.length>12&&!S.all?`<button class="chip" data-act="all">Ещё ${W_.length-12}</button>`:''}</div></section>
 ${T_.length?`<section class="sec"><h2>Вопросы, где были ошибки</h2><div>${T_.slice(0,S.all?99:6).map(i=>{const o=F.I[i];return`<button class="row" data-item="${i}"><span class="hz">${esc(o.k==='w'?o.w:o.k==='p'?o.l.map(l=>l.h).join(' '):o.l[0].h)}</span><small>${{r:'чтение',w:'слово',p:'картинка',t:'тема'}[o.k]}</small></button>`}).join('')}</div>${T_.length>6&&!S.all?`<button class="btn line" data-act="all" style="margin-top:12px">Показать все ${T_.length}</button>`:''}</section>`:''}
 <section class="sec sm mut"><p id="net">${netT}</p><p style="margin-top:8px">Можно выйти в любой момент: занятие продолжится с того же места. Часы идут, только пока приложение открыто.</p><div class="links" style="margin-top:14px"><button class="btn line" data-act="recheck">Проверить слова</button><button class="btn line" data-act="menu">Ещё</button></div></section></main>`}
// тренажёр по картинкам: ответил вслух, сверил, ошибки возвращаются через 3 картинки
const PICS=IDS.filter(i=>i[0]==='p'),pnew=L=>{const h=i=>TS[i]>=2||hard(i)?1:0;S.pm={q:L.map(i=>[h(i)+Math.random()*.9,i]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]),n:L.length,miss:{},open:0};save()};
function sPic(){const m=S.pm;if(!m.q.length){const b=Object.keys(m.miss);Snd.stop();return page(head('Картинки',`${m.n} из ${m.n}`),`<div><h2 class="big2">${b.length?`Ошибок было: ${b.length}`:'Все картинки без ошибок'}</h2><p class="mut" style="margin-top:8px">${b.length?'Каждую из них ты потом всё-таки ответил верно.':'Можно идти дальше.'}</p></div>${b.length?`<div>${b.map(i=>`<button class="row" data-item="${i}"><img src="../speaking/img/${i}.jpg" alt="" style="width:64px;height:50px;object-fit:contain;background:#fff;border-radius:8px"><span class="hz">${esc(sayOf(i).join(''))}</span></button>`).join('')}</div>`:''}`,`<div class="r"><button class="btn" data-act="pall">Все ${PICS.length} заново</button>${b.length?'<button class="btn go" data-act="pbad">Только ошибки</button>':'<button class="btn go" data-act="home">На главный</button>'}</div>`)}
 const id=m.q[0],st=`<button class="ic ${hard(id)?'on':''}" data-act="star" data-k="${id}" aria-pressed="${hard(id)}" aria-label="Отметить как сложное">${IC.star}</button>`;
 page(head(`Картинка ${m.n-m.q.length+1} из ${m.n}`,`${KN.p}`),`<div class="two">${qa(id,!!m.open)}</div>${m.open?sbtn(sayOf(id)):''}`,m.open?`<div class="r">${st}<button class="btn no" data-act="pno">Ошибся</button><button class="btn go w2" data-act="pyes">Верно</button></div>${FR('')}`:`<div class="r">${st}<button class="btn go w2" data-act="popen">Показать ответ</button></div>${FR()}`);
 for(const x of m.q.slice(0,4)){sayOf(x).forEach(Snd.warm);new Image().src=`../speaking/img/${x}.jpg`}}
// входная проверка
let CK=null;
function sCheck(){const L=CHECK[CK.p];page(head('Проверка',`экран ${CK.p+1} из ${CHECK.length}`),`<p class="top">Нажми слова, которые не можешь сразу прочитать и перевести</p><div class="g24">${L.map(w=>`<button lang="zh-CN" data-act="ck" data-k="${w}" aria-pressed="${CK.bad.has(w)}">${w}</button>`).join('')}</div>`,`<button class="btn go" data-act="cknext">${CK.p<CHECK.length-1?'Остальные знаю, дальше':'Готово, к сложным словам'}</button><button class="forgot" style="color:var(--soft)" data-act="ckskip">Пропустить проверку</button>`)}
const needCheck=()=>!S.chk&&EV<15;
function sWords(){const r=R();if(CK)return sCheck();if(!r.w){if(needCheck()){CK={p:0,bad:new Set()};return sCheck()}rank();winit()}const x=r.w;if(!x.q.length)return next();const[w,m]=wcur(),op=m===0||x.open,st=`<button class="ic ${hard(w)?'on':''}" data-act="star" data-k="${w}" aria-pressed="${hard(w)}" aria-label="Отметить как сложное">${IC.star}</button>`;
 page(head(`Слова: ${x.done.length} из ${x.n}`),`${wcard(w,{t:op||m===1,p:op,x:op})}${op?sbtn(w):`<p class="ph word">${m===1?'Прочитай вслух по линии тона и переведи':'Прочитай вслух и переведи'}</p>`}${m===0&&WHY[w]?`<p class="why word">${esc(WHY[w][0])}</p>`:''}`,
 m===0?`<div class="r">${st}<button class="btn" data-act="skip">Уже знаю</button><button class="btn go w2" data-act="ok">Дальше</button></div>${FG}`:op?`<div class="r">${st}<button class="btn no" data-act="bad">Ошибся</button><button class="btn go w2" data-act="ok">Верно</button></div><p class="keys">Пробел: верно, X: ошибся, P: слушать</p>`:`<div class="r">${st}<button class="btn go w2" data-act="open">Проверить себя</button></div>${FG}`);
 for(const q of x.q.slice(0,4))Snd.warm(q[0])}
function sTopics(){const r=R(),t=F.topics[r.t.order[r.t.i]];if(!t)return next();const p=t.p[0],n=r.t.order.length;
 page(head(`Тема ${r.t.i+1} из ${n}`),`<div><h2 class="top">${esc(t.t)}</h2><p class="mut">${esc(t.goal)}</p></div><div class="six">${t.w.map(w=>`<button data-w="${w}"><b class="hz">${w}</b>${pyOn()?`<i>${esc(F.W[w][0])}</i>`:''}<span>${esc(F.W[w][1].replace(/\s*\(.*?\)/g,'').split(/[;,]/)[0])}</span></button>`).join('')}</div>${t.p.map((p,i)=>`<div class="pt"><div class="fx">${p.f.split('|').map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="pl">${seg(p.e.s)}<button class="ic" data-say="${esc(p.e.h)}" aria-label="Слушать">${IC.snd}</button></div><p class="mut sm">${esc(p.e.r)}</p>${i===0?`<p class="bad"><s class="hz">${esc(p.b[0])}</s> <em class="hz">${esc(p.b[1])}</em><br>${esc(p.b[2])}</p>`:''}</div>`).join('')}`,
 `<div class="r">${r.t.i?`<button class="ic" data-act="tprev" aria-label="Назад">${IC.back}</button>`:''}<button class="btn" data-act="tlater">Повторить в конце</button><button class="btn go w2" data-act="tnext">Понятно</button></div>${FR()}`);t.p.forEach(p=>Snd.warm(p.e.h))}
function vq(){const r=R(),id=qid(),o=F.I[id],h=TS[id]>=2||hard(id),n=r?.q.order.length,sv_=VM?`${VM.i+1} из ${F.V[VM.v-1].length}, ${KN[o.k].toLowerCase()}`:null;
 page(head(VM?vn(VM.v):`Вопрос ${r.q.i+1} из ${n}`,sv_),`<div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><p class="kd">${KN[o.k]}${o.k==='t'?': '+esc(o.c).toLowerCase():''}</p>${h?'<p class="red sm">Раньше было трудно</p>':VM?'':`<p class="mut sm">Вариантов: ${vdone()} из ${NV}</p>`}</div>${o.k==='p'?`<div class="two">${qa(id,true)}</div>`:qa(id,true)}${sbtn(sayOf(id),`<button class="btn" data-act="auto">${auto?'Стоп':'Авто'}</button>`)}`,
 `<div class="r"><button class="ic" data-act="qprev" aria-label="Назад">${IC.back}</button><button class="ic ${hard(id)?'on':''}" data-act="star" data-k="${id}" aria-pressed="${hard(id)}" aria-label="Отметить как сложное">${IC.star}</button><button class="ic" data-act="variants" aria-label="Все варианты">${IC.grid}</button><button class="btn go w2" data-act="qnext">Дальше</button></div>${FR(VM?`<button class="forgot" style="color:var(--soft)" data-act="vback">${VM.b?'На главный':'Ко всем вопросам'}</button>`:FG)}`);
 const L=VM?F.V[VM.v-1]:r.q.order,i=VM?VM.i:r.q.i;for(const x of L.slice(i,i+3)){sayOf(x).forEach(Snd.warm);if(x[0]==='p')new Image().src=`../speaking/img/${x}.jpg`}}
function sOral(){const r=R(),o=r.o,id=oid(),N=o.list.length,T=`${o.r2&&o.i>=9?'Ещё раз':'Билет'}: ${o.i+1} из ${N}`;
 if(!id){const L=o.list[o.i];return page(head(T),`<div><p class="kd hz">${ZK.t}</p><h2 class="top">Выбери одну тему и расскажи</h2></div><div class="dl" style="gap:10px">${L.map(i=>`<button class="btn" style="justify-content:start;text-align:left" data-act="pick" data-id="${i}"><span><span class="hz" style="font-size:22px;font-weight:400" lang="zh-CN">${esc(F.I[i].l[0].h)}</span>${S.py?`<br><span class="sm" style="color:var(--blu);font-weight:400">${esc(F.I[i].l[0].p)}</span>`:''}</span></button>`).join('')}</div>`,FR())}
 const k=F.I[id].k;if(!o.open&&(!cd||cd.id!==id))cd={id,l:LIM[k],t:0};
 page(head(T),`<div style="display:flex;justify-content:space-between;align-items:center;gap:14px"><div><p class="kd hz">${ZK[k]}</p><h2 class="top" style="font-size:19px">${o.open?'Сверь с эталоном':KD[k]}</h2></div>${o.open?'':'<div class="ring" style="margin:0"></div>'}</div>${k==='p'?`<div class="two">${qa(id,o.open)}</div>`:qa(id,o.open)}${o.open?sbtn(sayOf(id))+heardBox():''}${mic?'<div class="hear"><p class="mut sm">Слушаю…</p><p class="hz" id="live"></p></div>':''}`,
 o.open?`<div class="r"><button class="btn no" data-act="g0">Забыл</button><button class="btn" data-act="g1">Запнулся</button><button class="btn go" data-act="g2">Уверенно</button></div>${FR('')}`:`<div class="r">${SR?`<button class="btn" data-act="mic">${IC.mic}${mic?'Готово':'Микрофон'}</button>`:''}<button class="btn go w2" data-act="oopen">Ответил, показать</button></div>${FR()}`);if(o.open)cd=null;else ring();sayOf(id).forEach(Snd.warm)}
const weak=()=>{const r=R();return[...new Set([...Object.keys(r.miss).filter(k=>F.W[k]),...(r.w?.q||[]).map(x=>x[0])])]}; // забытые и те, до которых не дошли
function sEnd(){$('#toast').className='';const r=R(),o=r.o,L=o?Object.keys(o.log):[],b=L.filter(i=>o.log[i]<2),mw=weak(),used=r.el;
 app.innerHTML=`<main class="home one"><div><h1 class="big2">${b.length||mw.length?'Повторение закончено':'Всё повторено, ошибок нет'}</h1><p class="sub">Ушло ${Math.max(1,Math.round(used/MIN))} мин. ${left()>MIN?'Осталось время ещё раз пройти трудное.':'Больше учить не нужно, иди отвечать.'}</p></div>
 <div class="nums"><div><b>${r.w?.done.length||0}</b><span>слов<br>вспомнил</span></div><div><b>${Object.keys(r.q.seen).length}</b><span>вопросов<br>освежил</span></div><div><b>${vdone()}</b><span>вариантов<br>покрыто</span></div><div><b>${L.length-b.length}/${L.length}</b><span>уверенно<br>на проверке</span></div></div>
 ${b.length?`<section class="sec"><h2>Здесь ты запнулся</h2><div>${b.map(i=>`<button class="row" data-item="${i}"><span class="hz">${esc(sayOf(i).join(''))}</span></button>`).join('')}</div></section>`:''}
 ${mw.length?`<section class="sec"><h2>Слова, которые стоит ещё раз просмотреть</h2><div class="chips">${mw.map(w=>`<button class="chip" data-w="${w}"><span class="hz">${w}</span><small>${esc(F.W[w][0])}</small></button>`).join('')}</div></section>`:''}
 <div class="cta">${mw.length||b.length?'<button class="btn go" data-act="again">Повторить только трудное</button>':''}<button class="btn" data-act="oral2">Ещё один билет</button><button class="btn line" data-act="home">На главный экран</button></div></main>`;scrollTo(0,0)}

// ---------- «Я совсем забыл», карточки, меню
let back=null;function open(h){back??=document.activeElement;sheet.innerHTML=h+'<button class="btn cls" data-act="close">Закрыть</button>';sheet.hidden=veil.hidden=false;sheet.scrollTop=0;sheet.tabIndex=-1;sheet.focus({preventScroll:true})}
function close(){if(sheet.hidden)return;sheet.hidden=veil.hidden=true;Snd.stop();if(paused){paused=false;last=now()}try{back?.focus?.({preventScroll:true})}catch{}back=null}
const exOf=w=>{let b=null;for(const id of IDS)for(const l of F.I[id].l)if(!l.q&&l.s.some(x=>x[0]===w)&&l.h!==w&&(!b||l.h.length<b.h.length))b=l;return b};
function wsheet(w,sound){if(!W(w))return;FP=true;const e=exOf(w);open(`${wcard(w,{t:1,p:1,x:1})}${Snd.has(w)?sbtn(w):''}${e?`<div class="pt"><p class="mut sm">Во фразе из экзамена</p><div class="pl">${seg(e.s)}<button class="ic" data-say="${esc(e.h)}" aria-label="Слушать">${IC.snd}</button></div><p class="mut sm">${esc(e.r)}</p></div>`:''}${F.W[w]?`<button class="btn line" data-act="star" data-k="${w}" data-s="1">${hard(w)?'Убрать из сложных':'Добавить в сложные'}</button>`:''}`);FP=false;if(sound&&S.snd)say(w)}
function isheet(id,sound){FP=true;const o=F.I[id],g=F.G[o.g];open(`<p class="kd">${KN[o.k]}</p>${qa(id,true)}${sbtn(sayOf(id))}${g?`<div class="pt"><b>${esc(g[0])}</b><p class="mut">${esc(g[1])}</p></div>`:''}<button class="btn line" data-act="star" data-k="${id}" data-s="1">${hard(id)?'Убрать из сложных':'Добавить в сложные'}</button>`);FP=false;if(sound&&S.snd)say(sayOf(id))}
const fl=p=>p.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-zа-я\u4e00-\u9fff ]/g,'');
function find(q){const f=fl(q).trim(),g=f.replace(/ /g,'');if(!f)return'<p class="mut">Напиши по-русски, пиньинем без тонов или иероглифом. Например: аптека, yaodian, 药店.</p>';
 const w=Object.keys(F.W).filter(w=>w.includes(q.trim())||fl(F.W[w][0]).replace(/ /g,'').startsWith(g)||(' '+fl(F.W[w][1])).includes(' '+f)).slice(0,12),t=IDS.filter(i=>{const o=F.I[i];return o.l.some(l=>l.h.includes(q.trim())||fl(l.p).replace(/ /g,'').includes(g)||(' '+fl(l.r)).includes(' '+f))||o.w===q.trim()}).slice(0,12);
 return(w.length?`<div class="chips" style="margin:0">${w.map(x=>`<button class="chip" data-w="${x}"><span class="hz">${x}</span><small>${esc(F.W[x][0])}</small><span class="sm">${esc(F.W[x][1])}</span></button>`).join('')}</div>`:'')+t.map(i=>`<button class="row" data-item="${i}"><span class="hz">${esc(F.I[i].l.map(l=>l.h).join(' '))}</span></button>`).join('')||'<p class="mut">Такого слова нет в материалах экзамена.</p>'}
function search(){open(`<h2>Что ты забыл?</h2><input id="q" type="search" placeholder="аптека, yaodian или 药店" autocomplete="off" autocapitalize="off" aria-label="Поиск"><div id="fr" style="min-height:38vh;display:grid;gap:10px;align-content:start">${find('')}</div>`);$('#q').addEventListener('input',e=>$('#fr').innerHTML=find(e.target.value));$('#q').focus()}
function variants(){const s=R()?.q.seen||{};open(`<h2>Все ${NV} вариантов</h2><p class="mut sm">Зелёные уже освежил. В розовой рамке есть вопросы, где были ошибки. Сочетания заданий составлены для тренировки: самих официальных вариантов в материалах нет.</p><div class="vg">${VO.map(v=>{const f=v>108&&v<115;return`<button data-act="v" data-n="${v}" class="${F.V[v-1].every(i=>s[i])?'dn':''} ${F.V[v-1].some(i=>TS[i]>=2)?'hd_':''}" ${VM?.v===v?'aria-current="true"':''} aria-label="${vn(v)}">${f?'Ф'+(v-108):v>114?v-6:v}</button>`}).join('')}</div>`)}
const FS=()=>document.fullscreenElement||document.webkitFullscreenElement;
const alone=()=>navigator.standalone||matchMedia('(display-mode:standalone)').matches;
function menu(){open(`<h2>Меню</h2>${alone()?'':`<button class="btn" data-act="full">${FS()?'Выйти из полного экрана':'На весь экран'}</button>`}<button class="btn" data-act="snd">Звук сам: ${S.snd?'включён':'выключен'}</button><button class="btn" data-act="search">Найти слово или фразу</button>${on||VM?'<button class="btn" data-act="stage">Перейти к следующему этапу</button>':''}<button class="btn" data-act="move">Перенести мои ошибки на другое устройство</button><p class="mut sm">Фразы читает синтезатор речи, слова большей частью живые дикторы Chen Wang и Yue Tan из набора <a style="color:var(--blu)" href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a> (CC BY-SA 4.0). Записи проверены программами распознавания, человек их не слушал.</p>`)}
function link(){rank();const G=jget('speaking-v2')?.G||{},t={},w={};for(const i of tasks())t[i]=[G[i]?.s??S.imp.t[i]?.[0]??25,G[i]?.at||S.imp.t[i]?.[1]||now()];for(const x of words())if(WS[x]>=1)w[x]=Math.round(WS[x]);const c={};for(const i of IDS)if(i[0]==='t'&&F.I[i].n.o)c[i]=fact(i);return'#h='+b64(JSON.stringify({t,w,c}))}
async function full(){const d=document.documentElement;if(FS())return(document.exitFullscreen||document.webkitExitFullscreen).call(document);const f=d.requestFullscreen||d.webkitRequestFullscreen;if(f)try{await f.call(d);return close()}catch{}
 // На iPhone полный экран даёт только значок на экране «Домой». У него своя память, поэтому ошибки едут в адресе
 try{history.replaceState(null,'',link())}catch{}open('<h2>На весь экран на iPhone</h2><p>Safari не даёт сайтам полный экран по кнопке. Сделай так:</p><p>1. Нажми «Поделиться» внизу Safari.</p><p>2. Выбери «На экран «Домой»».</p><p>3. Открой приложение с нового значка.</p><p class="mut sm">Список сложного перенесётся. Начатое занятие останется в Safari, поэтому лучше сделать это до начала.</p>')}

// ---------- нажатия
const A={
 pics(){if(!S.pm?.q.length)pnew(PICS);PM=true;close();draw(1)},pall(){pnew(PICS);draw(1)},pbad(){pnew(Object.keys(S.pm.miss));draw(1)},
 popen(){S.pm.open=1;save();draw(1);if(S.snd)say(sayOf(S.pm.q[0]))},pyes(){Snd.stop();S.pm.q.shift();S.pm.open=0;save();draw(1)},
 pno(){Snd.stop();const m=S.pm,i=m.q.shift();m.miss[i]=1;mark(i);m.q.splice(Math.min(3,m.q.length),0,i);m.open=0;save();draw(1)},
 py(){S.py=S.py?0:1;save();draw()},
 start(){start()},restart(){open('<h2>Начать заново?</h2><p>Текущее занятие сбросится. Отметки «сложное» останутся.</p><button class="btn go" data-act="start2">Начать заново</button>')},start2(){close();start()},
 resume(){on=true;paused=false;last=now();rank();wake();draw(1)},home(){Snd.stop();autoOff();stopMic();CK=null;cd=null;on=false;save();home();scrollTo(0,0)},
 jump(b){rank();if(!R()||R().st===4)S.run={v:1,at:now(),st:0,el:0,se:0,sb:7*MIN,ov:0,dn:{},w:null,t:null,q:{order:order(),i:0,seen:{}},o:null,miss:{}};const n=+b.dataset.n;if(R().st===n&&!R().dn[n]&&R().se)return A.resume();enter(n)},
 pause(){paused=true;autoOff();Snd.stop();open(`<h2>Пауза</h2><p>Осталось ${mmss(left())}. Часы стоят.</p><button class="btn go" data-act="close">Продолжить</button>`);$('.cls').remove()},
 menu,search,variants,close,full,snd(){S.snd=S.snd?0:1;save();menu()},all(){S.all=1;const y=scrollY;home();scrollTo(0,y)},
 more(){R().ov=0;R().sb=R().se+2*MIN;$('.over')?.remove();save()},stage(){close();if(VM){const b=VM.b;VM=null;if(b)return home()}if(CK)CK=null;if(R()&&!R().w&&R().st===0&&!S.chk){R().dn[0]=1}next()},
 ck(b){const w=b.dataset.k;CK.bad.has(w)?CK.bad.delete(w):CK.bad.add(w);b.setAttribute('aria-pressed',CK.bad.has(w))},
 cknext(){if(++CK.p<CHECK.length)return sCheck();S.chk={at:now(),bad:[...CK.bad],ok:CHECK.flat().filter(w=>!CK.bad.has(w))};CK=null;rank();save();if(on){winit();R().q.order=order();draw(1)}else home()},
 ckskip(){S.chk=S.chk||{at:now(),bad:[],ok:[]};CK=null;save();if(on)draw(1);else home()},recheck(){if(!R())S.run=null;const r=R();if(!r||r.st===4)A.jump({dataset:{n:0}});else{on=true;last=now();r.st=0;r.dn[0]=0;r.w=null}CK={p:0,bad:new Set(S.chk?.bad||[])};draw(1)},
 open(){R().w.open=1;save();draw(1);if(S.snd)say(wcur()[0])},ok(){wans(1);talk()},bad(){wans(0);talk()},skip(){const w=wcur()[0];mark(w,false);wdone(w);if(!R().w.q.length)return next();save();draw(1);talk()},
 star(b){const k=b.dataset.k,v=!hard(k);mark(k,v);if(b.dataset.s)b.textContent=v?'Убрать из сложных':'Добавить в сложные';else{b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)}toast(v?'Отмечено как сложное, вернётся ещё раз.':'Больше не считается сложным.');const r=R();if(v&&r&&!r.w?.q.some(q=>q[0]===k)&&F.W[k]&&r.w&&r.st===0&&!r.w.done.includes(k)){r.w.q.push([k,0],[k,1]);r.w.n++;save()}},
 tnext(){R().t.i++;save();draw(1)},tprev(){R().t.i--;save();draw(1)},tlater(){const t=R().t,x=t.order[t.i];if(t.i>=t.order.length-1||t.order.slice(t.i+1).includes(x))t.i++;else{t.order.splice(t.i,1);t.order.push(x)}save();draw(1)},
 qnext(){autoOff();qmove(1);sayQ()},qprev(){autoOff();qmove(-1)},auto(){if(auto){autoOff();Snd.stop()}else{autoRun();const b=$('[data-act=auto]');if(b)b.textContent='Стоп'}},
 v(b){const x=!on&&!VM?1:VM?.b;close();autoOff();if(!R())S.run={v:1,at:now(),st:0,el:0,se:0,sb:7*MIN,ov:0,dn:{},w:null,t:null,q:{order:order(),i:0,seen:{}},o:null,miss:{}};VM={v:+b.dataset.n,i:0,b:x};draw(1)},vback(){const b=VM.b;VM=null;autoOff();Snd.stop();if(b){home();scrollTo(0,0)}else draw(1)},
 pick(b){R().o.list[R().o.i]=b.dataset.id;save();draw(1)},oopen(){if(mic)return listen();R().o.open=1;save();draw(1);if(S.snd)say(sayOf(oid()))},g0(){Snd.stop();heard=null;ograde(0)},g1(){Snd.stop();heard=null;ograde(1)},g2(){Snd.stop();heard=null;ograde(2)},mic:listen,
 oral2(){on=true;R().el=Math.min(R().el,30*MIN-6*MIN);R().o=null;enter(3)},
 again(){const r=R(),b=Object.keys(r.o?.log||{}).filter(i=>r.o.log[i]<2),mw=weak();r.el=Math.min(r.el,20*MIN);r.miss={};if(mw.length){r.w={q:mw.map(w=>[w,1]),n:mw.length,done:[],miss:{},open:0};r.dn[1]=r.dn[2]=1}if(b.length)r.o={v:0,list:b,i:0,open:0,log:{},r2:1};
  if(mw.length){r.st=0;r.dn[0]=0;r.se=0;r.sb=7*MIN;r.ov=0;r.hop=b.length?3:4}else{r.st=3;r.dn[3]=0;r.se=0;r.sb=6*MIN;r.ov=0}on=true;last=now();save();draw(1)},
 fact(b){const id=b.dataset.id,c=fact(id).split(',');c[b.dataset.k]=b.dataset.n;S.c[id]=c.join();save();const y=sheet.scrollTop;if(!sheet.hidden){isheet(id);sheet.scrollTop=y;$('details',sheet).open=true}else{draw();const d=$('.bd details');if(d)d.open=true}},
 forgot(){Snd.stop();autoOff();if(PM){const i=S.pm.q[0];S.pm.open=1;S.pm.miss[i]=1;mark(i);save();draw();return isheet(i,1)}const r=R();if(r.st===0&&!VM){const x=r.w,[w,m]=wcur();if(m){x.open=1;x.fg=1;save();draw()}mark(w);wsheet(w,1)}else if(VM||r.st===2){mark(qid());isheet(qid(),1)}else if(r.st===1){search()}else if(r.st===3){const id=oid();if(!id)return search();mark(id);r.o.open=1;save();draw();isheet(id,1)}},
 move(){const u=location.href.split('#')[0]+link();open(`<h2>Перенести ошибки</h2><p>Отправь себе эту ссылку и открой её на другом устройстве. В ней только список сложных слов и вопросов.</p><textarea readonly rows="3" id="lk">${esc(u)}</textarea><button class="btn go" data-act="${navigator.share?'share':'copy'}">${navigator.share?'Отправить ссылку':'Скопировать ссылку'}</button>`)},
 async copy(){const e=$('#lk');try{await navigator.clipboard.writeText(e.value);toast('Ссылка скопирована.')}catch{e.focus();e.select();toast('Скопируй выделенную ссылку.')}},async share(){try{await navigator.share({url:$('#lk').value})}catch{}}};
const talk=()=>{const r=R();if(on&&!CK&&r.st===0&&r.w?.q.length&&S.snd&&wcur()[1]===0)say(wcur()[0]);else Snd.stop()},sayQ=()=>{if(S.snd&&(VM||on&&R().st===2))say(sayOf(qid()));else Snd.stop()};
const next0=next;next=function(){const r=R();if(r.hop!=null&&r.st===0){const h=r.hop;r.hop=null;r.dn[0]=1;if(h===4){r.st=4;on=false;save();return draw(1)}r.st=3;r.dn[3]=0;r.se=0;r.sb=6*MIN;r.ov=0;save();return draw(1)}Snd.stop();next0()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-say],[data-act],[data-w],[data-item]');if(!b){if(e.target===veil)close();return}
 if(b.dataset.say){autoOff();const L=b.dataset.say.split('|');b.classList.add('on');say(L,+b.dataset.r||1,b).then(()=>b.classList.remove('on'));return}
 if(b.dataset.act)return A[b.dataset.act]?.(b);autoOff();Snd.stop();if(b.dataset.w)return wsheet(b.dataset.w,1);isheet(b.dataset.item,1)});
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA/.test(e.target.tagName)){if(e.key==='Escape')close();return}if(!sheet.hidden){if(e.key==='Escape')close();else if(e.key==='Tab'){const f=[...sheet.querySelectorAll('button:not([tabindex="-1"]),input,textarea,a,summary')],i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}return}
 const hit=s=>{const b=app.querySelector(s);if(b){e.preventDefault();b.click()}},k=e.code;if(k==='Space'||k==='ArrowRight'){if(k==='Space'&&document.activeElement?.matches?.('button:focus-visible'))return;if($('.run'))hit('.ft .go')}else if(k==='ArrowLeft')hit('[data-act=qprev],[data-act=tprev]');else if(k==='KeyP')hit('.snd [data-say]');else if(k==='KeyS')hit('.snd [data-r]');else if(k==='KeyX')hit('.ft .no');else if(k==='KeyF')full();else if(k==='KeyY')hit('[data-act=py]')});
// смахивание влево и вправо: темы и вопросы
let tx=null;app.addEventListener('touchstart',e=>{tx=e.touches.length===1&&!e.target.closest('.sl')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
app.addEventListener('touchend',e=>{if(!tx||!(VM||on&&/[12]/.test(R().st)))return;const x=e.changedTouches[0].clientX-tx[0],y=e.changedTouches[0].clientY-tx[1];tx=null;if(Math.abs(x)<70||Math.abs(y)>50)return;const b=app.querySelector(x<0?'[data-act=qnext],[data-act=tnext]':'[data-act=qprev],[data-act=tprev]');b?.click()},{passive:true});

// ---------- копия для работы без интернета
let netT='Загружаю звук, чтобы всё работало без интернета…';const setNet=t=>{netT=t;const e=$('#net');if(e)e.textContent=t};
async function offline(){const v='?v='+VER,shell=['./','style.css'+v,'data.js'+v,'audio.js'+v,'app.js'+v,'kai.woff2','onest-latin.woff2','onest-latin-ext.woff2','onest-cyrillic.woff2','icon.png'+v],au=[...Array(F.n).keys()].map(Snd.src),im=IDS.filter(i=>i[0]==='p').map(i=>`../speaking/img/${i}.jpg`);
 try{if(!('serviceWorker'in navigator&&window.caches))throw 0;await navigator.serviceWorker.register('sw.js');const c=await caches.open('sf-'+VER);for(const u of[...shell,...au,...im])if(u==='./'||!await c.match(u))await c.add(u==='./'?new Request('./',{cache:'reload'}):u);for(const k of await caches.keys())if(k.startsWith('sf-')&&k!=='sf-'+VER)await caches.delete(k);for(let i=0;i<F.n;i++)await Snd.load(i);setNet('Всё загружено: приложение работает и без интернета.')}
 catch{try{for(let i=0;i<F.n;i++)await Snd.load(i);setNet('Звук загружен. Не закрывай страницу, если интернет пропадёт.')}catch{setNet('Звук загрузился не весь: проверь интернет. Остальное будет подгружаться по ходу.')}}}
home();setTimeout(offline,900);
window.__sf={get S(){return S},rank,words,tasks,order,tick:ms=>{if(R()){R().el+=ms;R().se+=ms}}};
})();
