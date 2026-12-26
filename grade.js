// Проверка пропусков: 1 = верно, 0.5 = частично, 0 = неверно
const Grade=(()=>{
const D={零:0,〇:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9},U={十:10,百:100,千:1000,万:10000};
const num=s=>{if(!/[十百千万]/.test(s))return [...s].map(c=>D[c]).join('');let t=0,sec=0,n=0;for(const c of s){if(c in D)n=D[c];else if(U[c]===10000){t+=(sec+n)*10000;sec=n=0}else{sec+=(n||(U[c]===10?1:n))*U[c];n=0}}return String(t+sec+n)};
const norm=s=>{s=String(s).normalize('NFKC').replace(/[\s,.;!?，。？！、；"'“”]/g,'').replace(/儿(?!子)/g,'');
 s=s.replace(/[零〇一二两三四五六七八九十百千万]+/g,num);
 s=s.replace(/(\d+)点钟?半/g,'$1点30').replace(/(\d+)点(\d+)刻/g,(m,a,b)=>a+'点'+b*15).replace(/(\d+)点(\d+)分?/g,(m,a,b)=>a+'点'+ +b).replace(/(\d+):(\d+)/g,(m,a,b)=>+a+'点'+(+b||'')).replace(/(\d+)点钟/g,'$1点').replace(/日$/,'号');
 return s.toLowerCase()};
const bare=s=>String(s).normalize('NFD').replace(/ü|ü|u\u0308|v/gi,'v').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
const tone=s=>String(s).normalize('NFC').toLowerCase().replace(/[\s'’\-]/g,'');
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const py=s=>{try{return bare(pinyinPro.pinyin(s))}catch{return ''}};
function blank(ans,word,wpy,pyFull){ans=String(ans||'').trim();if(!ans)return{s:0,why:'empty'};
 const a=norm(ans),w=norm(word);if(a===w)return{s:1};
 if(!/[\u4e00-\u9fff]/.test(ans)&&/[a-z]/i.test(ans)){if(bare(ans)&&bare(ans)===bare(wpy)){const t=tone(ans)===tone(wpy);return{s:t&&pyFull?1:.5,why:t?'pinyin':'notone'}}return{s:0}}
 if(/[\u4e00-\u9fff]/.test(ans)&&py(ans)===py(word)&&py(word))return{s:.5,why:'same'};
 if([...w].length>=3&&!/\d/.test(w+a)&&lev([...a],[...w])===1)return{s:.5,why:'one'};
 return{s:0}}
return{blank,norm,bare}})();
if(typeof module!=='undefined')module.exports=Grade;
