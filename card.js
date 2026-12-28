// Карточки иероглифов: каждый иероглиф на странице можно нажать.
// ZI: чтения, значение, объяснение, сочетания, свой пример. ZIX: предложения из записей. ZIA/ZIS: где лежит звук слога.
const Card=(()=>{
const A=window.__L,{GL,PY,C,esc}=A,$=(s,e=document)=>e.querySelector(s),app=$('#app'),box=$('#card');
const HAN=/\p{Script=Han}/u,ZW={};for(const h in ZI)for(const w of ZI[h].w)ZW[w[0]]??=w;
const isW=w=>GL[w]||ZW[w];
const split=s=>{const c=[...s],o=[];for(let i=0;i<c.length;){let n=1;if(HAN.test(c[i]))for(n=Math.min(6,c.length-i);n>1;n--){const w=c.slice(i,i+n).join('');if(isW(w)&&[...w].every(x=>HAN.test(x)))break}o.push(c.slice(i,i+n).join(''));i+=n}return o};
// ---------- разметка: оборачиваем каждый иероглиф, вид и текст страницы не меняются
const SKIP='z-w,script,style,textarea,svg';
function wrap(root){const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),a=[];while(tw.nextNode()){const n=tw.currentNode;if(HAN.test(n.data)&&!n.parentElement?.closest(SKIP))a.push(n)}
 for(const n of a){const f=document.createDocumentFragment(),btn=n.parentElement.closest('button,summary,a');for(const w of split(n.data)){if(!HAN.test(w)){f.append(w);continue}const e=document.createElement('z-w');if(!btn)e.tabIndex=0;for(const h of w){const i=document.createElement('z-i');i.textContent=h;e.append(i)}f.append(e)}n.replaceWith(f)}}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.isConnected){if(n.nodeType===1)wrap(n);else if(n.nodeType===3&&n.parentElement&&HAN.test(n.data)&&!n.parentElement.closest(SKIP))wrap(n.parentElement)}}).observe(app,{childList:true,subtree:true});
wrap(app);
// ---------- звук слога: отдельный плеер, запись задания не прерывается
const au=new Audio(),packs={},urls={};
async function blob(k){if(urls[k])return urls[k];const[o,n,p]=ZIS[k];const get=async r=>{const x=await fetch(`a/z${p}.mp3`,r?{headers:{Range:`bytes=${o}-${o+n-1}`}}:{});if(!x.ok)throw Error('HTTP '+x.status);return[x.status,await x.arrayBuffer()]};
 let b=packs[p]?.slice(o,o+n);if(!b){const[s,x]=await get(true);if(s===206&&x.byteLength===n)b=x;else{packs[p]=x.byteLength>=o+n?x:(await get(false))[1];b=packs[p].slice(o,o+n)}}
 if(b.byteLength!==n)throw Error('файл неполный');return urls[k]=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))}
async function say(k,b){if(Sound.state==='playing'){if(exam())return A.toast('Сейчас звучит запись задания. Произношение можно включить, когда она закончится.');Sound.pause()}
 b?.classList.add('on');try{au.src=await blob(k);await au.play();await new Promise(r=>{au.onended=au.onpause=au.onerror=r})}catch(e){if(e.name!=='AbortError')A.toast('Произношение не загрузилось. Проверь интернет и нажми ещё раз.')}finally{b?.classList.remove('on')}}
