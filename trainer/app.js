{
const T=Trainer,$=(s,e=document)=>e.querySelector(s),app=$('#app'),sheet=$('#sheet'),LS='cvgt-v1',esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
let sample=null,ref=null,ME=null,where='Прогресс хранится в этом браузере на этом устройстве.',R=null; // R: занятие {t,title,list,i,ok,no,ph,hint,...}
// ---------- разметка
const IC={snd:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 mic:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'};
const w1=(w,b)=>b?`<span class="w" data-w="${w}">${w}</span>`:`<span class="w" data-w="${w}" role="button" tabindex="0">${w}</span>`;
// zh: китайский текст, где каждое слово можно нажать
const zh=(x,b)=>`<span class="zh" lang="zh-CN">${(Array.isArray(x)?x:T.seg(x)).map(w=>T.info(w)?w1(w,b):esc(w)).join('')}</span>`;
const rich=s=>esc(s).replace(/(?:T恤|[\u4e00-\u9fff])+/g,m=>`${zh(m)} <span class="py">${T.seg(m).map(w=>T.info(w)?.py||'').join(' ')}</span>`);
const snd=(t,s='')=>`<button class="snd ${s}" data-snd="${esc(t)}" aria-label="Прослушать">${IC.snd}</button>`;
const line=(h,t,ru)=>`<div class="ln">${snd(h,'s')}<div>${zh([...t,T.end(h)])}<span class="py">${T.pyOf(t)}${T.isQ(h)?'?':'.'}</span><span class="mut">${esc(ru)}</span></div></div>`;
const bar=p=>`<div class="bar"><i style="width:${p}%"></i></div>`;
const col=t=>`--c:light-dark(${t.color},${t.dark})`;
let tt;const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3800)};
const play=async(t,b,rate=1)=>{document.querySelectorAll('.snd.on').forEach(x=>x.classList.remove('on'));b?.classList.add('on');try{await Sound.play(t,rate)}catch(e){toast(e.message)}finally{b?.classList.remove('on')}};
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;
// ---------- сохранение
const day=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
let sv,busy=false,again=false;
function save(){try{localStorage.setItem(LS,JSON.stringify(T.P))}catch{where='Браузер не разрешает сохранять прогресс. Открой страницу в обычном окне.'}if(ref){clearTimeout(sv);sv=setTimeout(push,2500)}}
async function push(){if(busy){again=true;return}busy=true;try{await ref.set(JSON.parse(JSON.stringify(T.P)));where='Прогресс сохраняется в твоём аккаунте Claude и виден на всех устройствах.'}catch{where='Облако недоступно, прогресс хранится в этом браузере.'}busy=false;if(again){again=false;push()}}
const keep=()=>{try{if(R&&!R.end&&R.list.length)localStorage.setItem(LS+'-run',JSON.stringify({t:R.t?.id||'',title:R.title,list:R.list,i:R.ph==='done'?R.i+1:R.i,ok:R.ok,no:R.no,at:Date.now()}));else localStorage.removeItem(LS+'-run')}catch{}};
const saved=()=>{try{const o=JSON.parse(localStorage.getItem(LS+'-run'));return o&&Date.now()-o.at<864e5&&o.i<o.list.length&&o.list.every(x=>(!x.w||T.W[x.w])&&(!x.s||T.S[x.s])&&(!x.q||T.Q[x.q])&&(x.g!=='say'||(x.k==='w'?T.W:x.k==='pic'?T.Q:T.S)[x.id]))?o:null}catch{return null}};
// ---------- главная
const HERO={bg:'room',it:[['table',250,424,1.15],['book',215,290,.95],['cup',310,290,.85],['cat',250,424,.85],['box',470,424,1.15,{in:'phone'}],['chair',650,424,1.1],['bag',655,334,.66]],say:['','书在桌子上','杯子在书右边','猫在桌子下面','手机在盒子里','椅子在盒子右边','包在椅子上']};
const HR={书在桌子上:'Книга на столе.',杯子在书右边:'Чашка справа от книги.',猫在桌子下面:'Кошка под столом.',手机在盒子里:'Телефон в коробке.',椅子在盒子右边:'Стул справа от коробки.',包在椅子上:'Сумка на стуле.'};
const heroLine=h=>line(h,T.seg(h).flatMap(x=>x),HR[h]);
function streak(){let n=0,d=new Date();const k=()=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;if(!T.P.d[k()])d.setDate(d.getDate()-1);while(T.P.d[k()]){n++;d.setDate(d.getDate()-1)}return n}
function home(){R=null;Sound.stop();const all=[...new Set(T.topics.flatMap(t=>t.words))],kn=all.filter(T.known).length,due=T.dueW().length,hd=T.hard(),run=saved(),next=T.topics.find(t=>T.tpc(t)<70)||T.topics[0],today=T.P.d[day()]||0,st=streak();
 app.innerHTML=`<header class="hero"><div><div><h1>Chinese Vocabulary &amp; Grammar Trainer</h1><p>Читай иероглифы, произноси и собирай предложения сам, без подсказок.</p><div class="row" style="${col(next)}">${run?`<button class="ink" data-do="resume">Продолжить: ${esc(run.title)}, ${run.i+1} из ${run.list.length}</button>`:''}<button class="${run?'':'ink'}" data-smart="${next.id}">Занятие: ${esc(next.ru.toLowerCase())}</button></div></div>
 <div>${Art.scene(HERO,'Комната: нажимай на предметы')}<div class="say" id="say">${heroLine('猫在桌子下面')}</div><p class="mut" style="margin:4px 0 0">Нажми на любой предмет в комнате или на любой иероглиф.</p></div></div></header>
 <main class="wrap"><h2>Темы</h2><div class="tiles">${T.topics.map(t=>{const p=T.tpc(t);return `<button class="tile" data-topic="${t.id}" style="--a:${t.color};--b:${t.dark}"><span class="sg zh" lang="zh-CN">${t.sign}</span><span><b>${esc(t.ru)}</b><small><span class="zh" lang="zh-CN">${t.zh}</span> ${t.py}</small><small>${t.words.length} ${plural(t.words.length,'слово','слова','слов')}, ${t.pats.length} ${plural(t.pats.length,'правило','правила','правил')}</small></span><span class="pc">${p}%</span>${bar(p)}</button>`}).join('')}</div>
 <h2>Прогресс</h2><div class="stats"><div><b>${kn} из ${all.length}</b><span>слов освоено полностью</span></div><div><b>${due}</b><span>слов пора повторить</span></div><div><b>${today}</b><span>${plural(today,'задание','задания','заданий')} сегодня</span></div><div><b>${st}</b><span>${plural(st,'день','дня','дней')} подряд</span></div></div>
 <div class="row"><button class="go" data-do="review" ${due||Object.keys(T.P.s).length?'':'disabled'}>Повторить сложное и забытое</button></div>
 ${hd.length?`<h3 style="margin:24px 0 10px">Чаще всего ошибаешься</h3><div class="words">${hd.slice(0,8).map(wd).join('')}</div>`:''}
 <div style="margin-top:34px"><details><summary>Как считается прогресс</summary><p>У каждого слова четыре навыка: узнаю иероглифы, читаю с тонами, помню перевод, использую в предложении. Один верный ответ даёт только 40% навыка. Следующий уровень откроется минимум через 10 минут, последний через 8 часов. Поэтому 100% за один вечер набрать нельзя.</p><p>Слово освоено, когда все четыре навыка подтверждены повторно. Ошибка снижает уровень, и слово возвращается чаще. Ответ с подсказкой уровень не повышает. Процент темы: на 70% слова, на 30% правила.</p></details>
 <details><summary>Перенести прогресс на другое устройство</summary><p class="mut">${esc(where)}</p><p>Скопируй код здесь и вставь его в тренажёре на другом устройстве. Прогресс объединится, ничего не пропадёт.</p><div class="row"><button data-do="copy">Скопировать код</button></div><textarea id="code" aria-label="Код прогресса" placeholder="Вставь код сюда"></textarea><div class="row"><button data-do="paste">Загрузить код</button></div></details>
 <details><summary>О тренажёре и записях</summary><p>Слова и предложения составлены для этого тренажёра, это не материалы преподавателя. Отдельные слова и слоги читают дикторы Chen Wang и Yue Tan из набора <a href="https://github.com/hugolpz/audio-cmn">Audio-CMN</a> (Hugo Pierre Lopez, Nicolas Vion, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, собраны в общие файлы). Предложения, сочетания и слова, которых в наборе нет, читает синтезатор речи.</p></details></div></main>`;scrollTo(0,0)}
