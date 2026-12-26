// Ядро без интерфейса: словарь, темы, проверка ответов, прогресс и подбор заданий.
window.Trainer=(()=>{
const W={},Z={},topics=[],S={},Q={},TW={};
for(const l of WORDS.trim().split('\n')){const[h,py,ru,ex]=l.split('|');W[h]={h,py,ru,ex}}
for(const l of CHARS.trim().split('\n')){const[h,py,ru,w]=l.split('|');Z[h]={h,py,ru,w:w.split('; ').map(x=>{const m=x.match(/^(T?[\u4e00-\u9fff]+) (.+?) ((?:[а-яёА-ЯЁ0-9(]).*)$/);return m?[m[1],m[2],m[3]]:[x,'','']})}}
for(const h in window.ZX||{})Z[h]??={h,py:ZX[h][0],ru:ZX[h][1],w:[]};
const COMBO={};for(const h in Z)for(const[w,py,ru]of Z[h].w)COMBO[w]??={h:w,py,ru};
const info=w=>W[w]||Z[w]||COMBO[w]||null;
const HAN=/T恤|[\u4e00-\u9fff]/;
// Делит строку на слова: самое длинное из словаря
function seg(s){const o=[];for(let i=0;i<s.length;){let n=1;if(HAN.test(s.substr(i,2)))for(n=Math.min(5,s.length-i);n>1&&!(W[s.substr(i,n)]||COMBO[s.substr(i,n)]);n--);o.push(s.substr(i,n));i+=n}return o}
const up=s=>s[0].toUpperCase()+s.slice(1);
const pyOf=t=>up(t.map(w=>info(w)?.py||w).join(' '));
const isQ=h=>/什么|哪|吗$/.test(h);
const end=h=>isQ(h)?'？':'。';
function topic(t){topics.push(t);t.words=t.groups.flatMap(g=>g[1].split(' '));t.words.forEach(w=>(TW[w]??=[]).push(t));t.sent=[];let p='';
 for(const l of t.s.trim().split('\n')){if(l[0]==='#'){p=l.slice(1);continue}const[a,ru,alt='']=l.split('|'),tk=a.split(' '),h=tk.join('');const s={id:h,h,t:tk,ru,p,topic:t,acc:[h,...alt.split(';').filter(Boolean)],w:[...new Set(tk.map(x=>t.link?.[x]||x))]};
  if(/中间/.test(h)&&/和/.test(h)){const m=h.match(/^(.+?在)(.+)和(.+?)中间$/);if(m)s.acc.push(`${m[1]}${m[3]}和${m[2]}中间`)}
  if(/有一?[个本只张]/.test(h))s.acc.push(h.replace(/有一[个本只张]/,'有'));
  t.sent.push(s);S[h]??=s}
 t.scenes.forEach((c,i)=>c.q.forEach((q,j)=>{const id=`${t.id}-${i}-${j}`,qt=q[0].split(' '),A=q[2].map(x=>x.split(' ')),at=A[0];
  Q[id]={id,topic:t,scene:c,i,q:qt,qh:qt.join(''),ru:q[1],t:at,h:at.join(''),aru:q[3],acc:A.map(x=>x.join('')),short:A.flatMap(shorts).map(x=>x.join('')),w:[...new Set(at.map(x=>t.link?.[x]||x))]}}))}
function shorts(a){const o=[],i=a.indexOf('在'),k=a.findIndex(x=>x==='有'||x==='是');if(i>0)o.push(a.slice(i),a.slice(i+1));if(k>0)o.push(a.slice(k),a.slice(k+1).filter(x=>!/^(一|两)[个本只张把]$/.test(x)));const g=a.findIndex(x=>x==='更'||x==='比');if(g>0)o.push(a.slice(0,g));return o.filter(x=>x.length)}
// ---------- проверка ответа
const clean=s=>s.normalize('NFKC').replace(/t恤衫?/gi,'T恤').replace(/2/g,'两').replace(/1/g,'一').replace(/[^\u4e00-\u9fffa-zA-Z]/g,'');
// Приводит равноценные варианты к одному виду: 前边=前面, 桌子上面=桌子上, 学校的右边=学校右边, 跟=和
function canon(s){s=clean(s);return s.replace(/(前|后|上|下|里|外)(边|头)/g,'$1面').replace(/(左|右|旁|东北|东南|西北|西南|东|南|西|北)面/g,'$1边').replace(/旁(?!边)/g,'旁边')
 .replace(/的(?=(左边|右边|前面|后面|上面|下面|里面|外面|中间|旁边|对面|附近|[东南西北]{1,2}边))/g,'').replace(/之间|当中/g,'中间').replace(/([^在]|^在)(上|下|里)面(?!有|是|在$)/g,(m,a,b)=>a+b).replace(/([^在])(上|下|里)面(?=有|是)/g,'$1$2')
 .replace(/跟/g,'和').replace(/汽车/g,'车').replace(/书包/g,'包').replace(/看上去/g,'看起来').replace(/一点(?!儿)/g,'一点儿').replace(/这个/g,'这').replace(/那个/g,'那').replace(/哪里|哪(?!儿|个)/g,m=>m==='哪里'?'哪儿':m).replace(/穿着/g,'穿').replace(/咖啡色/g,'棕色').replace(/粉红色/g,'粉色').replace(/橘色|橘黄色/g,'橙色').replace(/(色)的?$/,'$1').replace(/([红蓝绿黄黑白灰棕紫])的/g,'$1色的').replace(/一[部台]手机/g,'一个手机')}
const RULES=[
 [/比.{1,6}(很|非常|更)/,()=>1,'После 比 «чем» не ставят 很 «очень»: признак идёт сразу.'],
 [/比.{1,5}一样/,()=>1,'С 一样 «одинаковый» нужно 和 «и», а не 比 «чем».'],
 [/在(?:[上下里](?!面)[^有是]|(?:[上下里前后外对]面|[左右旁东南西北]+边|中间)[^有是])/,()=>1,'Сначала предмет или место, потом сторона: «стол + на», а не «на + стол».'],
 [/更很|很更/,()=>1,'更 «ещё более» и 很 «очень» вместе не ставят.'],
 [/比较.*[这那他她我狗猫]/,(a,e)=>!/比较/.test(e),'比较 «довольно» ни с чем не сравнивает. Для «чем» нужно 比.'],
 [/中间.*和/,(a,e)=>/和.*中间/.test(e),'中间 «между» стоит после обоих предметов: А 和 Б 中间.'],
 [/的?(眼睛|头发|毛|T恤|裤子|鞋|包|衣服).*很.色/,()=>1,'Перед цветом ставят 是 «быть», а не 很 «очень»: 是……的.'],
 [/^/,(a,e)=>/在/.test(e)&&!/在/.test(a),'Не хватает 在 «находиться». Без него нельзя сказать, где предмет.'],
 [/^/,(a,e)=>/有/.test(e)&&!/没有/.test(e)&&!/有/.test(a),'Не хватает 有 «есть»: место + 有 + предмет.'],
 [/^/,(a,e)=>/没有/.test(e)&&!/没有/.test(a),'Здесь нужно 没有 «не так, как»: А 没有 Б + признак.'],
 [/^/,(a,e)=>/比/.test(e)&&!/比/.test(a),'Для сравнения двух предметов нужно 比 «чем»: А 比 Б + признак.'],
 [/^/,(a,e)=>/是/.test(e)&&!/是/.test(a),'Не хватает 是 «быть».'],
 [/^/,(a,e)=>/一[个本只张]/.test(e)&&/一/.test(a)&&!/一[个本只张把]/.test(a),'Между числом и предметом нужно счётное слово, например 个.'],
 [/^/,(a,e)=>/色的./.test(e)&&/色[^的]/.test(a),'Между цветом и предметом нужна частица 的.'],
 [/^/,(a,e)=>(e.match(/的/g)||[]).length>(a.match(/的/g)||[]).length,'Не хватает частицы 的.'],
];
function lcs(a,b){const n=a.length,m=b.length,d=Array.from({length:n+1},()=>Array(m+1).fill(0));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);const A=[],B=[];let i=0,j=0;while(i<n&&j<m)if(a[i]===b[j]){A[i++]=1;B[j++]=1}else if(d[i+1][j]>=d[i][j+1])i++;else j++;return{n:d[0][0],A:[...a].map((_,k)=>!!A[k]),B:[...b].map((_,k)=>!!B[k])}}
const bag=s=>[...s].sort().join('');
const HOM={再:'zai',做:'zuo',坐:'zuo',进:'jin',住:'zhu',们:'men',门:'men',买:'mai',卖:'mai'};
const p1=c=>HOM[c]||Z[c]?.py.normalize('NFD').replace(/[\u0300-\u0304\u030c]/g,'').normalize('NFC');
// -> {ok, short, miss:[], notes:[], hz, ord, gr, best, dA, dB}
function check(ans,acc,short=[]){const a=canon(ans);if(!a)return{ok:false,empty:true,notes:[]};
 const hit=acc.find(x=>canon(x)===a);if(hit)return{ok:true,best:hit,notes:[]};
 if(short.some(x=>canon(x)===a))return{ok:true,short:true,best:acc[0],notes:[]};
 let best=acc[0],sc=-1;for(const x of acc){const c=canon(x),v=lcs(a,c).n*2/(a.length+c.length)+(bag(a)===bag(c)?1:0);if(v>sc+1e-9){sc=v;best=x}}
 const e=canon(best),r=lcs(a,e),notes=[],ea=[...e],extra=[...a].filter(c=>{const i=ea.indexOf(c);if(i<0)return true;ea.splice(i,1);return false}),miss=ea;
 const same=!extra.length&&!miss.length,common=a.length-extra.length,ord=common<2?null:same?false:r.n===common;
 for(const c of extra){const m=miss.find(x=>x!==c&&p1(x)&&p1(x)===p1(c));if(m)notes.push(`${c} и ${m} читаются похоже, но значат разное. Здесь нужен ${m}.`)}
 if(ord===false)notes.push(same?'Все слова верные, но порядок другой.':'Часть слов стоит не на своём месте.');
 let gr=true;for(const[re,f,t]of RULES)if(re.test(a)&&f(a,e)&&!(re.source!=='^'&&re.test(e))){notes.push(t);gr=false;if(notes.length>2)break}
 if(!notes.length){if(miss.length)notes.push('Не хватает: '+miss.join('、')+'.');if(extra.length)notes.push('Лишнее: '+extra.join('、')+'.')}
 return{ok:false,best,notes:[...new Set(notes)].slice(0,3),hz:!extra.length&&!miss.length,ord,gr:gr&&!same,extra,miss,close:sc%1}}
// ---------- прогресс. Навык: [уровень 0–3, когда повторить, ошибок, когда менялся]
const SK=['k','r','t','u'],SKN={k:'узнаю',r:'читаю',t:'помню',u:'использую'},PC=[0,40,75,100],GAP=[0,10*6e4,8*36e5,4*864e5];
let P={v:1,w:{},s:{},p:{},q:{},d:{}};
const num=x=>Array.isArray(x)?[0,1,2,3].map(i=>+x[i]||0):null;
function merge(o){let ch=false;for(const g of['s','p','q','w'])for(const id in o?.[g]||{}){const src=o[g][id];if(g==='w'||g==='p'){const d=P[g][id]??={};for(const k in src){const n=num(src[k]);if(n&&(!d[k]||n[3]>d[k][3])){d[k]=n;ch=true}}}else{const n=num(src);if(n&&(!P[g][id]||n[3]>P[g][id][3])){P[g][id]=n;ch=true}}}
 for(const d in o?.d||{})if(/^\d{4}-\d\d-\d\d$/.test(d)&&(+o.d[d]||0)>(P.d[d]||0)){P.d[d]=+o.d[d];ch=true}return ch}
const cell=(g,id,k)=>k?(P[g][id]??={})[k]??=[0,0,0,0]:P[g][id]??=[0,0,0,0];
const peek=(g,id,k)=>(k?P[g][id]?.[k]:P[g][id])||[0,0,0,0];
// good: true, false. cap: предел уровня для этого вида задания. hint: подсказка была, уровень не растёт
function mark(g,id,k,good,{cap=3,hint=false}={}){const c=cell(g,id,k),t=Date.now();if(good){if(!hint){if(c[0]<cap&&(c[0]===0||t>=c[1])){c[0]++;c[1]=t+GAP[c[0]]}else if(c[0]>=cap&&t>=c[1])c[1]=t+GAP[c[0]]}else if(c[0]===0)c[1]=t}else{c[0]=Math.max(0,c[0]-1);c[1]=t;c[2]++}c[3]=t;return c[0]}
const wpc=w=>SK.reduce((a,k)=>a+PC[peek('w',w,k)[0]],0)/4;
const known=w=>SK.every(k=>peek('w',w,k)[0]>=2);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const ppc=p=>avg(['b','x'].map(k=>PC[peek('p',p,k)[0]]));
const tpc=t=>Math.round(.7*avg(t.words.map(wpc))+.3*avg(t.pats.map(p=>ppc(p.id))));
const gpc=g=>Math.round(avg(g[1].split(' ').map(wpc)));
// Важность: недавние ошибки, затем срок повторения, затем новое, затем выученное
function pri(c,i=0){const t=Date.now(),[l,due,err,at]=c;let v;if(at&&l<2&&err&&due<=t)v=90+Math.min(err,5)*6;else if(l>0&&due<=t)v=62-l*4+Math.min(err,5)*2;else if(!at)v=46-i*.5;else if(l===0)v=70;else v=10-l*3+Math.min(err,5);return v+Math.random()*12}
const by=(a,f)=>a.map((x,i)=>[f(x,i),x]).sort((p,q)=>q[0]-p[0]).map(x=>x[1]);
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// ---------- задания
const MARK=['\u0304','\u0301','\u030c','\u0300'];
function tones(py){let d=[...py.normalize('NFD')];if(!d.some(c=>MARK.includes(c))){const i=d.findIndex(c=>/[aeiou]/.test(c));d.splice(i+1,0,'\u0304')}const at=d.map((c,i)=>MARK.includes(c)?i:-1).filter(i=>i>=0),o=new Set;let g=0;while(o.size<3&&g++<60){const e=[...d],i=at[Math.random()*at.length|0];e[i]=MARK[Math.random()*4|0];const s=e.join('').normalize('NFC');if(s!==py.normalize('NFC'))o.add(s)}return[...o]}
const g1=s=>s.split(/[,;(]/)[0].trim();
function wordOpts(w,t){const T=TW[w]?.[0]||t,gr=T.groups.find(g=>g[1].split(' ').includes(w))?.[1].split(' ')||[],ok=x=>x!==w&&W[x].py!==W[w].py&&g1(W[x].ru)!==g1(W[w].ru)&&!(x.includes(w)||w.includes(x))&&!(/красив/.test(W[x].ru)&&/красив/.test(W[w].ru))||x!==w&&/^(不)?一样$/.test(x)&&/^(不)?一样$/.test(w);
 const a=shuf(gr.filter(ok)),b=shuf(T.words.filter(x=>!gr.includes(x)&&ok(x))),o=[];for(const x of[...a,...b]){if(o.length>2)break;if(!o.some(y=>g1(W[y].ru)===g1(W[x].ru)||y.includes(x)||x.includes(y)))o.push(x)}return shuf([w,...o])}
const mk={
 card:w=>({g:'card',w}),
 pick:(w,v,t)=>({g:'pick',v,w,o:v==='py'?shuf([W[w].py,...tones(W[w].py)]):wordOpts(w,t)}),
 spick:s=>{const T=s.topic,o=[];for(const x of[...shuf(T.sent.filter(x=>x.p===s.p)),...shuf(T.sent)]){if(o.length>2)break;if(x!==s&&x.ru!==s.ru&&!o.includes(x.ru)&&!x.acc.some(a=>s.acc.includes(a)))o.push(x.ru)}return{g:'pick',v:'sr',s:s.h,o:shuf([s.ru,...o])}},
 build:s=>{let o=[...s.t];if(peek('s',s.h)[0]>0){const x=shuf(['是','很','比','在','有'].filter(c=>!s.h.includes(c)))[0];if(x)o.push(x)}let r,n=0;do r=shuf(o);while(r.join()===o.join()&&n++<9);return{g:'build',s:s.h,o:r}},
 pic:q=>({g:'pic',q:q.id}),write:s=>({g:'write',s:s.h}),wword:w=>({g:'write',w}),
 say:(k,id)=>({g:'say',k,id})};
const VS=[['k','zh'],['r','py'],['t','ru']];
const weakV=w=>by(VS,([k])=>pri(peek('w',w,k)))[0][1];
const sentPri=(s,i)=>pri(peek('s',s.h),i)+(100-ppc(s.p))*.1;
const pool=(t,n,k)=>by(t.words,(w,i)=>(k?pri(peek('w',w,k),i):Math.max(...['k','r','t'].map(x=>pri(peek('w',w,x),i))))).slice(0,n);
const qpool=t=>by(Object.values(Q).filter(q=>q.topic===t),(q,i)=>pri(peek('q',q.id),i*.6));
function sceneQs(t,n){const o=[];for(const q of qpool(t)){if(o.length>=n)break;if(o.includes(q))continue;const same=Object.values(Q).filter(x=>x.scene===q.scene);o.push(...by(same,x=>pri(peek('q',x.id))).slice(0,Math.min(3,n-o.length)))}return o}
const GAMES={
 card:t=>pool(t,8).map(mk.card),
 pick:t=>[...pool(t,8).map(w=>mk.pick(w,weakV(w),t)),...pool(t,6,'k').filter(w=>w!=='上'&&w!=='里').slice(0,2).map(w=>mk.pick(w,'au',t)),...by(t.sent,sentPri).slice(0,2).map(mk.spick)],
 build:t=>by(t.sent,sentPri).slice(0,8).map(mk.build),
 pic:t=>sceneQs(t,8).map(mk.pic),
 write:t=>[...pool(t,2,'t').map(mk.wword),...by(t.sent,sentPri).slice(0,6).map(mk.write)],
 say:t=>[...pool(t,2,'r').map(w=>mk.say('w',w)),...by(t.sent,sentPri).slice(0,4).map((s,i)=>mk.say(i<2?'read':'ru',s.h)),...sceneQs(t,2).map(q=>mk.say('pic',q.id))]};
// Умное занятие: новые слова сначала показываем, потом проверяем; дальше предложения с этими словами
function smart(t){const nw=t.words.filter(w=>!P.w[w]).slice(0,4),old=by(t.words.filter(w=>P.w[w]),w=>Math.max(...SK.slice(0,3).map(k=>pri(peek('w',w,k))))).slice(0,nw.length?3:6);
 const o=[...nw.map(mk.card),...shuf([...nw.map(w=>mk.pick(w,'zh',t)),...old.map(w=>mk.pick(w,weakV(w),t))]),...nw.slice(0,2).map(w=>mk.pick(w,'py',t))];
 const seen=w=>P.w[w]||nw.includes(w),fit=s=>s.w.filter(w=>t.words.includes(w)).every(seen),ss=by(t.sent,(s,i)=>sentPri(s,i)+(fit(s)?40:0)).slice(0,4);
 ss.forEach(s=>{const l=peek('s',s.h)[0];o.push(l<1?mk.build(s):mk.write(s))});const fq=by(Object.values(Q).filter(q=>q.topic===t),(q,i)=>pri(peek('q',q.id),i*.6)+(q.w.filter(w=>t.words.includes(w)).every(seen)?40:0)).slice(0,2);
 return[...o,...fq.map(mk.pic)]}
const dueW=()=>Object.keys(P.w).filter(w=>TW[w]&&SK.some(k=>{const c=peek('w',w,k);return c[3]&&c[1]<=Date.now()}));
const hard=()=>Object.keys(P.w).filter(w=>TW[w]&&SK.some(k=>{const c=peek('w',w,k);return c[2]&&c[0]<2})).sort((a,b)=>errs(b)-errs(a));
const errs=w=>SK.reduce((a,k)=>a+peek('w',w,k)[2],0);
function review(){const w=by(dueW(),w=>Math.max(...SK.map(k=>peek('w',w,k)[3]?pri(peek('w',w,k)):0))).slice(0,9),o=w.map(x=>{const k=by(SK.filter(k=>peek('w',x,k)[3]),k=>pri(peek('w',x,k)))[0];if(k!=='u')return mk.pick(x,{k:'zh',r:'py',t:'ru'}[k]);const s=shuf(TW[x][0].sent.filter(s=>s.w.includes(x)))[0];return s?mk.build(s):mk.pick(x,'zh')});
 const s=by(Object.keys(P.s).filter(h=>S[h]&&P.s[h][1]<=Date.now()),h=>pri(P.s[h])).slice(0,4).map(h=>P.s[h][0]?mk.write(S[h]):mk.build(S[h]));return[...o,...s]}
return{W,Z,S,Q,TW,COMBO,topics,topic,info,seg,pyOf,end,isQ,clean,canon,check,lcs,P,merge,mark,peek,wpc,known,ppc,tpc,gpc,SK,SKN,PC,GAMES,smart,review,dueW,hard,errs,mk,HAN,up}})();