// ---------- какое задание открыто
const exam=()=>A.R?.mode==='exam'&&!A.R.done;
const itemOf=el=>{if(!exam())return null;const it=el.closest('[data-it]');if(it)return it.dataset.it;const g=el.closest('.gap');if(!g)return null;const a=[...g.querySelectorAll('input[data-id]')];return(a.find(i=>el.compareDocumentPosition(i)&Node.DOCUMENT_POSITION_FOLLOWING)||a.at(-1))?.dataset.id};
// Записи, на которые ещё нет ответа: их текст в примерах не показываем
const hidden=()=>{const R=A.R;if(!R||R.done)return new Set;const ts=R.mode==='exam'?R.parts.flatMap(p=>p.t):R.t.filter(t=>!t.fix);return new Set(ts.map(t=>t.c))};
// ---------- содержимое
const read=(h,w,text,at)=>{const r=ZI[h].r;if(r.length<2)return r[0];const y=(PY[w]||ZW[w]?.[1]||'').toLowerCase();if(w.length>1&&y){const f=r.filter(x=>y.includes(x)).sort((a,b)=>b.length-a.length);const g=f.filter(x=>!f.some(z=>z!==x&&z.includes(x)));if(g.length===1)return g[0]}const c=[...text];if(h==='只')return/[一二两三四五六七八九十这那几每]/.test(c[at-1]||'')?'zhī':'zhǐ';return{地:'de',数:'shǔ'}[h]||r[0]};
const mark=(z,h)=>[...z].map(c=>c===h?`<mark>${c}</mark>`:esc(c)).join('');
const les=id=>id.split('-')[0];
const ICO='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5v5h3.2L11 16.5v-13L6.2 7.5zM13.2 6.6a4.4 4.4 0 0 1 0 6.8M15 4.2a7.6 7.6 0 0 1 0 11.6" fill="currentColor" stroke="none"/><path d="M13.2 6.6a4.4 4.4 0 0 1 0 6.8M15 4.2a7.6 7.6 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
function examples(h,w,own){const hid=hidden(),sc=x=>(x[0]===own?-1e3:0)+(w.length>1&&x[1].includes(w)?-100:0)+Math.abs(x[1].length-12);
 const a=ZIX.filter(x=>x[1].includes(h)&&(x[0]===own||!hid.has(x[0]))).sort((a,b)=>sc(a)-sc(b)),o=[],s=new Set;for(const x of a){if(s.has(x[1]))continue;s.add(x[1]);o.push(x);if(o.length===3)break}return o}
let cur=null,back=null;
function html(h,w,rd){const z=ZI[h],own=cur.clip,ex=examples(h,w,own),A1=ZIA[h]||{},rs=[rd,...z.r.filter(x=>x!==rd)];
 const wy=PY[w]||ZW[w]?.[1]||'',wg=GL[w]||ZW[w]?.[2]||'',cs=[...new Set(w)].filter(x=>ZI[x]),late=!ex.length&&ZIX.some(x=>x[1].includes(h)&&hidden().has(x[0]));
 return`<div class="ch"><span class="cz" lang="zh">${h}</span><div class="cr"><div class="ys">${rs.map((r,i)=>{const k=A1[r],s=Array.isArray(k);return k?`<button class="say${i?' alt':''}" data-say="${s?k[0]:k}" aria-label="Слушать ${r}">${ICO}<b>${r}</b>${s?`<small>в слове ${k[1]}</small>`:''}</button>`:`<span class="say${i?' alt':''}"><b>${r}</b></span>`}).join('')}</div><p class="cg">${esc(z.g)}</p></div><button class="cx" data-close aria-label="Закрыть">×</button></div>
${w.length>1&&wg?`<div class="cw"><p><span lang="zh" class="zh">${w}</span> <span class="y">${esc(wy)}</span> ${esc(wg)}</p><div class="cs">${cs.map(x=>`<button data-h="${x}" lang="zh" aria-pressed="${x===h}">${x}</button>`).join('')}</div></div>`:''}
<h4>Как употребляется</h4><p>${esc(z.n)}</p>
${z.w.length?`<h4>Сочетания</h4><ul class="cl">${z.w.map(([a,y,g])=>`<li><span lang="zh" class="zh">${mark(a,h)}</span> <span class="y">${esc(PY[a]||y)}</span> ${esc(GL[a]||g)}</li>`).join('')}</ul>`:''}
<h4>Примеры</h4>${ex.map(([id,s,y,r])=>`<div class="ce"><p lang="zh" class="zh">${mark(s,h)}</p><p class="y">${esc(y)}</p><p>${esc(r)}</p><p class="mut">${id===own?'Из этого задания':'Из записи учебника'}, урок ${les(id)}</p></div>`).join('')}
${late?'<p class="mut">Этот иероглиф звучит в записи текущего варианта. Предложение появится здесь после ответа.</p>':''}
${!ex.length&&z.o?`<div class="ce"><p lang="zh" class="zh">${mark(z.o[0],h)}</p><p class="y">${esc(z.o[1])}</p><p>${esc(z.o[2])}</p><p class="mut">Дополнительный пример, не из учебника</p></div>`:''}
${(()=>{const x=w.length>1&&wg?w:h,on=!!A.WD[x];return`<button class="cadd" data-w="${x}" aria-pressed="${on}">${on?'✓ В словаре: ':'+ В словарь: '}<span lang="zh" class="zh">${x}</span></button>`})()}
${cur.btn?`<button class="go pick" data-pick>Выбрать ответ ${cur.letter}</button>`:''}`}
function place(){box.style.cssText='';if(innerWidth<700)return;const r=cur.rect,W=box.offsetWidth,H=box.offsetHeight,g=10;let x=Math.max(12,Math.min(r.left-20,innerWidth-W-12)),y=r.bottom+g;if(y+H>innerHeight-12)y=r.top-H-g;if(y<12){y=Math.max(12,Math.min(r.top-40,innerHeight-H-12));x=r.right+g+W<innerWidth-12?r.right+g:Math.max(12,r.left-W-g)}box.style.left=x+'px';box.style.top=y+'px'}
const paint=x=>{box.innerHTML=x;box.hidden=false;box.scrollTop=0;place()};
function show(h){cur.h=h;const i=[...cur.w].indexOf(h);paint(html(h,cur.w,read(h,cur.w,cur.text,cur.at+i)))}
function open(el){const wd=el.parentElement,h=el.textContent,w=wd.textContent,host=wd.parentElement;let at=0;const tw=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);while(tw.nextNode()&&!wd.contains(tw.currentNode))at+=[...tw.currentNode.data].length;
 const btn=el.closest('button[data-id]'),pl=el.closest('.tk')?.querySelector('.pl'),R=A.R,shown=el.closest('.txt,.rv');
 close(true);back=wd;cur={w,at,text:host.textContent,rect:el.getBoundingClientRect(),btn:btn&&!btn.disabled?btn:null,letter:btn?.querySelector('i')?.textContent||'',clip:shown?pl?.dataset.c:'',own:exam()?'':pl?.dataset.c||'',item:itemOf(el)};
 document.querySelectorAll('.zon').forEach(x=>x.classList.remove('zon'));el.classList.add('zon');
 if(cur.item&&!R.hint?.[cur.item])return ask(h);show(h);$('.cx',box)?.focus({preventScroll:true})}