const wd=w=>{const p=T.wpc(w),x=T.W[w];return `<button class="wd ${T.known(w)?'k':''}" data-w="${w}"><span class="zh" lang="zh-CN">${w}</span><span class="py">${x.py}</span><small>${esc(x.ru)}</small>${bar(p)}</button>`};
// ---------- экран темы
const GM=[['card','Карточки','Прочитай, вспомни, послушай, повтори','<rect x="6" y="10" width="24" height="28" rx="4" fill="currentColor" opacity=".35"/><rect x="16" y="5" width="24" height="28" rx="4" fill="currentColor"/>'],
 ['pick','Выбери ответ','Перевод, иероглифы, тоны, на слух','<rect x="5" y="6" width="36" height="14" rx="5" fill="currentColor"/><rect x="5" y="25" width="36" height="14" rx="5" fill="currentColor" opacity=".35"/><path d="M13 13l4 4 8-8" stroke="var(--card)" stroke-width="3.4" fill="none"/>'],
 ['build','Собери предложение','Расставь слова по порядку','<rect x="3" y="18" width="14" height="12" rx="4" fill="currentColor"/><rect x="19" y="18" width="10" height="12" rx="4" fill="currentColor" opacity=".35"/><rect x="31" y="18" width="13" height="12" rx="4" fill="currentColor"/>'],
 ['pic','Картинка','Посмотри и ответь, где что или какое оно','<rect x="4" y="8" width="38" height="30" rx="5" fill="currentColor" opacity=".35"/><path d="M4 34L17 20l9 9 6-6 10 11v0a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill="currentColor"/><circle cx="32" cy="16" r="4" fill="currentColor"/>'],
 ['write','Перевод','Напиши по-китайски сам','<path d="M8 38l3-10L32 7l7 7-21 21Z" fill="currentColor"/><path d="M8 42h32" stroke="currentColor" stroke-width="3.4" opacity=".35"/>'],
 ['say','Устно','Ответь голосом','<rect x="16" y="4" width="14" height="22" rx="7" fill="currentColor"/><path d="M9 21a14 14 0 0 0 28 0M23 35v7" stroke="currentColor" stroke-width="3.4" fill="none" opacity=".5"/>']];
function topic(t){R=null;Sound.stop();const p=T.tpc(t),started=t.words.some(w=>T.P.w[w]);
 app.innerHTML=`<div style="${col(t)}"><header class="th"><div><button class="flat" data-do="home">‹ Все темы</button><div class="top"><span class="sg zh" lang="zh-CN">${t.sign}</span><div style="flex:1"><h1>${esc(t.ru)}</h1><p style="margin:6px 0 10px">${esc(t.goal)}</p><div class="row" style="flex-wrap:nowrap;max-width:560px"><div style="flex:1">${bar(p)}</div><b>${p}%</b></div></div></div><button class="go" data-smart="${t.id}">${started?'Продолжить занятие':'Начать занятие'}</button></div></header>
 <main class="wrap"><h2>Игры</h2><div class="games">${GM.map(([g,n,d,s])=>`<button class="gm" data-game="${g}" data-t="${t.id}"><svg viewBox="0 0 46 46" aria-hidden="true">${s}</svg><b>${n}</b><small>${d}</small></button>`).join('')}</div>
 <h2>Правила</h2><p class="mut" style="margin:4px 0 10px">Листай вбок. Каждое правило можно сразу потренировать.</p><div class="rules" tabindex="0" aria-label="Правила">${t.pats.map(rule.bind(null,t)).join('')}</div>
 <h2 style="margin-bottom:14px">Слова</h2>${t.groups.map(g=>`<section class="grp"><div><h3>${esc(g[0])}</h3><b>${T.gpc(g)}%</b></div><div class="words">${g[1].split(' ').map(wd).join('')}</div></section>`).join('')}</main></div>`;scrollTo(0,0)}
