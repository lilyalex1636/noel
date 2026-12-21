import * as T from 'three';

// Screen-space fireworks behind the tree. Trail samples share each spark's
// ballistic path, so the motion stays smooth at different display rates.
const vertexShader=`
uniform vec2 viewport,origin;
uniform float radius,age,opacity;
uniform vec3 tint;
attribute vec4 spark;
varying vec4 light;
void main(){
 float lag=spark.x, seed=spark.y, life=spark.z, kind=spark.w;
 float t=age-lag;
 vec2 p=origin;
 float size=0., strength=0.;
 vec3 hue=mix(tint,vec3(1.,.87,.57),seed*seed);
 if(kind<1.5 && t>=0. && t<life){
  float r=1.11*(1.-exp(-2.15*t));
  float gravity=.18*t*t;
  p+=radius*(position.xy*r+vec2(.029*t*t,gravity)-position.xy*lag*.065);
  float fade=1.-smoothstep(.48*life,life,t);
  float twinkle=.5+.5*sin(seed*272.+t*(13.+seed*23.));
  float tail=exp(-4.8*lag);
  if(kind<.5){
   size=(7.7+5.6*seed)*position.z;
   strength=(.58+.61*twinkle)*fade;
   hue=mix(hue,vec3(1.,.91,.72),.36);
  }else{
   size=(4.2+seed*3.1)*position.z;
   strength=(.41+.43*twinkle)*tail*fade*smoothstep(.02,.26,t);
   hue*=vec3(1.,.75,.55);
  }
  strength*=smoothstep(.0,.075,t);
 }else if(kind==2. && t<0. && t>-.83){
  float h=-t/.83;
  p+=radius*vec2((origin.x>.5*viewport.x?-1.:1.)*.36*h+position.x*lag,1.5*h+.59*h*h);
  size=lag==0.?14.:6.5;
  strength=(lag==0.?1.1:1.2*exp(-14.*lag))*(1.-smoothstep(.40,.83,-t));
  hue=vec3(1.,.67,.27);
 }else if(kind==3. && age>=0.){
  float f=exp(-age*4.5);
  size=position.x;
  strength=position.y*f;
  hue=vec3(1.,.62,.27);
 }
 float unit=clamp(radius/138.,.56,2.2);
 gl_Position=vec4(2.*p.x/viewport.x-1.,1.-2.*p.y/viewport.y,.9999,1.);
 gl_PointSize=max(1.,size*unit);
 light=vec4(hue,strength*opacity);
 if(strength<.002)gl_Position.x=3.;
}`;
const fragmentShader=`
varying vec4 light;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 float d=dot(q,q);
 gl_FragColor=vec4(light.rgb,light.a*(.23*exp(-4.*d)+1.46*exp(-31.*d)));
}`;

function particles(seed,count){
 const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const pos=[],data=[];
 function add(x,y,z,lag,id,life,kind){
  pos.push(x,y,z);data.push(lag,id,life,kind);
 }
 for(let i=0;i<count;i++){
  const angle=(i+random()*1.22)*2*Math.PI/count;
  const r=i%3===0 ? .26+random()*.53 : .78+random()*.26;
  const x=r*Math.cos(angle),y=r*Math.sin(angle);
  const id=random(),life=1.47+random()*.79,scale=.76+random()*.44;
  add(x,y,scale,0,id,life,0);
  for(let k=1;k<=28;k++){
   const lag=(k-.5+random())*.015;
   const drift=.085*lag;
   add(x+(random()-.5)*drift,y+(random()-.5)*drift,scale,lag,id,life,1);
  }
 }
 for(let i=0;i<=66;i++)add((random()-.5)*.30,0,1,i*.004,1,1,2);
 add(193,.48,0,0,1,1,3);
 add(32,.9,0,0,1,1,3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('spark',new T.Float32BufferAttribute(data,4));
 return geo;
}

// Time of bloom, landscape x/y, portrait x/y, relative radius, colour.
const cues=[
 [ .88,.873,.233,.845,.323,.82,0],
 [1.59,.844,.559,.890,.455,.58,1],
 [3.12,.145,.675,.166,.354,.81,0],
 [5.63,.837,.369,.854,.304,.91,1],
 [6.08,.707,.217,.713,.255,.61,0],
 [8.17,.144,.67,.165,.314,.79,2],
 [8.92,.331,.155,.228,.319,.52,0],
 [10.95,.873,.251,.826,.308,.92,2],
 [12.92,.169,.677,.154,.352,.87,1],
 [13.55,.883,.517,.851,.412,.65,0]
];
const period=15.9;
const colours=[[1,.62,.23],[1,.24,.21],[1,.75,.44]];

export function makeFireworks(stage,renderer){
 const viewport=new T.Vector2();
 const shells=cues.map(([at,x,y,px,py,scale,shade],i)=>{
  const uniforms={viewport:{value:viewport},origin:{value:new T.Vector2()},radius:{value:1},
   age:{value:0},opacity:{value:0},tint:{value:new T.Vector3(...colours[shade])}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const points=new T.Points(particles(34+i,Math.round(116*scale)),material);
  points.frustumCulled=false;points.visible=false;points.renderOrder=-4;
  stage.add(points);
  return {points,uniforms,at,x,y,px,py,scale};
 });
 let clock=0;
 return function update(dt,m,enabled){
  if(!enabled||m>=.1)clock=0;
  else if(m===0)clock+=dt;
  renderer.getDrawingBufferSize(viewport);
  const {x:w,y:h}=viewport,narrow=w/h<1.3;
  const base=narrow?Math.min(.167*w,.104*h):Math.min(.126*w,.19*h);
  for(const {points,uniforms:u,at,x,y,px,py,scale} of shells){
   const age=(clock+period+1-at)%period-1;
   points.visible=clock>0&&age>-.83&&age<2.28;
   if(!points.visible)continue;
   u.radius.value=base*scale;
   u.origin.value.set((narrow?px:x)*w,(narrow?py:y)*h);
   u.age.value=age;
   u.opacity.value=.58*(1-T.MathUtils.smoothstep(m,0,.1));
  }
 };
}
