import * as T from 'three';

const clamp=x=>Math.max(0,Math.min(1,x));

// The approved artwork is a texture atlas: the frosted edges, snow banks
// and the enamel button are separate from the live A3 tree behind the glass.
function paintButton(art,button){
 const ctx=button.querySelector('canvas').getContext('2d');
 ctx.save();
 ctx.translate(-516,-380);
 ctx.beginPath();
 ctx.moveTo(523,475);
 ctx.bezierCurveTo(523,451,533,443,537,431);
 ctx.lineTo(554,407);ctx.lineTo(581,394);ctx.lineTo(619,383);
 ctx.lineTo(649,387);ctx.lineTo(690,400);ctx.lineTo(738,394);
 ctx.lineTo(791,402);ctx.lineTo(814,406);ctx.lineTo(859,395);
 ctx.lineTo(907,403);ctx.lineTo(941,399);ctx.lineTo(971,405);
 ctx.lineTo(1019,402);ctx.lineTo(1059,396);ctx.lineTo(1094,403);
 ctx.bezierCurveTo(1136,417,1142,451,1134,521);
 ctx.lineTo(1129,523);ctx.lineTo(1126,480);
 ctx.bezierCurveTo(1121,516,1096,530,1064,531);
 ctx.lineTo(583,531);ctx.bezierCurveTo(547,530,523,508,523,475);
 ctx.closePath();ctx.clip();ctx.drawImage(art,0,0);ctx.restore();
}

// Render the tree into a mipmapped texture once, then vary the optical blur
// and the melt front in screen space. No second WebGL context is needed.
function glass(scene,art){
 const renderer=scene.renderer;
 const pixels=new T.Vector2();
 const tree=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const frost=new T.Texture(art);frost.needsUpdate=true;
 const noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>Math.random()*256),256,256,T.RedFormat);
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
 const u={viewSize:{value:pixels},tree:{value:tree.texture},ice:{value:frost},grain:{value:noise},opening:{value:0},crown:{value:new T.Vector2()}};
 const lens=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,transparent:true,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
  uniform sampler2D tree,ice,grain;
  uniform vec2 viewSize,crown;
  uniform float opening;
  varying vec2 coord;
  float field(vec2 p){return texture2D(grain,p/256.).r;}
  float fbm(vec2 p){
   return .5*field(p)+.26*field(p*2.17+2.3)+.15*field(p*4.41)+.09*field(p*11.51);
  }
  void main(){
   vec2 p=coord-.5;
   float aspect=viewSize.x/viewSize.y;
   float unit=min(viewSize.y,viewSize.x*1.18);
   vec2 plane=p*viewSize/unit;
   float fog=fbm(plane*8.25);
   float grit=field(coord*viewSize);
   float melt=0.;
   float edge=0.;
   if(opening>0.){
    float radius=length(p*vec2(aspect,1.))/length(vec2(aspect,1.)) * 2.;
    float lace=fbm(plane*33.+fog*2.);
    float d=radius+(fog-.5)*.24+(lace-.5)*.135+(grit-.5)*.027;
    float front=mix(-.14,1.28,opening);
    melt=1.-smoothstep(front-.095,front+.095,d);
    edge=exp(-abs(d-front)*38.)*smoothstep(.04,.22,opening);
    if(melt>.999)discard;
   }
   // Frost detail is sampled at the sides only. The central photograph
   // windows and lights always come from the actual 3D composition.
   float x=min(coord.x,1.-coord.x);
   float y=1.-coord.y;
   float portrait=1.-smoothstep(.85,1.5,aspect);
   float edgeScale=clamp(aspect/1.74,.66,1.65);
   float sx=x*edgeScale;
   float rimWidth=mix(.296,.157,portrait);
   float side=1.-smoothstep(.057,rimWidth,sx);
   // Exclude the painted gift boxes and lettering in vertical layouts.
   side*=1.-smoothstep(.133,.183,sx)*smoothstep(.62,.735,y);
   side*=1.-portrait*smoothstep(.043,.072,sx);
   float srcX=coord.x<.5?sx:1.-sx;
   float srcY=y;
   // Repeat just the side crystals, never the snowbank or top border.
   float repeats=step(aspect,1.13);
   if(repeats>.0){
    srcY=y<.3?y*2.:y<.56?1.2-2.*y:.08+(y-.56)*(.92/.44);
   }
   vec3 border=texture2D(ice,vec2(srcX,1.-srcY)).rgb;
   float topY=y*mix(1.,2.25,portrait);
   float bottomY=coord.y*mix(1.,1.8,portrait);
   float bank=1.-smoothstep(.046,.137,bottomY);
   float tip=1.-smoothstep(.015,.12,topY);
   float topX=coord.x;
   if(x>.412)topX=coord.x<.5?.824-coord.x:1.176-coord.x;
   vec3 snowy=texture2D(ice,vec2(coord.x,bottomY)).rgb;
   vec3 fringe=texture2D(ice,vec2(topX,1.-topY)).rgb;
   vec2 star=vec2(p.x*viewSize.x,(y-crown.x)*viewSize.y)/crown.y;
   float hot=1.-smoothstep(38.,75.,length(star));
   float lod=max(.5,log2(unit*.0056)+fog*.6-melt*2.8-hot*1.48);
   vec2 uv=coord+(vec2(fog,field(plane*13.))-.5)*.003;
   vec4 behind=textureLod(tree,uv,lod)*.2;
   for(int i=0;i<8;i++){
    float a=float(i)*.785398;
    behind+=textureLod(tree,uv+vec2(cos(a),sin(a))*unit*.0039/viewSize,lod-.5)*.1;
   }
   vec3 color=vec3(.143,.025,.044)+vec3(.235,.049,.022)*exp(-dot(plane,plane)*3.);
   color+=vec3(.12,.105,.122)*fog;
   color*=1.-.72*behind.a;
   color+=pow(max(behind.rgb,vec3(0.)),vec3(.62))*vec3(1.06,.93,.84);
   color+=vec3(.14,.043,.005)*exp(-length(plane)*3.);
   color+=vec3(.16,.07,.014)*exp(-abs(plane.y+.35)*14.)*exp(-abs(plane.x));
   color+=.034*(grit-.5)+smoothstep(.96,1.,grit)*.075;
   color=mix(color,border,side);
   color=mix(color,fringe,tip*(1.-hot));
   color=mix(color,snowy,bank);
   vec2 beam=abs(star);
   color+=vec3(1.,.81,.33)*exp(-min(beam.x,beam.y)*.7-length(beam)*.039);
   color+=vec3(.93,.52,.15)*edge*(.15+grit*.63);
   gl_FragColor=vec4(color,1.-melt);
  }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),lens);
 quad.frustumCulled=false;
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 function paint(progress){
  u.opening.value=progress;
  renderer.autoClear=progress===0;
  renderer.render(quad,camera);
  renderer.autoClear=true;
 }
 function capture(){
  renderer.getDrawingBufferSize(pixels);
  const floor=document.getElementById('floor'),k=parseFloat(floor.style.getPropertyValue('--scene'));
  const y=innerHeight-parseFloat(floor.style.height)-(307+411)*k;
  u.crown.value.set(y/innerHeight,k*pixels.y/innerHeight);
  tree.setSize(pixels.x,pixels.y);
  scene.render(.8,0,0,tree);
  paint(0);
 }
 return {paint,capture,dispose(){tree.dispose();noise.dispose();frost.dispose();lens.dispose();quad.geometry.dispose()}};
}