const rule=(t,p)=>{const ex=t.sent.filter(s=>s.p===p.id).slice(0,2);return `<article class="rule"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3>${esc(p.t)}</h3><b>${Math.round(T.ppc(p.id))}%</b></div><div class="fm">${p.f.split('|').map(x=>`<span${/[\u4e00-\u9fff]/.test(x)?' class="zh" lang="zh-CN"':''}>${/[\u4e00-\u9fff]/.test(x)?x.split(' / ').map(y=>w1(y)).join(' / '):esc(x)}</span>`).join('')}</div><p>${rich(p.why)}</p><div class="ex">${ex.map(s=>line(s.h,s.t,s.ru)).join('')}</div><div class="bad"><div class="no">Неверно: ${zh(p.bad[0])}</div><div class="yes">Верно: ${zh(p.bad[1])} <span class="py">${T.pyOf(T.seg(p.bad[1]))}</span></div><p style="margin-top:6px">${rich(p.bad[2])}</p></div><button class="go" style="margin-top:14px;width:100%" data-rule="${p.id}" data-t="${t.id}">Тренировать это правило</button></article>`};
// ---------- занятие
const start=(t,title,list)=>{if(!list.length)return toast('Пока нечего повторять. Начни с занятия по теме.');R={t,title,list,i:0,ok:0,no:0};before=snapshot();show()};
let before={};const snapshot=()=>Object.fromEntries(T.topics.map(t=>[t.id,T.tpc(t)]));
const cur=()=>R.list[R.i];
const HEAD={zh:'Что это значит?',ru:'Как это по-китайски?',py:'Как это читается? Смотри на тоны',au:'Что ты слышишь?',sr:'Что значит это предложение?'};
function show(){const k=cur();if(!k)return finish();Object.assign(R,{ph:'ask',hint:false,ans:[],txt:'',res:null,tries:0,at:Date.now()});paint();keep();
 const s=k.s&&T.S[k.s];if(k.g==='pick'&&k.v==='au')play(k.w);[k.w,k.s,k.q&&T.Q[k.q].qh].filter(Boolean).forEach(Sound.warm)}
function paint(){const k=cur(),t=R.t||T.TW[k.w]?.[0]||T.S[k.s]?.topic||T.Q[k.q]?.topic||T.topics[0],f={card,pick,build,pic,write,say:sayT}[k.g];
 app.innerHTML=`<div class="play" style="${col(t)}"><header><button class="flat" data-do="quit" aria-label="Закрыть занятие">×</button>${bar(100*R.i/R.list.length)}<b>${R.i+1}/${R.list.length}</b></header><section class="task" ${R.ph==='ask'&&!R.re?'':'style="animation:none"'}>${k.again?'<span class="tag">Ещё раз: здесь была ошибка</span>':''}${f(k)}</section>${R.ph==='done'?fb(k):''}</div>`;
 R.re=true;const x=$('.inp textarea');if(x&&R.ph==='ask'){x.value=R.txt;if(matchMedia('(hover:hover)').matches)x.focus();cands()}if(R.ph==='done'&&k.g!=='card'){R.at=Date.now();$('.fb .go')?.focus({preventScroll:true})}}
const upd=()=>{R.re=true;paint()};
const hintTag=()=>`<span class="tag" id="hint" ${R.hint?'':'hidden'}>С подсказкой: уровень не вырастет</span>`;
// Игра 1
function card(k){const x=T.W[k.w];return R.ph==='ask'?`<h2 class="ctr">Прочитай вслух и вспомни перевод</h2><div class="big">${zh([k.w])}</div><div class="act"><button class="go" data-do="flip">Проверить себя</button></div>`
 :`<div class="fl"><div class="big" style="margin:0">${zh([k.w])}</div><div class="py">${x.py}</div><div class="tr">${esc(x.ru)}</div><p style="max-width:46ch;margin:8px auto 0">${rich(x.ex)}</p></div><div class="row ctr">${snd(k.w)}<button data-slow="${k.w}">Медленно</button><button data-do="rep" id="rep">Повторить вслух</button></div><div class="live" id="live"></div><div class="act"><button data-self="0">Не помню</button><button data-self="1">Помню только часть</button><button class="go" data-self="2">Прочитал и помню</button></div>`}
// Игра 2
function pick(k){const v=k.v,x=k.w&&T.W[k.w],right=v==='py'?x.py:v==='sr'?T.S[k.s].ru:k.w,done=R.ph==='done';
 const q=v==='ru'?`<div class="big r">${esc(x.ru)}</div>`:v==='au'?`<div class="row ctr" style="margin:auto 0"><button class="mic xl" data-snd="${k.w}" aria-label="Прослушать">${IC.snd}</button><button data-slow="${k.w}">Медленно</button></div>`:v==='sr'?`<div class="big m">${zh([...T.S[k.s].t,T.end(k.s)])}</div>`:`<div class="big">${zh([k.w])}</div>`;
 return `<h2 class="ctr">${HEAD[v]}</h2>${q}${hintTag()}<div class="opts ${v==='sr'?'one':''}">${k.o.map((o,i)=>`<button data-opt="${i}" ${done?'disabled':''} class="${done?(o===right?'ok':R.ans[0]===i?'er':''):''}">${v==='py'?`<span class="py">${o}</span>`:v==='sr'?esc(o):v==='zh'?esc(T.W[o].ru):zh([o],1)}</button>`).join('')}</div>`}