// Экзамен: сначала предупреждение, чтобы случайное нажатие не испортило результат
function ask(h){cur.h=h;paint(`<div class="ca"><p><b>Открыть карточку <span lang="zh" class="zh">${h}</span>?</b></p><p>Это подсказка: задание не будет засчитано как решённое самостоятельно.</p><div class="tools">${cur.btn?`<button class="go" data-pick>Выбрать ответ ${cur.letter}</button>`:''}<button data-yes class="${cur.btn?'':'go'}">Открыть карточку</button><button data-close>Отмена</button></div></div>`);$('button',box).focus({preventScroll:true})}
function close(keep){if(box.hidden)return;box.hidden=true;box.innerHTML='';au.pause();document.querySelectorAll('.zon').forEach(x=>x.classList.remove('zon'));if(!keep&&back?.isConnected&&back.tabIndex===0)back.focus({preventScroll:true})}
const on=z=>{const b=z.closest('button');return!b||!!A.CFG.zo&&b.matches('[data-id]')};
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('close'in d)close();else if(d.say)say(d.say,b);else if(d.h)show(d.h);else if(d.w){const t=box.scrollTop;A.word(d.w,cur.clip||cur.own||'',b);show(cur.h);box.scrollTop=t}else if('pick'in d){const t=cur.btn;close(true);t.click()}
 else if('yes'in d){A.useHint(cur.item);show(cur.h);$('.cx',box)?.focus({preventScroll:true})}});
// Перехват до обработчиков страницы: нажатие на иероглиф внутри варианта ответа не выбирает ответ
document.addEventListener('click',e=>{if(box.contains(e.target)||!e.target.closest)return;const z=e.target.closest('z-i');
 if(z&&on(z)&&!z.closest('summary,.tl button,nav,.ty button')){e.preventDefault();e.stopPropagation();return open(z)}
 if(!box.hidden){close();e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden){e.stopPropagation();close()}else if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('z-w')){e.preventDefault();open(e.target.firstElementChild)}},true);
addEventListener('resize',()=>{if(!box.hidden)place()});
return{close,open,split,read,itemOf,blob,on,hidden}})();
window.closeCard=()=>Card.close(true);
window.__start();
