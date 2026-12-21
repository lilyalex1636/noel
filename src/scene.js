import {createOrbits,createPhotoCycle,spreadLimit,TREE_LIMIT} from './rotation.mjs';
import {makeFireworks} from './fireworks.js';
import * as T from 'three';
import { makeGifts } from './gifts.js';
const PI=Math.PI,TAU=2*PI,s=Math.sin,c=Math.cos,lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
let seed=21387;
const rnd=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
const V=(...args)=>new T.Vector3(...args);
function texture(canvas){
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function canvas(w,h=w){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
function paper(img,compact){
 const a=compact?canvas(288,277):canvas(480,462),ctx=a.getContext('2d');
 if(compact)ctx.scale(a.width/480,a.height/462);
 ctx.shadowBlur=18;ctx.shadowOffsetY=10;ctx.shadowColor='#000e';
 const foil=ctx.createLinearGradient(0,0,440,460);
 for(const [x,col] of [[0,'#b68750'],[.31,'#fff0cc'],[.7,'#ffe2b5'],[1,'#c48747']])foil.addColorStop(x,col);
 ctx.fillStyle=foil;ctx.fillRect(24,66,432,368);ctx.shadowColor='transparent';
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 const k=Math.min(w/400,h/333);
 ctx.drawImage(img,(w-400*k)/2,(h-333*k)/2,400*k,333*k,40,81,400,333);
 ctx.shadowColor='#240900cc';ctx.shadowBlur=7;ctx.shadowOffsetY=6;
 let metal=ctx.createLinearGradient(215,0,265,0);
 ['#380e02','#f0a535','#fff2ad','#9e510c','#582301','#e6b665','#652909'].forEach((col,i)=>metal.addColorStop(i/6,col));
 ctx.fillStyle=metal;ctx.strokeStyle='#ffdb88';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(240,44,19,0,TAU);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(229,47);ctx.lineTo(251,47);ctx.lineTo(260,94);ctx.lineTo(220,94);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillRect(216,91,48,8);return texture(a)
}
export function makeScene(view,atlas){
 const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true,powerPreference:'high-performance'});
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(16,1,10,10000);
 const sky=makeFireworks(stage,renderer);
 const tree=new T.Group(),solid=new T.Group();
 stage.add(tree);tree.add(solid);
 const obj=new T.Object3D(),dummy=new T.Object3D();
 const mat=(map,more={})=>new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.39,...more});
 function tile(i){
  const el=canvas(624);el.getContext('2d').drawImage(atlas,i%2*627+1,(i>>1)*627+1,624,624,0,0,624,624);
  return texture(el)
 }
 const [velvet,bauble,green,star]=[0,1,2,3].map(tile);
 const fir=new T.PlaneGeometry(1,1,6,6),v=fir.attributes.position;
 for(let i=0;i<v.count;i++)v.setZ(i,.15-.54*v.getX(i)**2-.38*v.getY(i)**2);
 fir.computeVertexNormals();
 function instances(geometry,material,items){
  let mesh=new T.InstancedMesh(geometry,material,items.length);
  items.forEach(([x,y,z,w,h,a,tilt,roll,tint],i)=>{
   obj.position.set(x,y,z);obj.rotation.set(tilt,a,roll,'YXZ');obj.scale.set(w,h,w);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color().setScalar(tint))
  });solid.add(mesh);return mesh
 }
 const foliage=[],bows=[],balls=[],lights=[];
 // The A3 silhouette is about 700 units wide at the base in a 1672 by 941 view.
 const radius=y=>(366-y)*.439+7;
 // Pivot at floor level so the side parcels can sit closer on narrow screens.
 const parcels=new T.Group(),giftPivot=new T.Group();
 giftPivot.position.y=-329;parcels.position.y=329;
 stage.add(giftPivot);giftPivot.add(parcels);
 const gifts=makeGifts(parcels);
 const polar=(r,y,a)=>[s(a)*r,y,c(a)*r];
 const core=new T.Mesh(new T.ConeGeometry(279,685,48),new T.MeshBasicMaterial({color:0x0c0b02}));
 core.position.y=29;solid.add(core);
 for(let j=0;j<23;j++){
  const y=332-j*28.8,rad=radius(y),num=Math.ceil(rad*.086+6);
  for(let i=0;i<num;i++){
   const a=TAU*(i+rnd()*.6)/num+j*2.4,sz=clamp(53+rad*.34,57,137)*(.84+rnd()*.4);
   const r=rad-15+rnd()*26;
   foliage.push([...polar(r,y+rnd()*22,a),sz*1.175,Math.min(sz*1.12,2*(334+y)),a,-.36-rnd()*.49,(rnd()-.5)*1.04,.046+rnd()**2*.45]);
  }
 }
 // Smaller outward-facing tips break up the contour as the tree turns.
 for(let tier=0;tier<18;tier++){
  const y=324-36*tier,count=7+tier;
  for(let i=0;i<count;i++){
   const a=TAU*(i+.25*s(i*7+tier))/count+tier*.64;
   const size=36+1.8*tier+10*c(i*13+tier);
   foliage.push([...polar(radius(y)+16+7*c(i+tier),y+8*s(a*13),a),
    size*.82,size*1.15,a,-1.16,.6*s(i*39),.44+.30*s(i+tier)])
  }
 }
 instances(fir,mat(green,{alphaTest:.32}),foliage);
 for(const [y,x,w,roll] of [[253,0,126,-.045],[0,-157,111,-.24],[-109,52,100,-.14],[-262,-44,120,-.09],[-241,237,106,.25],[-246,-247,97,-.23]]){
  const r=Math.max(radius(y)+52,Math.abs(x)+7),a=Math.asin(x/r);
  for(let k=0;k<2;k++){
   const t=a+PI*k;
   bows.push([...polar(r,y,t),w,w*.93,Math.atan2(s(t)*.54,c(t)),0,roll,.98]);
  }
 }
 for(const y of [135,-47,-202]){
  for(const sign of [-1,1])bows.push([...polar(radius(y)+34,y,sign*1.59),91,92,sign*1.59,-.04,sign*.27,.88])
 }
 instances(fir,mat(velvet),bows);
 for(let j=0;j<10;j++){
  let y=289-j*63,r=radius(y)+32,n=Math.floor(3+j*1.26);
  for(let i=0;i<n;i++){
   const a=TAU*(i+.4*rnd())/n+j*2.81,sz=(.6+.55*rnd())*(28+j*2.45);
   const p=polar(r,y+rnd()*26-12,a);
   if(!bows.some(b=>Math.hypot(b[0]-p[0],b[1]-p[1],b[2]-p[2])<b[3]*.5))balls.push([...p,sz,sz,a,0,0,.9]);
  }
 }
 const beadGeo=new T.SphereGeometry(1,16,12);
 const gold=canvas(448);
 gold.getContext('2d').drawImage(bauble.image,82,115,453,453,0,0,448,448);
 const beadMat=new T.MeshMatcapMaterial({matcap:texture(gold),color:0xfbdba0});
 const beads=new T.InstancedMesh(beadGeo,beadMat,balls.length);
 balls.forEach(([x,y,z,w],i)=>{obj.position.set(x,y,z);obj.rotation.set(0,0,0);obj.scale.setScalar(w*.44);obj.updateMatrix();beads.setMatrixAt(i,obj.matrix)});
 solid.add(beads);
 const crown=new T.Mesh(new T.PlaneGeometry(116,116),mat(star,{alphaTest:.2,color:new T.Color(1.08,1.02,1)}));
 crown.position.y=417;solid.add(crown);
 // A helix of individual pin lights follows the outermost tips of the fir.
 const line=[];
 for(let i=0;i<1500;i++){
  const u=i/1500,y=369-u*672,a=2.24-u*TAU*3.74,r=radius(y)+40+u*24;
  const p=polar(r,y,a);line.push(V(...p));lights.push([...p,1.9+rnd()*2.5,1]);
  if(i%3===0)lights.push([...polar(r+6*rnd(),y+16*(rnd()-.5),a),rnd()*4,0]);
  if(i%46===0)lights.push([...p,9+rnd()*6,2]);
 }
 solid.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),650,.97,5),new T.MeshBasicMaterial({color:0xffdf84})));
 for(let i=0;i<13800;i++){
  const y=365-688*Math.sqrt(rnd()),a=TAU*rnd(),r=radius(y)+rnd()*42+17;
  const big=rnd();
  lights.push([...polar(r,y,a),big>.995?9+rnd()*7:big>.875?5+rnd()*4:1.25+rnd()**3*4,big>.995?2:0]);
 }
 lights.push([0,417,3,31,2],[0,417,2,85,3]);
 for(let i=0;i<76;i++){
  let a=rnd()*TAU;lights.push([...polar(rnd()*53,416+rnd()*94-47,a),rnd()*5,0]);
 }
 let spreadWidth,zoom=1,offset=0,lastFocus=-1,baseScale;
 const uniforms={t:{value:0},mixAmt:{value:0},pixel:{value:1},stretch:{value:1}};
 function stars(list,background=false){
  const geo=new T.BufferGeometry(),pos=[],dest=[],params=[];
  for(let [x,y,z,size,type] of list){
   pos.push(x,y,z);
   const a=TAU*rnd(),r=80+Math.sqrt(rnd())*790;
   const flyY=(rnd()-.5)*860;
   if(!background && dest.length<6200){
    const spiral=dest.length/6200;
    const radius=242+spiral*585+65*(rnd()-.5);
    dest.push(...polar(radius,335-spiral*685+(rnd()-.5)*55,TAU*3.2*spiral));
   }else dest.push(...polar(r,flyY,a));params.push(size,type,rnd(),rnd());
  }
  for(const [k,arr,n] of [['position',pos,3],['dest',dest,3],['params',params,4]])geo.setAttribute(k,new T.Float32BufferAttribute(arr,n));
  const shader=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float t, mixAmt,pixel,stretch;
    attribute vec3 dest;attribute vec4 params;varying vec4 glow;
    void main(){
     float m=${background?'0.':'smoothstep(0.,1.,clamp(mixAmt*1.17-params.w*.17,0.,1.))'};
     vec3 p=mix(position,dest,m);
     float phase=params.z*36.+t*(.5+params.w);
     p.y+=m*22.*sin(phase)+${background?'12.*sin(phase*.35)':'0.'};
     p.x+=m*18.*cos(phase);
     vec4 mv=modelViewMatrix*vec4(p,1.);
     mv.x*=mix(1.,stretch,m);
     gl_Position=projectionMatrix*mv;
     float sparkle=pow(max(0.,sin(phase*2.)),5.);
     float size=mix(params.x,1.0+10.*pow(params.w,7.),m);
     gl_PointSize=clamp(size*pixel*4.5*3300./(-mv.z),1.,260.);
     glow=vec4(params.y,params.z,(.63+.37*sin(phase)+.48*sparkle)*(1.-.39*m)*${background?'.74':'1.'},m);
    }`,
   fragmentShader:`
    varying vec4 glow;
    void main(){
     vec2 p=gl_PointCoord*2.-1.;float d=length(p);
     float a=exp(-d*d*10.)*.27+exp(-d*17.)*3.1;
     if(glow.x>1.5){
      vec2 b=abs(p);
      a+=max(0.,1.-d*1.1)*exp(-min(b.x,b.y)*62.)*1.9;
      a+=exp(-abs(b.x-b.y)*85.)*max(0.,1.-d*2.)*.9;
     }
     if(glow.x>2.5)a=exp(-d*d*5.)*.14;
     vec3 col=mix(vec3(1.,.34,.05),vec3(1.,.81,.41),glow.y);
     col+=vec3(.2,.43,.6)*exp(-d*16.);
     gl_FragColor=vec4(col,a*glow.z);
    }`});
  const pts=new T.Points(geo,shader);pts.frustumCulled=false;
  (background?stage:tree).add(pts)
 }
 stars(lights);
 stars(Array.from({length:630},(_,i)=>[(rnd()-.5)*2700,rnd()*1090-477,-700-rnd()*740,i%142===1?8:1.4+3.35*rnd()**3,i%142===1?2:0]),true);
 let prints=[],cards=[],slots=[],cycle;
 const photoBounds=[],projected=new T.Vector3(),arrange=createOrbits();
 const face=new T.PlaneGeometry(1,462/480);
 function setImages(images){
  for(const card of cards){stage.remove(card);card.material.dispose()}
  for(const t of prints)t.dispose();
  cycle=images.length>TREE_LIMIT?createPhotoCycle(images.length):null;
  prints=images.map(img=>paper(img.thumb||img,!!cycle));cards=[];slots=[];
  // Four staggered rings for a fuller album. Leave space for the bow and gifts.
  const n=Math.min(images.length,TREE_LIMIT);
  if(n>12){
   const rows=[Math.round(n*.18),Math.round(n*.23),Math.round(n*.27)];
   rows.push(n-rows[0]-rows[1]-rows[2]);
   rows.forEach((count,row)=>{
    const level=[136,16,-103,-222][row];
    for(let k=0;k<count;k++){
     const phase=(k+[.51,.41,-.08,.11][row])*TAU/count;
     const a=phase-.13*s(phase);
     const y=level+9*s(a*2+row*1.6),w=[133,128,125,133][row];
     slots.push({a,y,w,b:.105*s(slots.length*4.1+2),r:radius(level)+[60,58,43,48][row]});
    }
   });
  }
  else {
   const front=[
    [126,-89,144,.049],[102,89,141,-.061],
    [-13,-50,138,.112],[-44,151,141,-.041],
    [-156,-132,176,-.072],[-190,82,149,-.093]
   ];
   const full=[...front,...front.map(([y,x,w,b])=>[y,x,w,-b])];
   const selected=[[2],[0,4],[0,3,4],[0,1,4,5],[0,1,2,4,5],[0,1,2,3,4,5]][n-1];
   const indices=selected?selected.concat(selected.map(i=>i+6)):Array.from(images.keys());
   for(const slot of indices){
    const [y,x,w,b]=full[slot],r=radius(y)+77;
    slots.push({y,a:Math.asin(x/r)+(slot>=6?PI:0),w,b,r});
   }
  }
  if(cycle)while(slots.length<Math.min(48,images.length))slots.push(slots[slots.length-TREE_LIMIT]);
  cards=slots.map((slot,i)=>{
   const card=new T.Mesh(face,mat(prints[i%prints.length],{transparent:true,alphaTest:.12,depthWrite:true,depthTest:false}));
   card.renderOrder=2;card.userData.id=i%prints.length;stage.add(card);return card;
  });
 }
 // Keep the original wide view for scattered particles. Ease in on the tree
 // on portrait phones without changing the UI or the photo hit targets.
 function frame(focus){
  if(focus===lastFocus)return;
  lastFocus=focus;
  camera.zoom=lerp(1,zoom,focus);
  if(offset && focus)camera.setViewOffset(innerWidth,innerHeight,0,-offset*focus,innerWidth,innerHeight);
  else camera.clearViewOffset();
  uniforms.pixel.value=baseScale*camera.zoom*renderer.getPixelRatio();
 }
 function resize(){
  const w=innerWidth,h=innerHeight;
  const aspect=w/h,narrow=aspect<=1.3;
  baseScale=narrow?Math.min(w/1075,h/1520):Math.min(h/941,w/1280);
  let scale=baseScale;
  offset=0;
  const phone=matchMedia('(max-width:730px) and (orientation:portrait)').matches;
  if(narrow){
   const heading=document.querySelector('#showWishes').checked?'#dedication':'#signature';
   const top=document.querySelector(heading).getBoundingClientRect().bottom+10;
   const bottom=Math.min(document.querySelector('#count').getBoundingClientRect().top,
    document.querySelector('nav').getBoundingClientRect().top)-10;
   // The tree spans ~700 units without the outer gifts, from +470 to -350.
   scale=Math.max(.15,Math.min(w/760,(bottom-top)/820));
   offset=(top+bottom-h)/2+60*scale;
  }
  zoom=scale/baseScale;
  giftPivot.scale.setScalar(phone ? clamp(w/(scale*866),.87,1) : 1);
  camera.position.set(0,-233,3300);camera.lookAt(0,0,0);camera.aspect=aspect;
  camera.fov=360/PI*Math.atan(h/baseScale/(2*camera.position.length()));
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,2400/w));renderer.setSize(w,h,false);
  lastFocus=-1;
  spreadWidth=w/baseScale;
  uniforms.stretch.value=spreadWidth/1610;
  const floor=document.querySelector('#floor');floor.style.height=(h*.5-offset-307*scale)+'px';
  floor.style.setProperty('--scene',scale+'px');
  floor.style.backgroundSize='100% '+(212*scale)+'px';
 }
 resize();addEventListener('resize',resize);
 function render(t,angle,m,output=null){
  frame(zoom===1 && !offset?0:1-T.MathUtils.smoothstep(m,.1,1));
  uniforms.t.value=t;uniforms.mixAmt.value=m;gifts(m);
  tree.rotation.y=angle;solid.visible=m<.63;solid.scale.setScalar(Math.max(.001,1-T.MathUtils.smoothstep(m,0,.63)));
  crown.rotation.y=-angle;
  photoBounds.length=0;
  const capacity=spreadLimit(innerWidth,innerHeight);
  const n=cycle?Math.min(capacity,prints.length):prints.length;
  const narrow=cycle?capacity===28:innerWidth<innerHeight;
  const bands=Math.ceil(n/(narrow?4:6));
  const orbits=cycle&&m>0?arrange(n,narrow,spreadWidth,innerHeight/baseScale,t,angle):null;
  function orbit(j){
   const band=j%bands,count=Math.ceil((n-band)/bands);
   return angle+band*2.4+TAU*Math.floor(j/bands)/count;
  }
  const active=cycle?cycle.update(t,m,capacity,i=>c(slots[i].a+angle),j=>orbits[j].depth):cards.length;
  cards.forEach((card,i)=>{
   if(i>=active){card.visible=false;return}
   if(cycle&&cycle.ids[i]!==card.userData.id){
    card.userData.id=cycle.ids[i];
    card.material.map=prints[cycle.ids[i]];
   }
   const {y,a,w,b,r}=slots[i],theta=a+angle;
   const v=theta%TAU,d=c(v);
   const j=cycle?cycle.position(i):i%n;
   let ring=j*2.39996+angle;
   const outer=spreadWidth*(.21+.18*((j*7)%11)/11);
   const pp=polar(r,y,theta);
   let fly=[s(ring+.7)*outer,((j*(n%5?5:n%7?7:1))%n-(n-1)*.5)*Math.min(134,580/n)+22*s(t*.65+j),c(ring+.7)*590];
   let spreadSize=Math.min(202,430/Math.sqrt(n));
   if(orbits){
    const slot=orbits[j],z=slot.depth*196;
    const scale=1-z/camera.position.length();
    ring=slot.ring;
    // Match the spaced orbit coordinates in the camera's tilted plane.
    dummy.position.set((slot.x+slot.dx)*scale,(slot.y+slot.dy)*scale,z).applyQuaternion(camera.quaternion);
    spreadSize=slot.size*scale;
   }else{
    if(n>12&&m>0){
     const band=j%bands;
     ring=orbit(j);
     const step=(narrow?1120:710)/bands;
     const middle=((bands-1)*.5-band)*step;
     fly=[s(ring)*spreadWidth*(.36+.035*s(band*5)),middle+.37*step*c(ring)+10*s(t*.62+j),c(ring)*240];
    }
    dummy.position.set(...fly);
   }
   card.position.set(...pp).lerp(dummy.position,m);
   const front=i<TREE_LIMIT?clamp((d-.095)*2.8,0,1):0;
   if(m===0||card.userData.flies===undefined)card.userData.flies=n>6||d>=0;
   const flies=card.userData.flies;
   const visibility=lerp(front,flies?1:0,m)*(cycle?cycle.opacity(i):1);
   card.visible=visibility>.005;
   card.material.opacity=visibility;
   card.scale.setScalar(lerp(i<TREE_LIMIT?w:0,spreadSize,m)*(flies?1:1-m));
   card.rotation.set(-.07,lerp(Math.atan2(s(v)*(n>12 ? .41 : .62),Math.max(.16,d)),.28*s(ring),m),b+.045*m*s(t+j),'YXZ');
  });
  renderer.setRenderTarget(output);
  renderer.render(stage,camera);
  if(m>.35)for(const card of cards){
   if(!card.visible||card.material.opacity<.28)continue;
   projected.copy(card.position).project(camera);
   photoBounds.push({x:(1+projected.x)*innerWidth/2,y:(1-projected.y)*innerHeight/2,r:card.scale.x*baseScale*camera.zoom*.47});
  }
  if(output)renderer.setRenderTarget(null);
 }
 const ray=new T.Raycaster();
 function hit(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
  return ray.intersectObjects(cards.filter(card=>card.visible&&card.material.opacity>.6))[0]?.object.userData.id
 }
 return {setImages,render,hit,renderer,sky,photoBounds,resize}
}