// Игра 3
function build(k){const s=T.S[k.s];return `<h2>Собери предложение</h2><div class="big r" style="text-align:left;margin:0">${esc(s.ru)}</div><div class="slot">${R.ans.map((n,j)=>`<button class="tl" data-back="${j}">${zh([k.o[n]],1)}</button>`).join('')}</div>${hintTag()}<div class="bank">${k.o.map((o,i)=>`<button class="tl ${R.ans.includes(i)?'used':''}" data-tile="${i}" ${R.ans.includes(i)?'tabindex="-1"':''}>${zh([o],1)}</button>`).join('')}</div><p class="mut ctr">Удерживай плитку, чтобы открыть карточку слова.</p>${R.ph==='ask'?`<div class="act"><button data-do="hint">Подсказка</button><button class="go" data-do="chk" ${R.ans.length?'':'disabled'}>Проверить</button></div>`:''}`}
// Игры 4 и 5: ввод текста
const input=()=>R.ph==='done'?'':`<div><div class="inp"><textarea id="ans" rows="1" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Твой ответ" aria-label="Твой ответ"></textarea><button class="mic" data-do="mic" aria-label="Сказать голосом">${IC.mic}</button></div><div class="cand" id="cand"></div></div>${hintTag()}<div class="act"><button data-do="hint">Подсказка</button><button class="go" data-do="chk">Проверить</button></div>`;
function pic(k){const q=T.Q[k.q];return `${Art.scene(q.scene,q.ru)}<div class="ln">${snd(q.qh)}<div><div class="zh" style="font-size:27px">${zh([...q.q,'？'])}</div><span class="mut" style="font-size:16px">${esc(q.ru)}</span></div></div>${input()}`}
function write(k){return `<h2>${k.w?'Напиши слово по-китайски':'Переведи на китайский'}</h2><div class="big r" style="text-align:left;margin:4px 0">${esc(k.w?T.W[k.w].ru:T.S[k.s].ru)}</div>${input()}`}
// Игра 6
function sayT(k){const a=target(k),done=R.ph==='done',q=k.k==='pic'?T.Q[k.id]:null;
 const top=k.k==='w'?`<h2 class="ctr">Прочитай вслух</h2><div class="big">${zh([k.id])}</div>`:k.k==='read'?`<h2 class="ctr">Прочитай вслух</h2><div class="big m">${zh([...T.S[k.id].t,T.end(k.id)])}</div>`:k.k==='ru'?`<h2 class="ctr">Скажи по-китайски</h2><div class="big r">${esc(T.S[k.id].ru)}</div>`:`${Art.scene(q.scene,q.ru)}<div class="ln">${snd(q.qh)}<div><div style="font-size:27px">${zh([...q.q,'？'])}</div><span class="mut">${esc(q.ru)} Ответь голосом.</span></div></div>`;
 if(done)return top;
 return `${top}${hintTag()}<div class="live zh" id="live">${R.txt?'':''}</div>${Voice.ok&&!R.manual?`<button class="mic xl" data-do="mic" aria-label="Говорить">${IC.mic}</button><p class="mut ctr">Нажми и говори. Программа проверяет слова и порядок, но не тоны: распознавание само исправляет тон по смыслу. Тон отдельного слова можно проверить в его карточке.</p>`:`<p class="ctr">${Voice.ok?'Скажи ответ вслух, потом сравни.':'Распознавание речи в этом браузере недоступно. Скажи ответ вслух, послушай диктора и честно оцени себя.'}</p>`}
 <div class="act"><button data-do="hint">Подсказка</button><button data-do="self">${Voice.ok&&!R.manual?'Не могу говорить':'Показать ответ'}</button></div>`}
