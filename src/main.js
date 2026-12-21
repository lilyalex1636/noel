import {ALBUM_LIMIT} from './rotation.mjs'
import {preparePhoto,restorePhotos} from './photos.js'
import {createWordSky,photoWish,setupWishes,personal,downloadGift} from './wishes.js'
import {setupMusic} from './music.js'
import {createHandPose} from './hand-pose.mjs'
import {makeScene} from './scene.js'
import {playOpening} from './opening.js'
import {createHandTurn} from './hand-turn.mjs'
const $=id=>document.getElementById(id), view=$('view'),box=$('lightbox'),album=$('album');
const main=document.querySelector('main'),preferences=$('preferences');
const data=id=>$(id).textContent.trim(), picture=async url=>{const img=new Image();img.src=url;await img.decode();return img};
const atlas=id=>picture('data:image/png;base64,'+data(id));
let timer;
function say(msg,ms=2700){
 clearTimeout(timer);$('notice').textContent=msg;$('notice').style.opacity=1;
 timer=setTimeout(()=>$('notice').style.opacity=0,ms);
}
// Map the six picture windows of the approved art to rectangular photo textures.
function examples(img){
 const a=document.createElement('canvas');a.width=img.width;a.height=img.height;
 const g=a.getContext('2d');g.drawImage(img,0,0);
 const pixels=g.getImageData(0,0,a.width,a.height).data;
 return [[636,255,773,249,754,361,614,363],[905,286,1043,290,1071,407,927,415],[687,420,824,406,834,530,690,546],[1016,466,1160,480,1183,598,1036,589],[488,550,663,562,645,697,462,684],[842,587,992,606,976,742,819,725]].map(([ax,ay,bx,by,cx,cy,dx,dy])=>{
  const p=document.createElement('canvas');p.width=360;p.height=300;
  const ctx=p.getContext('2d'),out=ctx.createImageData(360,300);
  for(let j=0;j<300;j++)for(let i=0;i<360;i++){
   const u=i/360,v=j/300,x=(ax+(bx-ax)*u)*(1-v)+(dx+(cx-dx)*u)*v,y=(ay+(by-ay)*u)*(1-v)+(dy+(cy-dy)*u)*v;
   const k=(Math.floor(x)+a.width*Math.floor(y))*4,fx=x%1,fy=y%1;
   for(let l=0;l<3;l++){
    const h=k+l,z=h+4*a.width;
    out.data[(j*360+i)*4+l]=(pixels[h]*(1-fx)+pixels[h+4]*fx)*(1-fy)+(pixels[z]*(1-fx)+pixels[z+4]*fx)*fy
   }
   out.data[(j*360+i)*4+3]=255;
  }
  ctx.putImageData(out,0,0);return p;
 })
}
// Read the sixteen winter snapshots from the contact sheet, inset past the seams.
function winterPhotos(sheet){
 const w=sheet.width/4,h=sheet.height/4;
 return Array.from({length:16},(_,i)=>{
  const photo=document.createElement('canvas');
  photo.width=Math.floor(w)-6;photo.height=Math.floor(h)-6;
  photo.getContext('2d').drawImage(sheet,Math.round(i%4*w)+3,Math.round((i>>2)*h)+3,
   photo.width,photo.height,0,0,photo.width,photo.height);
  return photo;
 });
}
// The handwritten lettering occupies its own region in the original atlas.
function lettering(ref){
 const el=$('signature'),ctx=el.getContext('2d');
 ctx.drawImage(ref,82,214,404,188,0,0,404,188);
 const frame=ctx.getImageData(0,0,404,188),rgba=frame.data;
 for(let i=0;i<rgba.length;i+=4){
  const alpha=Math.max(0,(rgba[i+1]-12)/200);
  rgba[i]=255;rgba[i+1]=227;rgba[i+2]=149;rgba[i+3]=255*alpha;
 }
 ctx.putImageData(frame,0,0);
}
function floor(){
 const a=$('floor').firstChild,g=a.getContext('2d');
 for(let i=0;i<9600;i++){
  const x=Math.random()*1200,y=Math.random()*180;
  g.fillStyle='rgba(255,124,46,'+Math.random()*.057+')';g.fillRect(x,y,Math.random()*45,.25+Math.random())
 }
 for(let i=0;i<145;i++){
  const x=282+Math.random()*636,y=25+Math.random()*9,h=7+Math.random()**2*103;
  const grad=g.createLinearGradient(x,y,x,y+h);
  grad.addColorStop(0,'#ffae4a');grad.addColorStop(.15,'#f5692c80');grad.addColorStop(1,'#ef730500');
  g.fillStyle=grad;g.shadowColor='#ff6300';g.shadowBlur=9;
  for(let j=0;j<h;j+=1.2)g.fillRect(x+Math.random()*3,y+j,Math.random()*4,Math.random()*1.4)
 }
}
const importing=$('importing'),editor=$('editor'),wordSky=createWordSky();
let scene,images,samples,lastPhoto=-1;
let target=0,mix=0,rotation=0,velocity=0,auto=true,waitUntil=0,activeUntil=0;
let drag=null,prev=0,elapsed=0,treeFrame=0;
const now=()=>performance.now();
const handTurn=createHandTurn();
const treeSpeed=.105;
function draw(stamp){
 const interval=Math.max(0,(stamp-prev)*.001),dt=Math.min(.055,interval);prev=stamp;elapsed+=dt;
 if(!box.open&&!album.open&&!editor.open&&!importing.open){
  const diff=target-mix;
  mix+=Math.sign(diff)*Math.min(Math.abs(diff),dt*.82);
  const m=mix*mix*(3-2*mix);
  if(!drag){
   rotation+=handTurn.step(stamp,dt)+velocity*dt;velocity*=Math.exp(-dt*4.5);
   if(auto&&pose!=='openPinch'&&pose!=='pinch'&&stamp>waitUntil)rotation+=dt*(treeSpeed+.045*m);
  }
  $('signature').style.opacity=1-m;$('floor').style.opacity=1-m*.93;
  scene.sky(dt,m,$('fireworks').checked);
  scene.render(elapsed,rotation,m);
  $('dedication').style.opacity=Math.max(0,1-2*m);
  wordSky.render(Math.min(.25,interval),m,target,rotation,scene.photoBounds);
 }
 for(const k of ['scatter','gather','spin','pinch']){
  const on=box.open?'pinch':stamp<activeUntil?'spin':target?'scatter':'gather';
  $(k).classList.toggle('on',k===on)
 }
 treeFrame=requestAnimationFrame(draw)
}
function mode(t){if(box.open)box.close();target=t;activeUntil=0;handTurn.reset()}
function rotate(dx,dt){
 handTurn.reset();
 rotation+=dx;velocity=Math.max(-3,Math.min(3,dx/Math.max(.016,dt)))*.6;
 waitUntil=now()+1600;activeUntil=now()+700
}
function show(i,byPinch=false){
 box.toggleAttribute('data-pinch',byPinch);
 handTurn.reset();
 if(album.open)album.close();
 if(i==null){i=Math.floor(Math.random()*images.length);if(i===lastPhoto&&images.length>1)i=(i+1)%images.length}
 lastPhoto=i;
 $('large').src=images[i].src||images[i].toDataURL();
 photoWish();
 $('postcard').getAnimations().forEach(a=>{a.cancel();a.play()});
 if(!box.open)box.showModal();
}
function refresh(){
 scene.setImages(images);lastPhoto=-1;
 const count=images.length,full=count>=ALBUM_LIMIT;
 const label=String(count).padStart(2,'0')+' / '+ALBUM_LIMIT;
 $('count').lastChild.textContent=$('albumCount').textContent=label;
 $('count').setAttribute('aria-label','管理照片，'+label);
 $('albumHint').textContent=images===samples?
  '示例照片不占名额。首次添加会替换示例，最多可选 '+ALBUM_LIMIT+' 张。':
  '树上最多展示 24 张，散开后会轮换更多照片。刷新前可在设置中下载贺卡留存。';
 $('grid').replaceChildren();
 images.forEach((img,i)=>{
  const d=document.createElement('div'),preview=new Image();
  preview.src=img.thumb?img.thumb.toDataURL('image/jpeg',.78):img.toDataURL();
  preview.onclick=()=>show(i);preview.alt='照片 '+(i+1);preview.tabIndex=0;
  preview.onkeydown=e=>{
   if([' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();show(i)}
  };
  d.append(preview);
  if(images!==samples){
   const del=document.createElement('button');del.textContent='×';del.ariaLabel='移除第'+(i+1)+'张照片';
   del.onclick=()=>{images.splice(i,1);if(!images.length)images=samples;refresh()};d.append(del)
  }
  $('grid').append(d);
 });
 $('pick').disabled=full;
 $('feedback').textContent=full?'已添加 100 张，移除照片后可以继续添加。':'';
}
async function upload(){
 const incoming=Array.from($('files').files);$('files').value='';
 if(!incoming.length||importing.open)return;
 const list=images===samples?[]:[...images],start=list.length;
 const progress=$('importProgress'),status=$('importStatus');
 let bad=0,processed=0,cancelled=false;
 function cancel(){cancelled=true;status.textContent='正在取消…'}
 importing.oncancel=e=>{e.preventDefault();cancel()};
 $('cancelImport').onclick=cancel;
 $('upload').disabled=$('pick').disabled=true;
 progress.value=0;progress.max=Math.min(incoming.length,ALBUM_LIMIT-start);
 status.textContent='正在读取照片…';
 importing.showModal();
 try{
  for(const file of incoming){
   if(list.length>=ALBUM_LIMIT||cancelled)break;
   status.textContent='已处理 '+processed+' / '+progress.max+' 张';
   try{list.push(await preparePhoto(file))}
   catch{bad++;progress.max=Math.min(incoming.length,progress.max+1)}
   progress.value=++processed;
  }
  if(cancelled)return;
  const added=list.length-start,skipped=incoming.length-processed;
  if(added){
   handTurn.reset();images=list;refresh();rotation=velocity=0;waitUntil=now()+2800;
  }
  const msg=[added&&'已添加 '+added+' 张',bad&&bad+' 张无法读取',
   skipped&&'已达 '+ALBUM_LIMIT+' 张上限，另有 '+skipped+' 张未添加'].filter(Boolean).join(' · ');
  if(album.open&&added&&!bad&&!skipped)album.close();
  if(album.open)$('feedback').textContent=msg;
  else say(msg,bad||skipped?6000:3000);
 }finally{
  importing.close();
  $('upload').disabled=false;$('pick').disabled=images.length>=ALBUM_LIMIT;
 }
}
function controls(winter){
 setupMusic(say);
 setupWishes(()=>mode(0),scene.resize);
 const large=$('large');
 large.onload=()=>large.style.setProperty('--photo-ratio',large.naturalWidth/large.naturalHeight);
 $('exportGift').onclick=()=>{
  downloadGift(images===samples?[]:images.map(img=>img.src));
 };
 $('fireworks').checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('scatter').onclick=()=>mode(1);$('gather').onclick=()=>mode(0);
 $('spin').onclick=()=>{auto=!auto;handTurn.reset();velocity=0;waitUntil=0;activeUntil=now()+1100;say((auto?'自转已开启':'自转已暂停')+' · 单伸食指左右移动，或拖动画面')};
 $('pinch').onclick=$('next').onclick=()=>show();
 $('upload').onclick=$('pick').onclick=()=>images.length<ALBUM_LIMIT?$('files').click():album.showModal();
 $('files').onchange=upload;
 $('count').onclick=()=>{handTurn.reset();album.showModal()};
 const welcome=$('welcome').cloneNode(true);
 $('replay').hidden=!winter;
 $('settings').onclick=()=>{
  handTurn.reset();
  $('replayHint').textContent=enabled?'照片会保留，摄像头保持开启。拆开礼物后即可继续使用手势。':'已添加的照片会保留。';
  preferences.showModal();
 };
 $('replay').onclick=()=>{
  preferences.close();
  document.body.prepend(welcome.cloneNode(true));
  openGift(winter);
 };
 for(const dialog of [box,album,preferences,editor]){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 }
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{say('请使用浏览器的全屏选项')}
 };
 view.onpointerdown=e=>{if(drag)return;handTurn.reset();view.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,start:e.clientX,time:now(),id:e.pointerId,distance:0};velocity=0};
 view.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;drag.distance+=Math.abs(dx);
  if(drag.distance>3)rotate(dx*5/innerWidth,(now()-drag.time)*.001);
  drag.x=e.clientX;drag.time=now()
 };
 view.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(drag.distance<6&&Math.abs(e.clientY-drag.y)<8){
   const i=scene.hit(e.clientX,e.clientY);if(i!=null)show(i)
  }
  if(now()-drag.time>90)velocity=0;drag=null;
 };
 view.onlostpointercapture=()=>drag=null;
 addEventListener('keydown',e=>{
  if(main.inert||importing.open||editor.open||preferences.open||album.open||e.target.tagName==='BUTTON'&&[' ','Enter'].includes(e.key))return;
  if(e.key===' '){e.preventDefault();show()}
  if(box.open)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(e.key==='ArrowLeft'?-.085:.085,.065);
  if(e.key==='ArrowUp'||e.key==='ArrowDown')mode(+(e.key==='ArrowUp'));
 });
 $('cam').onclick=()=>enabled?stop():start();
}
let stream,worker,enabled=false,generation=0,loopId=0;
const video=document.createElement('video');video.muted=true;video.playsInline=true;
const videoFrames=typeof video.requestVideoFrameCallback==='function';
const readHand=createHandPose();
let pose='',since=0,palmOrigin=0,last=0,pinched=false;
function releasePinch(){
 if(!pinched)return;
 pinched=false;
 if(box.open&&box.hasAttribute('data-pinch'))box.close();
}
function gesture(p,stamp=now()){
 const time=now();
 if(main.inert||importing.open||editor.open||preferences.open||album.open||drag){pose='';return}
 if(!p){if(time-last>160)pose='';if(time-last>260)releasePinch();return}
 const {type,ratio,pinchReady}=readHand(p,video.videoWidth/video.videoHeight,pose,time);
 const x=1-(type==='point'?p[8].x:(p[5].x+p[17].x+p[0].x)/3);
 const changed=type!==pose||time-last>230;
 if(changed){since=time;pose=type;palmOrigin=x}
 last=time;
 // Separate press and release thresholds keep a held photo steady.
 if(ratio>.55)releasePinch();
 if(type==='openPinch'||type==='pinch'){
  velocity=activeUntil=0;
  waitUntil=time+400;
  handTurn.reset();
 }
 if(pinchReady&&!pinched){
  pinched=true;
  show((lastPhoto+1)%images.length,true);
  return
 }
 if(type==='fist'&&time-since>330){releasePinch();mode(0);return}
 if(box.open)return;
 // Palm dwell for scattering is independent of the rotation filter.
 if(type==='palm'&&!target){
  if(Math.abs(x-palmOrigin)>.012){since=time;palmOrigin=x}
  else if(time-since>460){mode(1);return}
 }
 if(type==='point'||type==='palm'){
  if(handTurn.sample(x,stamp,changed,time)){
   velocity=0;waitUntil=time+1600;activeUntil=time+700;
  }
 }
}
function stop(){
 generation++;enabled=false;handTurn.reset();
 if(videoFrames)video.cancelVideoFrameCallback(loopId);else cancelAnimationFrame(loopId);
 worker?.terminate();worker=null;
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
 $('cam').classList.remove('live');$('cam').lastChild.textContent='开启手势';$('cam').title='使用摄像头，在本机识别手势';
 pose='';releasePinch()
}
const bytes=id=>Uint8Array.fromBase64?Uint8Array.fromBase64(data(id)):Uint8Array.from(atob(data(id)),ch=>ch.charCodeAt(0));
async function start(){
 if(!navigator.mediaDevices?.getUserMedia){say('摄像头需要安全页面，请使用 Chrome 本地打开或通过 HTTPS 访问',6000);return}
 const gen=++generation;enabled=true;
 $('cam').lastChild.textContent='连接中…';
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
  if(gen!==generation){media.getTracks().forEach(t=>t.stop());return}
  stream=media;video.srcObject=media;await video.play();
  const wasm=await new Response(new Blob([bytes('wasm')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(gen!==generation)return;
  const model=bytes('model').buffer,loader=bytes('loader').buffer;
  const workerUrl=URL.createObjectURL(new Blob([bytes('worker')],{type:'application/javascript'}));
  worker=new Worker(workerUrl);URL.revokeObjectURL(workerUrl);
  let busy=true,t=0;
  const fail=e=>{if(gen!==generation)return;console.error(e);stop();say('手势识别未启动，请使用新版 Chrome 重试。仍可拖动和点击。',5500)};
  worker.onerror=fail;
  worker.onmessage=({data})=>{
   if(gen!==generation)return;
   if(data.error){fail(data.error);return}
   busy=false;
   if(data.ready){
    $('cam').classList.add('live');$('cam').lastChild.textContent='手势已连接';$('cam').title='关闭摄像头';
   }else gesture(data.hand,data.now)
  };
  worker.postMessage({model,loader,wasm},[wasm,model,loader]);
  // Process fresh camera frames only, with at most one inference in flight.
  const schedule=()=>videoFrames?video.requestVideoFrameCallback(loop):requestAnimationFrame(loop);
  const loop=async (stamp,frameInfo)=>{
   if(gen!==generation)return;
   loopId=schedule();
   const frameTime=frameInfo?frameInfo.mediaTime*1000:stamp;
   if(main.inert||importing.open||editor.open||preferences.open||busy||frameTime-t<31||video.readyState<2)return;
   busy=true;t=frameTime;
   try{const frame=await createImageBitmap(video);if(gen!==generation){frame.close();return}worker.postMessage({frame,now:stamp},[frame])}catch(e){fail(e)}
  };
  loopId=schedule();
  stream.getVideoTracks()[0].onended=()=>{if(gen===generation)stop()}
 }catch(e){
  if(gen!==generation)return;
  console.warn(e);stop();say(e.name==='NotAllowedError'?'相机权限未开启，仍可拖动旋转或点击下方手势':'无法连接相机，请检查摄像头及浏览器权限',5400)
 }
}
addEventListener('pagehide',stop);
// Use the same rotation, lights and firework clocks on both sides of the reveal.
function revealTree(seconds,opacity,stamp){
 prev=stamp;
 const dt=Math.max(0,seconds-elapsed);
 elapsed=seconds;
 rotation=auto?seconds*treeSpeed:0;
 main.style.setProperty('--reveal',opacity);
 scene.sky(dt,0,$('fireworks').checked);
 scene.render(elapsed,rotation,0);
 wordSky.render(dt,0,0,rotation,scene.photoBounds);
}
function enterTree(){
 main.inert=false;
 main.style.removeProperty('--reveal');
 waitUntil=0;
 const stamp=now();
 if(!prev)prev=stamp;
 draw(stamp);
}
function openGift(winter){
 // The opening and the interactive tree share one WebGL canvas.
 cancelAnimationFrame(treeFrame);
 scene.sky(0,0,false);
 wordSky.reset();$('dedication').style.removeProperty('opacity');
 main.inert=true;
 drag=null;pose='';releasePinch();handTurn.reset();
 target=mix=rotation=velocity=activeUntil=elapsed=prev=0;
 $('signature').style.opacity=$('floor').style.opacity=1;
 $('notice').style.opacity=0;
 if(winter){
  try{playOpening(scene,winter,revealTree,enterTree);return}
  catch(e){console.warn(e);scene.renderer.autoClear=true}
 }
 $('welcome').remove();enterTree();
}
Promise.all([atlas('atlas'),atlas('sample'),atlas('photos'),atlas('winter').catch(()=>null)]).then(async ([art,ref,photos,winter])=>{
 scene=makeScene(view,art);
 const albumPhotos=examples(ref).concat(winterPhotos(photos));
 // Mix portraits, scenery and pets on the opening side of each ring.
 images=samples=[1,7,9,0,3,6,12,18,2,5,14,10,17,13,4,8,16,19,20,11,15,21].map(i=>albumPhotos[i]);
 if(personal.photos?.length){
  const saved=await restorePhotos(personal.photos.slice(0,ALBUM_LIMIT));
  if(saved.length)images=saved;
  personal.photos=null;
 }
 refresh();lettering(ref);floor();
 controls(winter);scene.resize();
 openGift(winter);
}).catch(e=>{
 console.error(e);$('welcome')?.remove();document.querySelector('main').inert=false;
 say('无法启动三维画面，请使用已开启硬件加速的新版 Chrome 或 Safari',86400000)
})
