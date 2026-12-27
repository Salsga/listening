// Картинки к словам: значки Fluent Emoji 3D, фотографии блюд и рисунки из art.js. Собирает файлы sp/pix.py
window.Pix=(()=>{
const M={"饮料":"1f964","碗":"1f963","米饭":"1f35a","面包":"1f35e","巧克力":"1f36b","水果":"1f347","西红柿":"1f345","茶":"1f375","咖啡":"2615","牛奶":"1f95b","啤酒":"1f37a","酸":"1f34b","饭馆":"1f37d-fe0f","火车":"1f686","飞机":"2708-fe0f","机票":"1f3ab","地铁":"1f687","公共汽车":"1f68c","出租车":"1f695","自行车":"1f6b2","骑车":"1f6b4","走路":"1f6b6","学校":"1f3eb","医院":"1f3e5","商店":"1f3ea","银行":"1f3e6","超市":"1f6d2","药店":"1f48a","邮局":"1f3e4","电影院":"1f37f","家":"1f3e1","图书馆":"1f4da","运动场":"1f3df-fe0f","床":"1f6cf-fe0f","书":"1f4d5","手机":"1f4f1","书包":"1f392","照片":"1f5bc-fe0f","圆珠笔":"1f58a-fe0f","铅笔":"270f-fe0f","鞋":"1f45f","爸爸":"1f468","妈妈":"1f469","家庭":"1f46a","大夫":"1f468-200d-2695-fe0f","老师":"1f469-200d-1f3eb","学生":"1f468-200d-1f393","日本人":"1f1ef-1f1f5","韩国人":"1f1f0-1f1f7","早上":"1f305","晚上":"1f319","起床":"23f0","早饭":"1f373","春天":"1f337","夏天":"1f3d6-fe0f","秋天":"1f341","冬天":"26c4","唱歌":"1f3a4","电影":"1f3ac","钱":"1f4b0","买":"1f6cd-fe0f","送":"1f381","鱼香肉丝":"yx2","麻婆豆腐":"mp6","酸辣汤":"hs7","烧鹅":"go6","红":"1f34e","蓝":"1f98b"};
const PH=new Set(["yx2", "mp6", "hs7", "go6", "ds5", "xj0", "cf31", "nr5"]);
const O=Art.O,at=(o,x,y,k=1,p={})=>`<g transform="translate(${x},${y}) scale(${k})">${O[o](p)}</g>`,svg=(b,v='0 0 360 250')=>`<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
// Рюкзак и коробка: слова о расположении
const LOC={左边:()=>at('box',245,232)+at('bag',90,232),右边:()=>at('box',115,232)+at('bag',270,232),前面:()=>at('car',180,190,1.5)+at('bag',180,244,.85),后面:()=>at('bag',165,172,1.05)+at('car',180,238,1.6),
 上面:()=>at('table',180,240,1.05)+at('bag',180,117,.78),下面:()=>at('table',180,236,1.2)+at('bag',180,238,.72),里面:()=>at('box',180,232,1.35,{in:'bag'}),中间:()=>at('box',70,232,.78)+at('bag',180,232,.9)+at('box',290,232,.78),
 外面:()=>at('house',130,236,.86)+at('bag',300,240,.75),旁边:()=>at('box',135,232,1.1)+at('bag',275,232)};
const SAME={里边:'里面',上边:'上面',下边:'下面',前边:'前面',后边:'后面',上:'上面',里:'里面'},QL='左边 右边 前边 后边 上边 下边 里边 中间'.split(' ');
// Компас: стрелка показывает сторону света
const DIR={北边:0,东边:90,南边:180,西边:270};
const compass=a=>svg(`<circle cx="125" cy="125" r="112" fill="light-dark(#fff,#2b2f38)" stroke="var(--c)" stroke-width="6"/>${[['С',125,42],['В',212,133],['Ю',125,226],['З',38,133]].map(([t,x,y])=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="25" font-weight="900" fill="var(--soft)">${t}</text>`).join('')}<g transform="rotate(${a} 125 125)"><path d="M125 52L150 128H100Z" fill="light-dark(#d8332e,#ff7a70)"/><path d="M125 198L150 128H100Z" fill="light-dark(#c9ccd1,#59606d)"/></g>`,'0 0 250 250');
const DRAW={桌子:()=>svg(at('table',130,150,1.05),'0 0 260 170'),
 台灯:()=>svg('<ellipse cx="80" cy="182" rx="44" ry="9" fill="#2f6fd0"/><path d="M80 180L58 112L98 70" fill="none" stroke="#2f6fd0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="58" cy="112" r="9" fill="#1f4f9c"/><path d="M96 92L60 172H170Z" fill="#ffe27a" opacity=".45"/><path d="M78 62L112 36L152 88L96 98Z" fill="#2f6fd0"/><circle cx="122" cy="92" r="13" fill="#ffd43b"/>','0 0 190 195'),
 抽屉:()=>svg('<rect x="20" y="14" width="190" height="176" rx="10" fill="#a8743f"/><rect x="34" y="28" width="162" height="42" rx="5" fill="#c98d52"/><circle cx="115" cy="49" r="7" fill="#f4d58a"/><rect x="34" y="128" width="162" height="48" rx="5" fill="#c98d52"/><circle cx="115" cy="152" r="7" fill="#f4d58a"/><path d="M34 80H196L216 104H14Z" fill="#5f3f22"/><path d="M60 80L74 98H150L142 80Z" fill="#f5f1e6"/><rect x="10" y="102" width="210" height="44" rx="6" fill="#dba468"/><circle cx="115" cy="124" r="8" fill="#f4d58a"/>','0 0 230 200')};
const key=w=>SAME[w]||w;
const has=w=>!!(M[w]||LOC[key(w)]||key(w) in DIR||DRAW[w]);
function html(w,c=''){const k=key(w);if(M[w])return`<img class="px ${PH.has(M[w])?'ph':''} ${c}" src="${window.PI?.[M[w]]||`pi/${M[w]}.webp`}" alt="" draggable="false">`;return`<span class="px dw ${LOC[k]?'lc':''} ${c}">${LOC[k]?svg(LOC[k]()):k in DIR?compass(DIR[k]):DRAW[w]()}</span>`}
// ---------- вопрос по картинке: годятся только однозначные картинки
const NOQ=new Set('水果 照片 谢谢 药店 电影院 图书馆 饭馆 买 送 红 蓝 头发 外面 旁边 上 里 早上 房子 宿舍 运动场 家庭 看书 酸 甜 长 短'.split(' '));
const COL=[],SEA='春天 夏天 秋天 冬天'.split(' '),NEAR=['家 房子 家庭','商店 超市','茶 杯子 咖啡 饮料 碗','书 图书馆 看书','包 书包','火车 地铁','衣服 T恤','自行车 骑车','医院 大夫 药店','电影 电影院','点心 虾饺 肠粉','学校 老师 学生','铅笔 圆珠笔','早饭 米饭 面包','冷 冬天'].map(x=>x.split(' '));
const quiz=w=>has(w)&&!NOQ.has(w);
const ask=w=>COL.includes(w)?'Какой это цвет?':LOC[key(w)]?'Где рюкзак?':w in DIR?'Куда показывает красная стрелка?':SEA.includes(w)?'Какое это время года?':'Что на картинке?';
function opts(w){const T=Trainer,own=[COL,SEA,QL,Object.keys(DIR)].find(a=>a.includes(w)),near=NEAR.find(a=>a.includes(w))||[],t=T.TW[w]?.[0],ok=x=>x!==w&&T.W[x]&&!near.includes(x)&&!x.includes(w)&&!w.includes(x)&&T.W[x].ru!==T.W[w].ru;
 const pool=own?T.shuf(own):[...T.shuf((t?.words||[]).filter(quiz)),...T.shuf(Object.keys(M).filter(quiz))];return T.shuf([w,...[...new Set(pool)].filter(x=>ok(x)&&(own||![COL,QL].some(a=>a.includes(x))&&!(x in DIR))).slice(0,3)])}
const mk=w=>({g:'pick',v:'pic',w,o:opts(w)});

// ---------- «Картинки билета»: картинка из задания, вопрос и три ответа. Неверные берутся из других заданий, лучше из той же темы
function where(n=8,t){const T=Trainer,all=Object.values(T.Q).filter(q=>q.img),o=[],used=new Set;for(const q of T.by(all.filter(q=>!t||q.topic===t),q=>T.pri(T.peek('q',q.id)))){if(o.length>=n)break;if(used.has(q.img))continue;used.add(q.img);
 const bad=[],ok=x=>x!==q&&x.h!==q.h&&!q.acc.some(a=>T.canon(a)===T.canon(x.h))&&!bad.includes(x.h);for(const x of[...T.shuf(all.filter(x=>x.qh===q.qh)),...T.shuf(all.filter(x=>x.topic===q.topic)),...T.shuf(all)])if(bad.length<2&&ok(x))bad.push(x.h);o.push({g:'pick',v:'wh',q:q.id,o:T.shuf([q.h,...bad])})}return T.shuf(o)}
return{has,html,quiz,ask,mk,where,map:M,photos:[...PH]}})();
