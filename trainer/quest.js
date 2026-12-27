// Игровой слой поверх ядра: опыт, уровни, цель дня, шаги тем, короткие тренировки, блиц, пары и боссы. Без интерфейса.
window.Quest=(()=>{
const T=Trainer,P=T.P,{by,pri,shuf,mk,peek,lv,stat}=T;
const g1=w=>T.W[w].ru.split(/[,;(]/)[0].trim(),seen=w=>!!P.w[w],noEar=w=>w!=='上'&&w!=='里';
// ---------- опыт и уровни. Уровень n открывается на 50·n·(n−1) очках: 100, 300, 600, 1000…
const add=(d,n)=>{P.xp[d]=(P.xp[d]||0)+n};
const total=()=>Object.values(P.xp).reduce((a,b)=>a+b,0);
function level(x=total()){let n=1;while(50*n*(n+1)<=x)n++;const a=50*n*(n-1),b=50*n*(n+1);return{n,x,from:a,to:b,pc:Math.round(100*(x-a)/(b-a))}}
// До появления опыта задания уже считались по дням: переводим их в очки один раз
function seed(){if(Object.keys(P.xp).length)return;for(const d in P.d)P.xp[d]=P.d[d]*10}
// ---------- цель дня: разные слова, на которые сегодня был верный ответ
const GOALS=[10,20,40,60];
const goal=()=>P.goal?.[0]||20,setGoal=n=>{P.goal=[n,Date.now()]};
const today=()=>{const t=new Date().setHours(0,0,0,0);return Object.keys(P.w).filter(w=>T.TW[w]&&T.SK.some(k=>{const c=peek('w',w,k);return c[3]>=t&&c[0]>0})).length};
// ---------- шаги темы: по 5–7 слов
const CH={};
const steps=t=>CH[t.id]??=(()=>{const n=Math.max(1,Math.round(t.words.length/6)),o=[];for(let i=0;i<n;i++)o.push(t.words.slice(Math.round(i*t.words.length/n),Math.round((i+1)*t.words.length/n)));return o})();
// Шаг пройден, когда каждое слово хотя бы раз верно узнано и прочитано
const got=w=>lv(w,'k')>0&&lv(w,'r')>0;
const stepPc=s=>Math.round(100*s.reduce((a,w)=>a+(seen(w)?.2:0)+(lv(w,'k')>0?.4:0)+(lv(w,'r')>0?.4:0),0)/s.length);
const nextStep=t=>{const i=steps(t).findIndex(s=>!s.every(got));return i<0?0:i};
const stepsDone=t=>steps(t).filter(s=>s.every(got)).length;
// ---------- задания
const uniq=ws=>{const o=[];for(const w of ws)if(!o.some(x=>x===w||g1(x)===g1(w)))o.push(w);return o};
const pairs=(ws,st)=>({g:'pairs',ws,a:shuf(ws.map((_,i)=>i)),b:shuf(ws.map((_,i)=>i)),st});
const weak=(ws,ks=['k','r','a','t'])=>by(ws,w=>Math.max(...ks.map(k=>pri(peek('w',w,k)))));
const started=()=>Object.keys(P.w).filter(w=>T.TW[w]);
// Одно и то же слово не должно идти два раза подряд
function mix(a){let b=a,n=0;const id=x=>x.w||x.id;do b=shuf(a);while(n++<40&&b.some((x,i)=>i&&id(x)===id(b[i-1])));return b}
const STAGES=['Новые слова','Найди пару','Проверь себя','Предложение','На слух'];
// Короткая тренировка: новые слова, пары, 10 вопросов, одно предложение, слух
// learn: слова, которые ученик только что отметил как новые
function session(poolW,n=5,learn=[]){const fl=T.flagged().filter(w=>!seen(w)&&poolW.includes(w)),nw=uniq([...fl,...poolW.filter(w=>!seen(w))]).slice(0,n),rest=weak(poolW.filter(w=>seen(w)&&stat(w)<4)),
  focus=learn.length?uniq([...learn,...(learn.length<4?rest:[])]).slice(0,Math.max(4,learn.length)):nw.length>3?nw:uniq([...nw,...rest,...weak(started()),...T.byFreq()]).slice(0,5),nn=focus.filter(w=>!seen(w)),
  old=weak(started().filter(w=>!focus.includes(w)&&(stat(w)<4||T.flag(w)))).slice(0,5),out=[];
 const put=(st,l)=>l.forEach(x=>out.push({...x,st}));
 put(0,nn.map(mk.card));put(1,[pairs(focus.slice(0,6))]);
 const q=[...old.map((w,i)=>i%2?mk.say('w',w):mk.pick(w,T.weakV(w))),...shuf(focus).slice(0,4).map(w=>mk.say('w',w)),...shuf(focus).slice(0,3).map(w=>mk.pick(w,'py')),...shuf(focus).map(w=>Pix.quiz(w)?Pix.mk(w):mk.pick(w,'ru')),...shuf(focus).map(w=>mk.pick(w,'zh'))].slice(0,10);
 put(2,mix(q));
 const know=w=>seen(w)||focus.includes(w)||!T.TW[w],S=Object.values(T.S),fit=S.filter(s=>s.t.length>1&&s.w.every(know)),s=by(fit,s=>(s.w.some(w=>focus.includes(w))?40:0)+pri(peek('s',s.h))*.3)[0];
 if(s)put(3,[mk.build(s)]);
 put(4,uniq([...shuf(focus),...old]).filter(noEar).slice(0,4).map(w=>mk.pick(w,'au')));return out}
// Слова для игр без темы: уже начатые, а если их мало, самые частые из Speaking
const base=(ws,n)=>{const a=ws.filter(seen);return a.length>=n?a:uniq([...a,...ws.filter(w=>!a.includes(w))]).slice(0,Math.max(n,a.length))};
const all=t=>t?t.words:T.byFreq();
function blitz(t){const ws=weak(base(all(t),8),['k','a','t']).slice(0,12),o=[];for(let i=0;i<12;i++){const w=ws[i%ws.length];o.push(i%3!==1&&i%2&&Pix.quiz(w)?Pix.mk(w):mk.pick(w,i%3===1&&noEar(w)?'au':i%3===2?'ru':'zh',t))}return mix(o)}
function pairRounds(t,n=3){let ws=uniq(weak(base(all(t),n*5),['k','t'])),o=[];if(ws.length<5)ws=uniq([...ws,...all(t)]);for(let i=0;i<n;i++){let a=ws.slice(i*5,i*5+5);if(a.length<5)a=uniq([...a,...shuf(ws)]).slice(0,5);if(a.length>2)o.push(pairs(a))}return o}
const ear=()=>weak(base(all(),10),['a']).filter(noEar).slice(0,10).map(w=>mk.pick(w,'au'));
const guess=()=>weak(base(all(),10),['k']).slice(0,10).map(w=>mk.pick(w,'zh'));
const pics=t=>weak(t?t.words.filter(Pix.quiz):base(all().filter(Pix.quiz),10),['t']).slice(0,10).map(Pix.mk);
const where=t=>Pix.where(8,t);
const sent=()=>{const know=w=>seen(w)||!T.TW[w];return by(Object.values(T.S).filter(s=>s.t.length>1),s=>pri(peek('s',s.h))+(s.w.every(know)?60:0)-s.w.filter(w=>!know(w)).length*12).slice(0,6).map(mk.build)};
// ---------- босс темы: перевод, чтение, произношение и предложения
const LIVES=3;
function boss(t){const w=shuf(t.words),at=(i,n)=>Array.from({length:n},(_,j)=>w[(i+j)%w.length]),qa=shuf(Object.values(T.Q).filter(q=>q.topic===t&&!q.scene))[0],ss=shuf(t.sent.filter(s=>s.t.length>1)).slice(0,qa?2:3);
 return[...mix([...at(0,3).map(x=>mk.pick(x,'zh',t)),...at(3,2).map(x=>Pix.quiz(x)?Pix.mk(x):mk.pick(x,'ru',t)),...at(5,2).map(x=>mk.pick(x,'py',t))]),...at(7,3).map(x=>mk.say('w',x)),...ss.map(mk.build),...(qa?[mk.qa(qa)]:[])]}
const won=t=>P.b[t.id]?.[0]||0,win=(t,pc)=>{P.b[t.id]=[Date.now(),Math.max(pc,P.b[t.id]?.[1]||0)]};
// Рекорды: true, если результат лучше прежнего
const best=k=>P.rec[k]?.[0]||0,record=(k,n)=>{if(n<=best(k))return false;P.rec[k]=[n,Date.now()];return true};
return{add,total,level,seed,GOALS,goal,setGoal,today,steps,stepPc,nextStep,stepsDone,got,session,STAGES,blitz,pairs,pairRounds,ear,guess,sent,pics,where,boss,LIVES,won,win,best,record,all}})();
