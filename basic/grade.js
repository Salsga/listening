// Проверка без Claude: выбор, иероглифы, пиньинь, порядок слов. null = нужен разбор смысла
const Grade=(()=>{
const nz=s=>String(s||'').normalize('NFKC').replace(/[\s,.;:!?，。？！、；：·…"'“”‘’()（）]/g,'');
const TM={};'āáǎà ēéěè īíǐì ōóǒò ūúǔù ǖǘǚǜ'.split(' ').forEach((g,i)=>[...g].forEach((c,j)=>TM[c]=['aeiouü'[i],j+1]));
const py=s=>{let l='',t='';for(const c of String(s||'').normalize('NFC').toLowerCase().replace(/u:|v/g,'ü').replace(/ŏ/g,'ǒ').replace(/ă/g,'ǎ').replace(/ĕ/g,'ě').replace(/ĭ/g,'ǐ').replace(/ŭ/g,'ǔ')){if(TM[c]){l+=TM[c][0];t+=TM[c][1]}else if(/[a-zü]/.test(c))l+=c;else if(/[1-4]/.test(c))t+=c}return{l,t}};
const one=(q,v)=>{
if(v===undefined||v===null||v==='')return{s:0,why:'Нет ответа.'};
if(q.ops||q.k==='b'||q.k==='r')return{s:+v===q.a?1:0};
if(q.k==='h'){const a=nz(v);if(a===q.a)return{s:1};const n=[...q.a].filter((c,i)=>[...a][i]===c).length;return n&&[...a].length===[...q.a].length?{s:.5,why:'Часть иероглифов верна.'}:{s:0}}
if(q.k==='y'){const a=py(v),b=py(q.a);if(a.l===b.l)return a.t===b.t?{s:1}:{s:.5,why:a.t?'Буквы верны, ошибка в тонах.':'Буквы верны, но не указаны тоны.'};return{s:0,why:'Ошибка в инициалях или финалях.'}}
if(q.a.some(x=>nz(x)===nz(v)))return{s:1};
if(q.k==='o'){const srt=x=>[...x].sort().join('');if(srt(nz(v))!==srt(nz(q.a[0])))return{s:null,why:'Использованы не все слова или есть лишние.'}}
return{s:null}};
return{one,nz,py}})();
if(typeof module!=='undefined')module.exports=Grade;