function sprite(stops){
 const el=document.createElement('canvas');el.width=el.height=64;
 const ctx=el.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [p,c] of stops)g.addColorStop(p,c);
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return el;
}
function condensation(w,h,scale){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 const random=Math.random;
 for(let i=0;i<Math.min(3600,w*h*.003);i++){
  const x=random()*w,y=random()*h;
  if(Math.abs(x/w-.5)<.13+.19*y/h && random()<.93)continue;
  const r=scale*(.34+3*random()**9),b=r*(1.05+random()*.7);
  ctx.fillStyle='rgba(255,243,230,'+(.07+.24*random())+')';
  if(r<1){ctx.fillRect(x,y,r,r);continue}
  const grad=ctx.createLinearGradient(x,y-b,x,y+b);
  grad.addColorStop(0,'#38101a92');grad.addColorStop(.75,'#08010c41');
  grad.addColorStop(1,'#fff4e5c4');ctx.fillStyle=grad;
  ctx.beginPath();ctx.ellipse(x,y,r,b,.1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff8db88';ctx.fillRect(x-r*.62,y-b*.53,r*.45,r*.33);
  if(r>2.1 && random()<.29){
   const length=scale*(9+random()*62),trail=ctx.createLinearGradient(x,y-length,x,y);
   trail.addColorStop(0,'#29020900');trail.addColorStop(1,'#25040e44');
   ctx.fillStyle=trail;ctx.fillRect(x-r*.58,y-length,r*1.16,length-b);
  }
 }
 if(w/h<=1.3){
  const label=document.getElementById('signature'),rect=label.getBoundingClientRect();
  ctx.globalAlpha=.46;ctx.drawImage(label,rect.x,rect.y,rect.width,rect.height);
 }
 return canvas;
}
function atmosphere(layer){
 const ctx=layer.getContext('2d');
 const dot=sprite([[0,'#fffffff7'],[.35,'#edf6ffcf'],[1,'#d9e5ff00']]);
 const light=sprite([[0,'#fff5b1'],[.15,'#ffcc62d0'],[.41,'#ff8c384d'],[1,'#ff793000']]);
 const orb=sprite([[0,'#ffb25285'],[.62,'#ffa526a4'],[.8,'#ffd687bd'],[1,'#ffb83f00']]);
 const rnd=Math.random,sin=Math.sin,cos=Math.cos,tau=2*Math.PI;
 const flakes=Array.from({length:175},()=>({x:rnd(),y:rnd(),v:.6+rnd(),z:.16+rnd()**3,phase:rnd()*tau}));
 const bulbs=Array.from({length:198},(_,i)=>{
  const y=Math.sqrt(rnd());
  return {x:(rnd()-.5)*y*678,y:y*673-369,phase:i*2.4,r:3+rnd()**3*13};
 });
 const dust=Array.from({length:195},()=>({angle:rnd()*tau,speed:.37+rnd()*.85,offset:rnd()-.5,size:rnd(),delay:rnd()*.2}));
 let w,h,unit,scale,center,dpr,drops;
 function resize(){
  w=innerWidth;h=innerHeight;unit=Math.min(w*1.17,h);
  dpr=Math.min(2,devicePixelRatio,2300/w);
  layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const floor=document.getElementById('floor');
  scale=parseFloat(floor.style.getPropertyValue('--scene'));
  center=h-parseFloat(floor.style.height)-307*scale;
  drops=condensation(w,h,Math.max(.62,unit/940));
 }
 function stamp(pic,x,y,r,alpha){
  ctx.globalAlpha=clamp(alpha);ctx.drawImage(pic,x-r,y-r,r*2,r*2)
 }
 function paint(t,progress,melt){
  ctx.clearRect(0,0,w,h);
  const fade=1-clamp(progress*1.64);
  if(fade>0){ctx.globalAlpha=fade;ctx.drawImage(drops,0,0)}
  ctx.globalCompositeOperation='lighter';
  if(fade>0){
   for(const b of bulbs){
    const flicker=.5+.5*sin(t*(.85+b.r*.067)+b.phase);
    const x=w*.5+b.x*scale,y=center+b.y*scale;
    stamp(orb,x,y,b.r*scale,fade*(.115+.38*flicker));
    if(b.r>10)stamp(light,x,y,b.r*scale*2.6,fade*flicker*.28);
   }
   stamp(light,w*.5,center-415*scale,scale*75,(.62+.18*sin(t*2.4))*fade);
   stamp(light,w*.5,h*.5,unit*.39,fade*.077);
   for(const f of flakes){
    const depth=f.z,dist=(t*f.v*(.025+.055*depth)+f.y)%1;
    const x=(w+80)*f.x-40+unit*(.022*sin(f.phase+t*.6)+.036*sin(f.phase*3+dist*3.2));
    const y=dist*(h+60)-30;
    const r=(.75+Math.pow(depth,2.6)*6.8)*Math.max(.72,unit/900);
    stamp(dot,x,y,r,fade*(.32+.19*cos(t+f.phase)+.12*depth)*Math.min(1,(Math.abs(y-h/2)+4)/(unit*.07)));
   }
  }
  if(progress>0 && progress<1){
   const radius=Math.hypot(w,h)*.5;
   const pulse=Math.sin(Math.PI*clamp(progress*2.4));
   stamp(light,w/2,h/2,unit*(.19+.65*progress),.64*pulse);
   for(const p of dust){
    const age=clamp((progress-p.delay)*1.25);
    if(age<=0 || age>=1)continue;
    const r=radius*(melt*1.27-.14+p.offset*.245);
    const a=p.angle+.085*sin(p.angle*5)*age;
    const x=w/2+cos(a)*r,y=h/2+sin(a)*r+age*age*24;
    stamp(p.size>.28?light:dot,x,y,1+p.size*unit*.007,Math.sin(Math.PI*age)*p.speed);
   }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 }
 return {resize,paint};
}

export function playOpening(scene,art,reveal,done){
 const sheet=document.getElementById('welcome'),button=document.getElementById('receive');
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const pane=glass(scene,art),air=atmosphere(document.getElementById('snow'));
 let start=null,raf=0,previous=-Infinity;
 // Keep the original melt speed but end as the last visible frost clears.
 const duration=1640;
 function resize(){
  pane.capture();air.resize();air.paint(performance.now()/1000,0,0)
 }
 function finish(){
  cancelAnimationFrame(raf);
  removeEventListener('resize',resize);
  removeEventListener('keydown',key);
  pane.dispose();
  sheet.remove();
  done();
 }
 function tick(time){
  raf=requestAnimationFrame(tick);
  if(start===null && time-previous<30)return;
  previous=time;
  const ms=start===null?0:Math.max(0,time-start);
  if(ms>=duration){finish();return}
  const v=clamp((ms-160)/1760),melt=v*v*(3-2*v);
  if(melt>0){
   // Draw the moving tree first. The remaining glass is only an overlay.
   const ui=clamp((ms-1100)/400);
   reveal(Math.max(0,ms-780)/1000,ui*ui*(3-2*ui),time);
   pane.paint(melt);
  }
  air.paint(time/1000,ms/duration,melt);
 }
 function open(){
  if(start!==null)return;
  start=performance.now();button.disabled=true;sheet.classList.add('opening');
  if(quiet)finish();
 }
 function key(e){
  if(e.repeat||![' ','Enter'].includes(e.key))return;
  e.preventDefault();open()
 }
 paintButton(art,button);resize();
 sheet.classList.remove('loading');button.disabled=false;
 button.addEventListener('click',open);
 addEventListener('keydown',key);
 addEventListener('resize',resize);
 if(!quiet)raf=requestAnimationFrame(tick);
}
