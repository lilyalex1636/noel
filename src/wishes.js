const $=id=>document.getElementById(id);
const words='快乐 勇敢 自由 暴富 幸运 坚强 努力 平安 健康 幸福 顺遂 如愿 发财 热爱 闪耀 松弛 自信 浪漫 好运 圆满 被爱 富足 明媚 自在 心安'.split(' ');
const random=Math.random, pick=arr=>arr[Math.floor(random()*arr.length)];
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
export const personal=JSON.parse($('personal').textContent);
const key='noel-greeting-v1';
const defaultGreeting='愿你平安喜乐\n圣诞快乐';
const visibilityOptions={showWishes:'wishes',showToolbar:'toolbar',showHints:'hints'};
const showWishes=$('showWishes');
let message=personal.message;
if(!message){
 try{
  message=localStorage.getItem(key);
 }catch{}
 message=message||defaultGreeting;
}
export function photoWish(){
 const el=$('photoWord');
 el.textContent='愿你 · '+pick(words.filter(word=>!el.textContent.endsWith(word)));
}

// Reuse only the original page template and assets. No live DOM, input history
// or camera state is included in the portable copy.
export function downloadGift(photos){
 const decode=id=>new TextDecoder().decode(Uint8Array.from(atob($(id).textContent),ch=>ch.charCodeAt(0)));
 // Keep the JPEG strings separate when saving a large album.
 const json=['{"message":',JSON.stringify(message).replaceAll('<','\\u003c')];
 for(const id of Object.keys(visibilityOptions))json.push(',"'+id+'":',String($(id).checked));
 json.push(',"photos":[');
 photos.forEach((src,i)=>{if(i)json.push(',');json.push(JSON.stringify(src))});
 json.push(']}');
 const parts=decode('layout').split(/<!--(ASSETS|APP|LICENSE)-->/);
 const html=parts.flatMap(part=>{
  if(part==='ASSETS')return [...Array.from(document.querySelectorAll('script[type="application/octet-stream"]'),s=>s.outerHTML),
    '<script type="application/json" id="personal">',...json,'</script>'];
  if(part==='APP')return $('app').outerHTML;
  if(part==='LICENSE')return decode('license');
  return part;
 });
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob(html,{type:'text/html;charset=utf-8'}));
 link.download='圣诞拾光·专属贺卡.html';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function fit(el,text){
 el.style.fontSize='';
 el.textContent=text;
 const css=getComputedStyle(el),max=parseFloat(css.maxHeight);
 let size=parseFloat(css.fontSize);
 const lines=text.split('\n');
 // Keep short dedications on a single line, but allow longer ones to wrap.
 const limit=lines.length<=2&&lines.every(l=>Array.from(l).length<=10)?Math.min(max,Math.ceil(lines.length*size*1.43)):max;
 while(size>8&&(el.scrollHeight>limit+1||el.scrollWidth>el.clientWidth+1)){
  size-=.5;el.style.fontSize=size+'px';
 }
}
export function setupWishes(commit,resizeScene){
 const editor=$('editor'),letter=$('letter'),save=$('saveWish');
 $('sampleSign').getContext('2d').drawImage($('signature'),0,0);
 function refresh(){
  const text=letter.value.trim(),tooMany=text.split('\n').length>4;
  $('length').textContent=tooMany?'最多换行至 4 行':letter.value.length+' / 60';
  save.disabled=!text||tooMany;
  fit($('previewText'),text||'愿你平安喜乐');
 }
 function layout(){
  fit($('message'),message);
  if(editor.open)refresh();
 }
 const main=document.querySelector('main');
 for(const [id,name] of Object.entries(visibilityOptions)){
  const toggle=$(id),storageKey='noel-a5-show-'+name;
  const apply=()=>main.classList.toggle('hide-'+name,!toggle.checked);
  toggle.checked=personal[id]??true;
  if(!personal.message)try{toggle.checked=localStorage.getItem(storageKey)!=='false'}catch{}
  apply();
  toggle.onchange=()=>{
   if(!personal.message)try{localStorage.setItem(storageKey,String(toggle.checked))}catch{}
   apply();
   if(toggle===showWishes){layout();resizeScene()}
  };
 }
 layout();addEventListener('resize',layout,{capture:true});
 $('write').onclick=()=>{
  letter.value=message;editor.showModal();refresh();letter.select();
 };
 letter.oninput=refresh;
 $('cancelWish').onclick=()=>editor.close();
 $('wishForm').onsubmit=e=>{
  e.preventDefault();
  if(save.disabled)return;
  message=letter.value.trim();
  if(!personal.message)try{localStorage.setItem(key,message)}catch{}
  editor.close();layout();resizeScene();commit();
 };
}

