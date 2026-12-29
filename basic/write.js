// Прописи: данные черт hanzi-writer-data (Make Me a Hanzi, лицензия Arphic), движок HanziWriter (MIT)
const Wr=(()=>{
const D={},F={},where={};for(const l in BC.L)for(const c of BC.L[l].c)where[c]=l;
const load=async c=>{const l=where[c];if(!l)return null;if(!D[l]){F[l]=F[l]||fetch('s'+l+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>D[l]=j).catch(e=>{delete F[l];throw e});await F[l]}return D[l][c]||null};
const col=()=>{const g=getComputedStyle(document.documentElement),v=n=>{const e=document.createElement('i');e.style.color=`var(${n})`;document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c};return{ink:v('--ink'),c:v('--c'),out:v('--line'),ok:v('--g100')}};
const mk=(el,c,data,o={})=>{const s=el.clientWidth||260,k=col();el.innerHTML='';return HanziWriter.create(el,c,{width:s,height:s,padding:s*.07,strokeColor:k.ink,radicalColor:k.c,outlineColor:k.out,highlightColor:k.ok,drawingColor:k.ink,drawingWidth:s*.055,strokeAnimationSpeed:1.3,delayBetweenStrokes:180,charDataLoader:(_,cb)=>cb(data),...o})};
const svg=(data,cls='')=>`<svg class="${cls}" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0 900) scale(1 -1)">${data.strokes.map((p,i)=>`<path d="${p}"${(data.radStrokes||[]).includes(i)?' class="rad"':''}/>`).join('')}</g></svg>`;
const ref=data=>{const c=document.createElement('canvas');c.width=c.height=400;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,400);x.fillStyle='#000';x.setTransform(.39,0,0,-.39,0,351);for(const p of data.strokes)x.fill(new Path2D(p));return new Promise(r=>c.toBlob(r,'image/png'))};
return{load,mk,svg,ref,where}})();