const target=k=>{if(k.g==='say')return k.k==='w'?{h:k.id,t:[k.id],ru:T.W[k.id].ru,acc:[k.id],short:[]}:k.k==='pic'?pt(T.Q[k.id]):{...T.S[k.id],short:[]};if(k.q)return pt(T.Q[k.q]);if(k.w)return{h:k.w,t:[k.w],ru:T.W[k.w].ru,acc:[k.w,...Object.keys(T.W).filter(x=>x!==k.w&&(T.canon(x)===T.canon(k.w)||g1(T.W[x].ru)===g1(T.W[k.w].ru)))],short:[]};return{...T.S[k.s],short:[]}};
const g1=s=>s.split(/[,;(]/)[0].trim(),pt=q=>({h:q.h,t:q.t,ru:q.aru,acc:q.acc,short:q.short});
// ---------- проверка и начисление
function grade(good,{cap=3,res=null,self=false}={}){const k=cur(),h=R.hint,m=(g,id,s,ok,c=cap)=>T.mark(g,id,s,ok,{cap:c,hint:h}),topicW=a=>a.filter(w=>T.TW[w]);
 const s=k.g==='say'?(k.k==='read'||k.k==='ru'?T.S[k.id]:null):k.s?T.S[k.s]:null,q=k.g==='say'&&k.k==='pic'?T.Q[k.id]:k.q?T.Q[k.q]:null;
 if(k.g==='pick'){if(k.v==='sr'){topicW(s.w).forEach(w=>good&&m('w',w,'k',true,2));m('s',k.s,null,good,1)}else m('w',k.w,{zh:'k',au:'k',py:'r',ru:'t'}[k.v],good,k.v==='ru'?2:3)}
 else if(k.g==='write'&&k.w)m('w',k.w,'t',good);
 else if(k.g==='say'&&k.k==='w'){m('w',k.id,'r',good)}
 else if(k.g==='say'&&k.k==='read'){topicW(s.w).forEach(w=>good&&m('w',w,'r',true))}
 else{const it=s||q,c=res?.short?1:cap;if(s){m('s',s.h,null,good,c);m('p',s.p,k.g==='build'?'b':'x',good,k.g==='build'?3:c)}else m('q',q.id,null,good,c);
  const miss=res?.best&&!good?it.w.filter(w=>![...w.replace(/[边面]/g,'')].every(ch=>T.clean(res.ans||'').includes(ch))):[];
  topicW(it.w).forEach(w=>{if(good)m('w',w,'u',true,c);else if(miss.includes(w))m('w',w,'u',false)})}
 good?R.ok++:R.no++;T.P.d[day()]=(T.P.d[day()]||0)+1;R.good=good;R.res=res;R.self=self;R.ph='done';
 if(!good&&!k.again)R.list.splice(Math.min(R.list.length,R.i+4),0,{...k,again:1});save();keep();
 const a=k.g==='pick'&&k.w?k.w:target(k).h;if(a&&k.g!=='card')play(a);upd()}
// Показывает разницу между ответом и образцом
const diff=(s,f,c)=>[...s].map((x,i)=>f[i]?x:`<span class="${c}">${x}</span>`).join('');
function fb(k){if(k.g==='card')return'';const a=target(k.g==='pick'&&k.w?{w:k.w}:k),r=R.res,g=R.good,word=k.w||(k.g==='say'&&k.k==='w');
 let h=`<h3>${g?(r?.short?'Верно, но коротко':R.hint?'Верно, с подсказкой':R.self?'Записал':'Верно!'):'Пока не так'}</h3>`;
 if(!g&&r&&r.ans){const x=T.clean(r.ans),y=T.clean(r.best||a.h),d=T.lcs(x,y);h+=`<div class="ln"><span class="mut">Твой ответ</span><span class="zh" style="font-size:24px" lang="zh-CN">${x?diff(x,d.A,'dn'):esc(r.ans)}</span></div>`;
  if(r.best&&k.g!=='pick')h+=`<div class="x3"><span class="${r.hz?'yes':'no'}">${r.hz?'✓':'✗'} иероглифы</span>${r.ord===null?'':`<span class="${r.ord?'yes':'no'}">${r.ord?'✓':'✗'} порядок слов</span>`}<span class="${r.gr?'yes':'no'}">${r.gr?'✓':'✗'} грамматика</span></div>`;
  if(r.notes?.length)h+=`<ul>${r.notes.map(n=>`<li>${rich(n)}</li>`).join('')}</ul>`}
 if(r?.short)h+=`<p>Полным предложением лучше так:</p>`;
 const best=!g&&r?.best&&r.best!==a.h?r.best:null;
 h+=word?`<div class="ln">${snd(a.h)}<div>${zh([a.h])} <span class="py">${T.W[a.h].py}</span><span class="mut">${esc(a.ru)}</span></div></div>`:line(a.h,a.t,a.ru);
 if(best)h+=`<p class="mut">Ближе к твоему ответу: ${zh(best)}</p>`;
 if(!g&&sample&&r?.ans&&/^(write|pic|say)$/.test(k.g)&&!word)h+=`<div><button data-do="ask" id="ask">Мой вариант тоже верный? Спросить Claude</button><p id="said"></p></div>`;
 return `<div class="fb ${g?'ok':'er'}">${h}<button class="go" data-do="next">Дальше</button></div>`}
function next(){R.i++;R.re=false;show()}
function doCheck(){const k=cur();if(R.ph!=='ask')return;if(k.g==='build'){const s=R.ans.map(i=>k.o[i]).join(''),a=target(k),r=T.check(s,a.acc);r.ans=s;return grade(r.ok,{cap:2,res:r})}
 const x=$('#ans');if(x&&/[a-zü]{2,}\s*$/i.test(x.value)&&!/T$/.test(x.value)){const c=$('#cand button');if(c)return c.click()}const v=(x?.value||'').trim();if(!v)return toast('Сначала напиши ответ. Можно набрать пиньинь и выбрать иероглифы.');judge(v)}
function judge(v,alts=[v]){const a=target(cur());let r;for(const x of alts){r=T.check(x,a.acc,a.short);r.ans=x;if(r.ok)break}if(!r.ok){r=T.check(v,a.acc,a.short);r.ans=v}if(r.empty)return toast('Нужны китайские иероглифы. Набери пиньинь и выбери слово под строкой.');grade(r.ok,{res:r})}
// Подсказка: следующее слово ответа
function hint(){const k=cur(),a=target(k);R.hint=true;if(k.g==='build'){let n=0;while(n<R.ans.length&&k.o[R.ans[n]]===a.t[n])n++;R.ans=R.ans.slice(0,n);const i=k.o.findIndex((o,i)=>o===a.t[n]&&!R.ans.includes(i));if(i>=0)R.ans.push(i);return upd()}
 if(k.g==='say'){R.tries=Math.min(a.t.length,(R.tries||0)+1);const e=$('#live');if(e)e.innerHTML=zh(a.t.slice(0,R.tries))+(R.tries<a.t.length?'…':'');const h=$('#hint');if(h)h.hidden=false;return}
 const v=T.clean($('#ans').value);let n=0,p='';while(n<a.t.length&&v.startsWith(p+a.t[n])){p+=a.t[n++]}R.txt=p+(a.t[n]||'');upd()}
// ---------- набор пиньинем: zhuozi -> 桌子
const flat=s=>s.normalize('NFD').replace(/[\u0300-\u0304\u030c\s']/g,'').replace(/u\u0308/g,'v').normalize('NFC').toLowerCase();
const DICT=(()=>{const o=[];for(const h in T.W)o.push([h,flat(T.W[h].py)]);for(const h in T.Z)if(!T.W[h]&&T.Z[h].w.length)o.push([h,flat(T.Z[h].py)]);return o})();
function find(t){const a=DICT.map(([h,k])=>[h,k,k===t?0:k.startsWith(t)?1:t.startsWith(k)?2:9]).filter(x=>x[2]<9);a.sort((p,q)=>p[2]-q[2]||(p[2]===2?q[1].length-p[1].length:p[1].length-q[1].length));return a.slice(0,14)}
function tail(){const x=$('#ans');if(!x)return null;const m=x.value.match(/([a-zü']+)\s*$/i);if(!m)return null;return{x,m,t:flat(m[1].replace(/ü/gi,'v'))}}
function cands(){const c=$('#cand');if(!c)return;const p=tail();c.innerHTML=p?find(p.t).map(([h,k])=>`<button class="zh" data-cand="${h}" data-k="${k}">${h}</button>`).join('')||'<span class="mut">Такого слова в тренажёре нет</span>':'<span class="mut">Нет китайской клавиатуры? Пиши пиньинь без тонов: zhuozi, lvse</span>'}
function choose(b){const p=tail();if(!p)return;const k=b.dataset.k,rest=p.t.startsWith(k)?p.t.slice(k.length):'';p.x.value=p.x.value.slice(0,p.m.index)+b.dataset.cand+rest;R.txt=p.x.value;p.x.focus();cands()}
// ---------- голос
async function same(alts,acc){const pp=await Promise.race([Voice.py(),new Promise(r=>setTimeout(r,4000,null))]);if(!pp?.pinyin)return null;const f=s=>pp.pinyin(T.canon(s),{toneType:'none',type:'array'}).join('');const A=acc.map(f);const i=alts.findIndex(x=>A.includes(f(x)));return i<0?null:acc[A.indexOf(f(alts[i]))]}
const MERR={none:'Распознавание речи здесь недоступно. Попробуй Chrome или Edge.',empty:'Ничего не услышал. Нажми микрофон и скажи чуть громче.',mic:'Микрофон не найден.','not-allowed':'Нет доступа к микрофону. Разреши его в настройках браузера. Из Telegram открой страницу в обычном браузере.',network:'Служба распознавания не отвечает. В Китае Chrome её часто не достаёт, попробуй Edge или Safari.'};
async function mic(b){if(Voice.on)return Voice.stop();Sound.stop();const k=cur(),i=R.i;b.classList.add('on');const x=$('#ans'),base=x?.value||'';const r=await Voice.listen(t=>{const e=$('#live');if(e)e.textContent=t;if(x)x.value=t});b.classList.remove('on');if(!R||R.i!==i||R.ph!=='ask'||cur()!==k)return;
 if(r.err){if(x)x.value=base;toast(MERR[r.err]||'Не получилось записать. Попробуй ещё раз.');if(!Voice.ok)upd();return}
 const a=target(k),all=[...a.acc,...a.short];let hit=r.alts.find(t=>T.check(t,a.acc,a.short).ok)||await same(r.alts,all);if(!R||cur()!==k||R.ph!=='ask')return;
 if(x){x.value=R.txt=hit||r.alts[0];cands();return toast('Записал. Проверь текст и нажми «Проверить».')}judge(hit||r.alts[0])}
async function repeat(b){if(!Voice.ok)return selfRec(b);if(Voice.on)return Voice.stop();Sound.stop();b.textContent='Слушаю…';const k=cur(),r=await Voice.listen(t=>{const e=$('#live');if(e)e.textContent=t});if(!b.isConnected)return;b.textContent='Повторить вслух';const e=$('#live');if(r.err){toast(MERR[r.err]||'Не получилось записать.');if(!Voice.ok)selfRec(b);return}
 const ok=r.alts.some(t=>T.clean(t).includes(T.clean(k.w)))||await same(r.alts,[k.w]);if(e)e.innerHTML=ok?'<b class="yes">Слово узнано</b>':`<span class="no">Услышал: ${esc(r.alts[0])}. Послушай и повтори ещё раз.</span>`}
async function selfRec(b){if(!Voice.canRec())return toast('Микрофон здесь недоступен. Повтори вслух за диктором.');if(Voice.rec)return Voice.record();try{b.textContent='Говори… нажми, когда закончишь';const o=await Voice.record();if(o&&b.isConnected){b.textContent='Повторить вслух';new Audio(URL.createObjectURL(o)).play().catch(()=>{})}}catch{b.textContent='Повторить вслух';toast(MERR['not-allowed'])}}
// ---------- итог
function finish(){R.end=true;keep();const n=R.ok+R.no,p=n?Math.round(100*R.ok/n):0,ts=T.topics.filter(t=>T.tpc(t)!==before[t.id]);const t=R.t||T.topics[0],hd=[...new Set(R.list.filter(x=>x.again).flatMap(x=>x.w?[x.w]:x.g==='say'&&x.k==='w'?[x.id]:[]))],hs=[...new Set(R.list.filter(x=>x.again).map(x=>x.s||(x.g==='say'&&T.S[x.id]?x.id:'')).filter(Boolean))];
 app.innerHTML=`<div class="play" style="${col(t)}"><section class="task"><div class="end"><div class="pc">${p}%</div><h1>${p>=90?'Отлично!':p>=60?'Хорошая работа':'Главное, что начал'}</h1><p>Верных ответов: ${R.ok} из ${n}. ${R.no?'Ошибки скоро вернутся на повторение.':'Без ошибок.'}</p>${ts.map(t=>`<p><b>${esc(t.ru)}</b>: было ${before[t.id]}%, стало ${T.tpc(t)}%</p>`).join('')}</div>
 ${hd.length||hs.length?`<h3>Повтори ещё раз</h3>${hd.length?`<div class="words">${hd.map(wd).join('')}</div>`:''}${hs.map(h=>line(h,T.S[h].t,T.S[h].ru)).join('')}`:''}
 <div class="act">${R.t?`<button data-topic="${t.id}">К теме</button>`:'<button data-do="home">На главную</button>'}<button class="go" data-do="more">Ещё занятие</button></div></section>${p>=80?`<div class="fly" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i class="zh" style="left:${(i*37+9)%96}%;animation-delay:${i*.07}s;color:${T.topics[i%T.topics.length].color}">${'好棒对学好高'[i%6]}</i>`).join('')}</div>`:''}</div>`;scrollTo(0,0)}
// ---------- карточка слова
let hist=[];
function openW(w,ctx){const inTask=R&&!R.end&&R.ph==='ask'&&ctx?.closest('.task');if(inTask&&cur().g!=='card'){R.hint=true;const h=$('#hint');if(h)h.hidden=false}
 hist=ctx?.closest('#sheet')?[...hist,w]:[w];drawW()}
function drawW(){const w=hist.at(-1),x=T.W[w]||null,z=T.Z[w],c=T.COMBO[w],i=x||z||c;if(!i)return;const chars=[...w].filter(h=>T.Z[h]),single=w.length===1;
 const hide=R&&!R.end&&R.ph==='ask'?target(cur()).h:'';const seen=new Set;const ex=[...Object.values(T.S),...Object.values(T.Q).map(q=>({h:q.h,t:q.t,ru:q.aru}))].filter(s=>s.h!==hide&&(s.t.includes(w)||(single||!s.t.some(y=>y===w))&&s.h.includes(w))&&!seen.has(s.h)&&seen.add(s.h)).sort((a,b)=>(b.t.includes(w)-a.t.includes(w))||a.h.length-b.h.length).slice(0,3);
 const comb=(h,skip)=>T.Z[h].w.filter(y=>y[0]!==skip&&y[1]).map(([a,p,r])=>`<div class="ln">${Sound.has(a)?snd(a,'s'):'<span></span>'}<div>${zh([a])} <span class="py" style="display:inline">${p}</span><span class="mut">${esc(r)}</span></div></div>`).join('');
 const key=Sound.has(w)?w:single?'s:'+flat(i.py)+num(i.py):w,tn=(x?.py||i.py).split(/\s+/).length&&tonesOf(w);
 sheet.innerHTML=`<div class="sh" role="dialog" aria-modal="true" aria-label="${w}"><div class="hd"><button class="flat" data-do="back" ${hist.length>1?'':'style="visibility:hidden"'} aria-label="Назад">‹</button><button class="flat" data-do="shut" aria-label="Закрыть">×</button></div>
 <div class="bz zh" lang="zh-CN">${w}</div><div class="bp py">${i.py}</div><div class="bt">${esc(i.ru)}</div><div class="row ctr">${snd(key)}<button data-slow="${esc(key)}">Медленно</button>${tn&&Voice.canRec()?`<button data-do="tone" data-w0="${w}">Проверить тон</button>`:''}</div><div id="tn"></div>
 ${x?.ex?`<section><h3>Объяснение</h3><p>${rich(x.ex)}</p></section>`:''}
 ${ex.length?`<section><h3>Примеры</h3>${ex.map(s=>line(s.h,s.t,s.ru)).join('')}</section>`:''}
 ${!single&&chars.length?`<section><h3>По иероглифам</h3><div class="chs">${chars.map(h=>`<button data-w="${h}"><span class="zh" lang="zh-CN">${h}</span><span class="py">${T.Z[h].py}</span><span class="mut">${esc(T.Z[h].ru)}</span></button>`).join('')}</div></section>${chars.filter(h=>T.Z[h].w.some(y=>y[0]!==w)&&!'子的个一'.includes(h)).map(h=>`<section><h3>Другие слова с ${h}</h3>${comb(h,w)}</section>`).join('')}`:z&&z.w.length?`<section><h3>Сочетания</h3>${comb(w)}</section>`:''}
 ${T.TW[w]?`<section><h3>Твой прогресс: ${Math.round(T.wpc(w))}%</h3>${T.SK.map(k=>`<div class="ln" style="grid-template-columns:7em minmax(0,1fr)"><span>${T.SKN[k]}</span>${bar(T.PC[T.peek('w',w,k)[0]])}</div>`).join('')}</section>`:''}</div>`;
 sheet.hidden=false;$('.sh').scrollTop=0;Sound.warm(key)}
const shut=()=>{sheet.hidden=true;hist=[];Sound.stop()};
const TM={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4},num=p=>{for(const c of p.normalize('NFD'))if(TM[c])return TM[c];return 5};
// Тоны по слогам, 3+3 звучит как 2+3
function tonesOf(w){const h=[...w].filter(c=>c!=='儿'||w.length<2);if(h.length>3||/T/.test(w))return null;const py=(T.W[w]||T.Z[w]||T.COMBO[w]).py,m=[...py.normalize('NFD').matchAll(/[aeiouü\u0308]+[\u0300\u0301\u0304\u030c]?[aeiou]*/gi)].map(x=>TM[(x[0].match(/[\u0300\u0301\u0304\u030c]/)||[])[0]]||0);if(m.length!==h.length)return null;return m.map((t,i)=>t===3&&m[i+1]===3?2:t)}
const TN=['лёгкий','ровно и высоко','вверх','низко, вниз и чуть вверх','резко вниз'],TG={1:'M8 16H92',2:'M8 52L92 12',3:'M8 34Q38 76 52 56L92 24',4:'M8 10L92 60'};
async function tone(b){if(Voice.rec)return Voice.record();const w=b.dataset.w0,want=tonesOf(w),box=$('#tn');Sound.stop();let o;try{b.textContent='Говори… нажми, когда закончишь';o=await Voice.record(4000)}catch{b.textContent='Проверить тон';return box.innerHTML=`<p class="mut">${MERR['not-allowed']}</p>`}
 if(!o||!b.isConnected)return;b.textContent='Проверить тон ещё раз';let r;try{r=await Voice.tone(o,want)}catch{r={ok:false,why:'Запись не прочиталась. Попробуй ещё раз.'}}if(!box.isConnected)return;const u=URL.createObjectURL(o);
 box.innerHTML=(r.ok?`<div class="tn">${r.syl.map(s=>`<div><svg viewBox="0 0 100 72" aria-hidden="true">${TG[s.want]?`<path d="${TG[s.want]}" fill="none" stroke="var(--soft)" stroke-width="3" stroke-dasharray="4 5"/>`:''}<polyline points="${s.curve.map((c,i)=>(6+i*5.9).toFixed(1)+','+Math.max(5,Math.min(67,36-c*4)).toFixed(1)).join(' ')}" fill="none" stroke="var(--c)" stroke-width="4" stroke-linecap="round"/></svg>${{ok:`<b class="yes">Похоже на ${s.want}-й тон</b>`,bad:`<b class="no">Не похоже</b><br>Нужен ${s.want}-й: ${TN[s.want]}`,unsure:'<b>Не могу оценить надёжно</b>',skip:'Лёгкий слог, не оценивается'}[s.state]}</div>`).join('')}</div>`:`<p>${esc(r.why)}</p>`)+`<div class="row" style="margin-top:10px"><button data-do="mine">Послушать себя</button></div><p class="mut" style="margin-top:8px">Сплошная линия: твой голос, пунктир: нужный тон. Оценка примерная, надёжна только для отдельных слов и на процент не влияет.</p>`;$('[data-do=mine]',box).onclick=()=>new Audio(u).play().catch(()=>toast('Не удалось воспроизвести запись.'))}
// ---------- Claude проверяет другой вариант
async function askClaude(b){const k=cur(),a=target(k),r=R.res;b.disabled=true;b.textContent='Спрашиваю…';const out=$('#said');try{const j=await sample.json(`Ты проверяешь ответ ученика начального уровня китайского. ${k.q||k.k==='pic'?`Вопрос по картинке: ${T.Q[k.q||k.id].qh}. Верные ответы: ${a.acc.join(' / ')}.`:`Нужно перевести на китайский: «${a.ru}». Образец: ${a.acc.join(' / ')}.`} Ответ ученика: «${r.ans.slice(0,80)}». Верен ли он грамматически и по смыслу? Верни только JSON {"ok":true или false,"why":"одно короткое предложение по-русски, китайские слова с пиньинем и переводом"}`,{modelTier:'default'});if(!b.isConnected)return;out.textContent=String(j.why||'');b.textContent=j.ok?'Да, так тоже можно':'Нет, здесь ошибка';if(j.ok===true)R.list=R.list.filter((x,i)=>i<=R.i||!(x.again&&x.s===k.s&&x.q===k.q&&x.id===k.id))}catch{if(b.isConnected){b.textContent='Claude сейчас не ответил';}}}
// ---------- события
const byId=id=>T.topics.find(t=>t.id===id);
const ACT={home:()=>nav(''),quit(){Voice.stop();R.t?nav(R.t.id,1):nav('',1)},resume(){const o=saved();if(!o)return home();R={t:byId(o.t)||null,title:o.title,list:o.list,i:o.i,ok:o.ok,no:o.no};before=snapshot();show()},review:()=>start(null,'повторение',T.review()),
 flip(){R.ph='done';play(cur().w);upd()},rep:b=>repeat(b),chk:doCheck,hint,next,mic,more(){const t=R.t;t?(R.gm?game(t,R.gm):smart(t)):start(null,'повторение',T.review())},
 self(b){if(!R.manual&&Voice.ok){R.manual=true;return upd()}const a=target(cur());play(a.h);$('.act').innerHTML='<button data-said="0">Сказал неверно</button><button class="go" data-said="1">Сказал верно</button>';$('#live').innerHTML=zh(a.t)+`<br><span class="py" style="font-size:19px">${T.pyOf(a.t)}</span>`},
 back(){hist.pop();drawW()},shut,tone,ask:askClaude,
 async copy(){const c=btoa(unescape(encodeURIComponent(JSON.stringify(T.P))));$('#code').value=c;try{await navigator.clipboard.writeText(c);toast('Код скопирован.')}catch{$('#code').select();toast('Код в поле ниже, скопируй его вручную.')}},
 paste(){try{const o=JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim()))));if(o.v!==1)throw 0;T.merge(o);save();home();toast('Прогресс загружен.')}catch{toast('Код не подошёл. Скопируй его целиком.')}}};
const smart=t=>{start(t,t.ru.toLowerCase(),T.smart(t));if(R)R.gm=''},game=(t,g)=>{start(t,GM.find(x=>x[0]===g)[1].toLowerCase()+', '+t.ru.toLowerCase(),T.GAMES[g](t));if(R)R.gm=g};
const ruleGo=(t,p)=>{const s=t.sent.filter(s=>s.p===p),a=s.slice().sort((x,y)=>T.peek('s',x.h)[3]-T.peek('s',y.h)[3]);start(t,'правило',[...a.slice(0,4).map(T.mk.build),...[...a.slice(4,7),...a.slice(0,3)].slice(0,3).map(T.mk.write)]);R.gm=''};
let held=null,ht,sup=false;
document.addEventListener('pointerdown',e=>{const w=e.target.closest('button .w');sup=false;if(!w)return;const x=e.clientX,y=e.clientY;held=[x,y];clearTimeout(ht);ht=setTimeout(()=>{if(held){sup=true;openW(w.dataset.w,w)}},480)});
for(const n of['pointerup','pointercancel'])document.addEventListener(n,()=>{held=null;clearTimeout(ht)});
document.addEventListener('pointermove',e=>{if(held&&Math.hypot(e.clientX-held[0],e.clientY-held[1])>10){held=null;clearTimeout(ht)}});
document.addEventListener('contextmenu',e=>{if(e.target.closest('.w'))e.preventDefault()});
document.addEventListener('click',e=>{if(sup){sup=false;e.preventDefault();return}const el=e.target;if(el===sheet)return shut();
 const s=el.closest('span.w[role]');if(s)return openW(s.dataset.w,s);const hs=el.closest('[data-say]');if(hs){$('#say').innerHTML=heroLine(hs.dataset.say);return play(hs.dataset.say)}
 const b=el.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.w)return openW(d.w,b);if(d.snd)return play(d.snd,b);if(d.slow)return play(d.slow,b.parentNode.querySelector('.snd'),.7);
 if(d.topic)return nav(d.topic);if(d.smart)return smart(byId(d.smart));if(d.game)return game(byId(d.t),d.game);if(d.rule)return ruleGo(byId(d.t),d.rule);
 if(d.opt!==undefined&&R.ph==='ask'){const k=cur(),o=k.o[+d.opt],v=k.v,right=v==='py'?T.W[k.w].py:v==='sr'?T.S[k.s].ru:k.w;R.ans=[+d.opt];return grade(o===right,{res:o===right?null:{notes:[]}})}
 if(d.tile!==undefined&&R.ph==='ask'){R.ans.push(+d.tile);return upd()}if(d.back!==undefined&&R.ph==='ask'){R.ans.splice(+d.back,1);return upd()}
 if(d.cand)return choose(b);
 if(d.self!==undefined){const k=cur(),n=+d.self;if(n===2){T.mark('w',k.w,'r',true,{cap:1});T.mark('w',k.w,'t',true,{cap:1})}else if(n===0&&T.P.w[k.w])T.mark('w',k.w,'t',false);else T.mark('w',k.w,'r',true,{hint:true});n?R.ok++:R.no++;T.P.d[day()]=(T.P.d[day()]||0)+1;if(n<2&&!k.again)R.list.splice(Math.min(R.list.length,R.i+4),0,{...k,again:1});save();return next()}
 if(d.said!==undefined){return grade(d.said==='1',{cap:1,self:true})}
 if(d.do&&ACT[d.do])ACT[d.do](b)});
document.addEventListener('input',e=>{if(e.target.id==='ans'){R.txt=e.target.value;if(!e.isComposing)cands();else $('#cand').innerHTML=''}});
document.addEventListener('compositionend',()=>setTimeout(cands,0));
document.addEventListener('keydown',e=>{if(!sheet.hidden){if(e.key==='Escape')shut();else if((e.key==='Enter'||e.key===' ')&&e.target.matches('span.w')){e.preventDefault();openW(e.target.dataset.w,e.target)}return}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('span.w,[data-say]')){e.preventDefault();return e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
 if(e.isComposing||e.keyCode===229||!R||R.end)return;if(e.target.id==='ans'){const c=tail()&&$('#cand button');if(c&&(e.key===' '||e.key==='Enter')){e.preventDefault();return choose(c)}if(e.key==='Enter'){e.preventDefault();doCheck()}return}
 if(R.ph==='ask'&&/^[1-4]$/.test(e.key))$(`[data-opt="${e.key-1}"]`)?.click();else if(e.key==='Enter'&&!e.target.closest('button')){if(R.ph==='done'&&Date.now()-R.at>250)$('.fb .go')?.click();else if(cur()?.g==='card'&&R.ph==='ask')ACT.flip()}});
// ---------- переходы и запуск
function nav(id,force){if((location.hash.slice(1)||'')===id||force&&!id&&!location.hash)return route();location.hash=id}
function route(){if(!sheet.hidden)shut();Voice.stop();const t=byId(location.hash.slice(1));t?topic(t):home()}
addEventListener('hashchange',route);
try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o)T.merge(o)}catch{}
const boot=d=>{if(d?.run){R=d.run;R.t=byId(R.t)||null;R.re=true;before=snapshot();paint()}else route()};
window.claude?.hot?.snapshot?.(()=>R&&!R.end?{run:{...R,t:R.t?.id}}:{});window.claude?.hot?.ready?window.claude.hot.ready(boot):boot({});
(async()=>{if(!window.claude?.use)return;const use=n=>window.claude.use(n).catch(()=>null);use('sample').then(s=>sample=s);use('dictation').then(d=>d&&Voice.useDict(d));
 const[db,user]=await Promise.all([use('db'),use('user')]);if(!db||!user)return;try{ME=await user.id();if(!ME)return;const r=db.doc(`data/users/${ME}/trainer`),s=await r.get();if(s.exists)T.merge(s.data());if(s.metadata?.fromCache&&!s.exists)return;ref=r;save();where='Прогресс сохраняется в твоём аккаунте Claude и виден на всех устройствах.';if(!R)route()}catch{}})();
window.__t={get R(){return R},cur,target,judge,openW};
}