// Pre-render the gold type once and sample the strokes for the dissolving dust.
function glyph(word){
 const image=document.createElement('canvas');
 image.width=206;image.height=112;
 const g=image.getContext('2d',{willReadFrequently:true});
 g.font='64px "Songti SC","STSong","Noto Serif SC","SimSun",serif';
 g.fillStyle='#ffe5a3';g.textBaseline='middle';g.textAlign='center';
 const draw=()=>{g.fillText(word[0],67,58);g.fillText(word[1],139,58)};
 draw();
 const ink=g.getImageData(0,0,206,112).data,dots=[];
 for(let i=0;i<ink.length;i+=4)if(ink[i+3]>80)dots.push(i/4);
 g.clearRect(0,0,206,112);
 g.shadowColor='#210003';g.shadowBlur=7;draw();
 g.shadowColor='#ff912e';g.shadowBlur=15;draw();
 const dust=Array.from({length:32},()=>{
  const i=pick(dots)||0;
  return {x:(i%206-103)/64,y:(Math.floor(i/206)-56)/64,speed:.5+random()*1.8,phase:random()*6.28};
 });
 return {image,dust};
}
function glint(){
 const c=document.createElement('canvas');c.width=c.height=96;
 const g=c.getContext('2d');
 const glow=g.createRadialGradient(48,48,0,48,48,48);
 glow.addColorStop(0,'#fff4cb');glow.addColorStop(.16,'#ffb340a6');glow.addColorStop(.55,'#ff731510');glow.addColorStop(1,'#ff5b0000');
 g.fillStyle=glow;g.fillRect(0,0,96,96);
 g.translate(48,48);g.fillStyle='#fff3c6';
 for(let i=0;i<4;i++){
  g.beginPath();g.moveTo(0,-28);g.quadraticCurveTo(2,-1,17,0);g.lineTo(0,3);g.lineTo(-3,0);g.fill();g.rotate(Math.PI/2);
 }
 return c;
}
export function createWordSky(){
 const canvas=$('skyWords'),ctx=canvas.getContext('2d');
 const star=glint(),letters=new Map(words.map(w=>[w,glyph(w)]));
 let w,h,portrait,unit,slots=[],clock=0,lastMix=0;
 const first=['幸运','自由','快乐'];
 function resize(){
  w=innerWidth;h=innerHeight;portrait=w/h<=1.3;
  unit=portrait?Math.min(w/465,h/760):Math.min(w/1360,h/820);
  const dpr=Math.min(devicePixelRatio,2,2480/w);
  canvas.width=w*dpr;canvas.height=h*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const rows=portrait?6:5,cols=portrait?3:5;
  const pool=words.filter(word=>!first.includes(word));
  slots=Array.from({length:rows*cols},(_,i)=>{
   const cell=(i*7+2)%(rows*cols),row=Math.floor(cell/cols),col=cell%cols;
   const text=first[i]||pool.splice(Math.floor(random()*pool.length),1)[0];
   const f=.06+random()*.89;
   return {text,phase:random()*6.28,size:.86+random()*.29,alpha:.78+random()*.22,
    life:3.7+random()*1.3,age:.62+i*.72,dx:0,dy:0,visibility:1,
    sx:(col+.5+(random()-.5)*.32)/cols,sy:.11+.74*(row+.5+(random()-.5)*.27)/rows,
    tx:.5+(random()-.5)*f*.39,ty:.14+f*.61};
  });
 }
 resize();addEventListener('resize',resize);
 function renew(item){
  const available=words.filter(word=>!slots.slice(0,3).some(s=>s.text===word));
  const next=pick(available),other=slots.find(s=>s.text===next);
  if(other)other.text=item.text;
  item.text=next;item.age=0;item.life=3.8+random()*1.2;
  item.dx=(random()-.5)*.052;item.dy=(random()-.5)*.065;
  item.size=.87+random()*.25;item.alpha=.78+random()*.22;
 }
 function sparkle(x,y,r,a){
  ctx.globalAlpha=clamp(a);
  ctx.drawImage(star,x-r,y-r,r*2,r*2);
 }
 function render(dt,m,target,angle,photos){
  if(!showWishes.checked)return;
  if(!quiet.matches)clock+=dt;
  ctx.clearRect(0,0,w,h);
  const home=portrait?[[.155,.354],[.837,.395],[.134,.48]]:[[.77,.286],[.892,.448],[.795,.611]];
  const returning=!target&&m>0;
  if(lastMix>0&&!m)slots.slice(0,3).forEach((s,i)=>{s.age=quiet.matches?1:.05+.12*i});
  lastMix=m;
  for(let i=0;i<(m===0?3:slots.length);i++){
   const s=slots[i],anchor=home[i],phase=s.phase;
   if(!quiet.matches&&!m&&i<3){
    s.age+=dt;if(s.age>=s.life)renew(s);
   }
   const wave=Math.sin(clock*1.26+phase),drift=Math.cos(clock*.7+phase);
   const size=Math.max(portrait?14:12,unit*lerp(25.5,23+4*drift,m)*s.size);
   const info=letters.get(s.text);
   const out=ease((m-i*.004)/.89);
   const tx=s.tx*w,ty=s.ty*h;
   const fromX=anchor?(anchor[0]+s.dx)*w:tx,fromY=anchor?(anchor[1]+s.dy)*h:ty;
   const skyX=s.sx*w+Math.sin(angle*2+phase+clock*.36)*w*.032;
   const skyY=s.sy*h+Math.cos(clock*.44+phase)*h*.025;
   const travel=Math.sin(out*Math.PI);
   const x=lerp(returning?tx:fromX,skyX,out)+drift*unit*6+travel*Math.sin(phase)*w*.064;
   const y=lerp(returning?ty:fromY,skyY,out)+wave*unit*5-travel*h*.086;
   const remain=s.life-s.age;
   let alpha=i<3?lerp(ease(s.age/.48)*ease(remain/.68),1,out):ease((out-.11)/.52);
   if(returning)alpha=ease((m-.46)/.52);
   const behind=m>.35&&photos.some(p=>Math.abs(x-p.x)<p.r+size*1.24&&Math.abs(y-p.y)<p.r+size*.56);
   s.visibility=lerp(s.visibility,behind ? 0 : 1,Math.min(1,dt*10));
   const light=alpha*s.alpha*(.93+.07*wave)*s.visibility;
   if(light>.004){
    ctx.globalAlpha=light;
    ctx.drawImage(info.image,x-1.61*size,y-.875*size,3.22*size,1.75*size);
    sparkle(x+1.35*size,y+.38*size,size*(.57+.13*wave),light);
    for(let k=0;k<13;k++){
     const dot=info.dust[k],f=k/13;
     const r=unit*(.72+dot.speed*.61);
     ctx.globalAlpha=light*(1-f)*(.6+.4*Math.sin(clock*2.8+dot.phase));
     ctx.fillStyle='#ffcf69';
     ctx.fillRect(x+size*(1.25-f*1.85),y+size*(.54+f*.7+dot.y*.65),r,r);
    }
   }
   // The ink fragments follow the word's curved path back to the tree.
   if(!quiet.matches&&(returning||(!m&&remain<.78))){
    const a=returning?Math.sin(Math.PI*m):Math.sin(Math.PI*remain/.78);
    const q=returning?Math.sin(m*Math.PI):1-remain/.78;
    for(const d of info.dust){
     const px=x+size*(d.x+q*d.speed*Math.cos(d.phase+q));
     const py=y+size*(d.y-q*d.speed*(1+Math.sin(d.phase)));
     if(d.speed>2.04)sparkle(px,py,unit*5,a);
     else{
      ctx.fillStyle='#ffcf72';ctx.globalAlpha=a*.85;
      ctx.fillRect(px,py,Math.max(.85,unit*d.speed),Math.max(.85,unit*d.speed));
     }
    }
   }
  }
  ctx.globalAlpha=1;
 }
 return {render,reset(){resize();clock=lastMix=0;ctx.clearRect(0,0,w,h)}};
}
