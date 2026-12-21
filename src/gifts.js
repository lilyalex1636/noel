import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Static stage props share a single baked mesh. The ribbons are curved, double-sided
// strips, with highlights baked in stage space rather than a set of flat decals.
export function makeGifts(stage){
 const parts=[];
 const vec=(...p)=>new T.Vector3(...p);
 const key=vec(.53,.77,.44).normalize(),rim=vec(-.85,.45,-.3).normalize();
 const gold=0xffb251,wine=0xa30a1a;
 function packageAt(x,z,width,height,wrap,ribbon,yaw){
  const depth=width*.77;
  const transform=new T.Matrix4().makeRotationY(yaw);
  transform.setPosition(x,-329,z);
  const sun=key.clone();sun.x*=Math.sign(-x);
  const half=sun.clone().add(vec(-x/3300,.03,1)).normalize();
  function add(geo,col,silk=false,loop=false){
   const g=geo.index?geo.toNonIndexed():geo;
   // Local coordinates keep the silk highlight and lid shadow attached to each parcel.
   const local=g.attributes.position.array.slice();
   const attr=new Float32Array(g.attributes.position.count*4);
   for(let i=0;i<g.attributes.position.count;i++){
    attr[4*i]=local[3*i]/width;
    attr[4*i+1]=local[3*i+1]/height;
    attr[4*i+2]=local[3*i+2]/depth;
    attr[4*i+3]=loop?2:silk?1:0;
   }
   g.setAttribute('parcel',new T.BufferAttribute(attr,4));
   g.applyMatrix4(transform);
   const {normal,position}=g.attributes,colors=new Float32Array(position.count*3);
   const p=vec(),n=vec(),tone=new T.Color(col);
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
    if(loop&&n.z<0)n.negate();
    const light=Math.max(0,n.dot(sun)),edge=Math.max(0,n.dot(rim));
    const h=(p.y+329)/height;
    const sheen=Math.pow(Math.max(0,n.dot(half)),silk?16:42);
    const fall=.36+.64*T.MathUtils.smoothstep(h,0,1);
    const diffuse=(.145+.92*light+.31*edge)*(silk?1.16:.89)*fall;
    const shine=(silk?.85:.075)*(sheen+.43*edge**4);
    colors[3*i]=tone.r*diffuse+shine;
    colors[3*i+1]=tone.g*diffuse+.77*shine;
    colors[3*i+2]=tone.b*diffuse+.42*shine;
   }
   g.setAttribute('color',new T.BufferAttribute(colors,3));g.deleteAttribute('uv');g.deleteAttribute('normal');
   parts.push(g)
  }
  function box(w,h,d,y,col,silk=false,fillet=.95){
   add(new RoundedBoxGeometry(w,h,d,2,fillet).translate(0,y,0),col,silk)
  }
  const lid=height*.205,band=width*.158;
  box(width*.966,height-lid,depth*.966,(height-lid)*.5,wrap);
  box(width*.98,1.25,depth*.98,height-lid-.5,0x260700);
  box(width,lid,depth,height-lid/2,wrap);
  // Cross-wrap around both axes. Let the silk follow the lip of the lid.
  for(const [w,h,d,y] of [[width*.966,height-lid,depth*.966,(height-lid)*.5],[width,lid,depth,height-lid/2]]){
   box(band,h+.75,d+1.4,y,ribbon,true,1.25);
   box(w+1.4,h+1.25,band,y,ribbon,true,1.25)
  }
  const top=height+1;
  for(const sign of [-1,1]){
   const path=new T.CatmullRomCurve3([
    [0,.04,.03],[.11,.13,0],[.23,.195,-.025],[.31,.173,-.02],
    [.35,.105,0],[.3,.05,.018],[.18,.03,.032],[.01,.035,.064]
   ].map(([a,b,c])=>vec(a*sign,b*(sign===1?1.08:.94),c)),false,'catmullrom',.62);
   const coords=[],indices=[];
   for(let u=0;u<=44;u++){
    const f=u/44,p=path.getPoint(f),tan=path.getTangent(f);
    const normal=vec(-tan.y*sign,tan.x*sign,0).normalize();
    const twist=.35+.67*Math.sin(f*Math.PI*2);
    const axis=vec(0,0,Math.cos(twist)).addScaledVector(normal,Math.sin(twist));
    for(let j=0;j<=8;j++){
     const v=j/4-1;
     const q=p.clone().addScaledVector(axis,v*(.041+.048*Math.sin(f*Math.PI)))
      .addScaledVector(normal,(1-v*v)*.013);
     coords.push(q.x*width,top+q.y*width,q.z*width);
     const i=u*9+j;if(u&&j)indices.push(i-10,i-9,i,i-10,i,i-1)
    }
   }
   const strip=new T.BufferGeometry();
   strip.setAttribute('position',new T.Float32BufferAttribute(coords,3));strip.setIndex(indices);strip.computeVertexNormals();
   add(strip,ribbon,true,true);
  }
  box(.153*width,.123*width,.19*width,top+width*.065,ribbon,true,.045*width);
 }
 // Group the boxes asymmetrically and give the front row a little more depth.
 packageAt(-416,20,95,91,0x830714,gold,-.24);
 packageAt(-457,133,61,48,0xffdfae,wine,.21);
 packageAt(-375,126,56,44,0x123d1c,gold,-.27);
 packageAt(390,32,81,77,0xffddaa,wine,.25);
 packageAt(447,134,65,52,0x9e091c,gold,-.24);
 const geo=mergeGeometries(parts);
 const surface=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true});
 surface.onBeforeCompile=program=>{
  program.vertexShader='attribute vec4 parcel; varying vec4 vParcel;\n'+
   program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvParcel=parcel;');
  program.fragmentShader='varying vec4 vParcel;\n'+program.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 p=vParcel.xyz;
   float height=p.y;
   float lidShadow=(1.-smoothstep(.69,.794,height)*.59*(1.-step(.795,height)));
   float fold=exp(-pow(abs(height-.84)*5.,2.));
   float d=abs(p.x);
   float light=.88-.48*smoothstep(.26,.51,d)+.17*height;
   float glint=0.;
   if(vParcel.w>.5){
    float q=min(abs(p.z),d)*12.7;
    if(vParcel.w>1.5 || height>1.01){
     float b=sin(23.*p.x+6.*p.y+.72);
     light=.43+.74*abs(b);
     glint=.68*pow(abs(b),11.)+.8*smoothstep(1.18,1.23,height);
    }else{
     light=.54+.76*pow(q,2.)+.33*fold;
     glint=.77*pow(q,14.)+.17*pow(.5+.5*cos(9.*p.y),5.);
    }
   }else{
    light*=1.-.45*(1.-smoothstep(.081,.14,d));
    light*=1.-.18*smoothstep(.47,.49,abs(p.x));
    glint=.14*smoothstep(.964,1.,height);
   }
   vec3 spec=mix(vec3(1.,.42,.18),vec3(1.,.86,.55),smoothstep(.04,.26,diffuseColor.g));
   diffuseColor.rgb=lidShadow*(diffuseColor.rgb*light + glint*spec*(.035+diffuseColor.r*.77));
  `);
 };
 const presents=new T.Mesh(geo,surface);
 stage.add(presents);
 const reflection=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}));
 reflection.scale.y=-.41;reflection.position.y=-329*1.41;
 reflection.material.onBeforeCompile=program=>{
  program.vertexShader='varying float strength;\n'+program.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   strength=pow(1.-smoothstep(-330.,-218.,position.y),2.);
   transformed.x+=sin(position.y*.4)*2.;
  `);
  program.fragmentShader='varying float strength;\n'+program.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=strength;');
 };
 stage.add(reflection);
 // A feathered grounding shadow beneath each group.
 const shade=document.createElement('canvas');shade.width=256;shade.height=64;
 const ctx=shade.getContext('2d');ctx.scale(4,1);
 const grad=ctx.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'#070001');grad.addColorStop(.6,'#100001c8');grad.addColorStop(1,'#12000100');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
 for(const x of [-406,410]){
  const mesh=new T.Mesh(new T.PlaneGeometry(250,19),shadow);
  mesh.position.set(x,-330,65);stage.add(mesh)
 }
 return m=>{
  const opacity=1-T.MathUtils.smoothstep(m,.03,.55);
  presents.visible=reflection.visible=shadow.visible=opacity>0;
  surface.opacity=opacity;shadow.opacity=.92*opacity;reflection.material.opacity=.12*opacity;
  surface.depthWrite=opacity>.98;
 };
}
