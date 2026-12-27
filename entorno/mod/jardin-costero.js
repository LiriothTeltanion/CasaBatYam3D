// Curved, folded leaves and trumpet flowers. The whole garden,
// including the four market pots, shares one draw and the park's vein atlas.
import {Malla,azar,lin,material} from './comun.js';
import {nervios} from './floracion.js';
import {altura} from './terreno.js';

export function jardinCostero({T,U,poner,tirar,calidad},pots){
 const simple=calidad==='baja',fine=calidad==='ultra',g=new Malla(),rng=azar(7412);
 const {cos,sin,PI}=Math,TAU=2*PI;
 const paint=(color,f)=>lin(color).map(v=>v*f);
 const green=[.64,1,0,0],petal=[.54,2,0,0];
 const leaves=simple?11:fine?26:19,steps=simple?4:fine?11:8;
 // Two strips meet in a crease. Each blade has its own arch, curl and twist.
 for(let i=0;i<leaves;i++){
  const a=i*2.39996,inner=i/leaves,spread=.59-.41*inner+.07*rng(),height=.54+.57*inner+rng()*.089;
  const w=rng.entre(.054,.113),wilt=.39-.22*inner,twist=(rng()-.5)*1.7;
  const base=g.nv,tone=rng.de([0x398050,0x74a345,0x3c854c,0x287860,0x53862c,0x2e7040]);
  for(let k=0;k<=steps;k++){
   const t=k/steps,phi=a+twist*t,r=.022+spread*t**1.22,h=height*t-wilt*t**3;
   const width=Math.max(.001,w*Math.pow(Math.max(0,sin(Math.PI*t**1.27)),.76)*(.7+.49*t));
   const rise=height-3*wilt*t*t,rad=1.22*spread*Math.pow(t,.22);
   for(const side of [-1,0,1]){
    const x=r*cos(a)+side*width*sin(phi),z=r*sin(a)-side*width*cos(phi);
    const y=h+Math.abs(side)*width*(.22+.14*t)+side*.013*sin(a+t*7)*t;
    const nx=-rise*cos(a)-side*.26*sin(phi),nz=-rise*sin(a)+side*.26*cos(phi);
    const l=Math.hypot(nx,rad,nz)||1;
    g.v(x,y,z,nx/l,rad/l,nz/l,paint(tone,.52+.63*t),side,t,.53+.47*t,green);
   }
   if(k<steps){
    const d=base+k*3;
    for(const j of [d,d+1])g.q(j,j+3,j+4,j+1);
   }
  }
 }
 const buds=simple?3:6;
 for(let i=0;i<buds;i++){
  const a=i*2.39996+.6,rad=.26+.08*sin(i*8),x=rad*cos(a),z=rad*sin(a);
  const y=.83+.15*cos(i*5),k=rng.entre(.74,1.12),base=[x,y,z];
  g.tubo([[0,0,0],[x*.35,y*.52,z*.35],base],[.011,.009,.007],simple?4:6,lin(0x668736));
  // A slightly upward-facing blossom, with rippled lips and short stamens.
  const point=(d,u,v)=>[x+(d*.77-v*.64)*cos(a)-u*sin(a),y+d*.64+v*.77,z+(d*.77-v*.64)*sin(a)+u*cos(a)];
  for(let j=0;j<5;j++){
   const angle=j*TAU/5,baseVertex=g.nv,bands=simple?2:fine?8:6;
   for(let h=0;h<=bands;h++){
    const t=h/bands,r=k*(.006+t*.105)*(1-.045*t);
    for(const l of [-1,0,1]){
     const p=angle+l*(.67+.16*sin(t*3.05)-.23*t**6);
     const d=k*(.059*sin(t*2.5)+.033*t+.018*Math.abs(l)*t+.009*sin(p*7.+a)*t*t);
     const [X,Y,Z]=point(d,r*cos(p)*(1-.15*t*Math.abs(l)),r*sin(p)*(1-.15*t*Math.abs(l))),u=.9-t*.50;
     g.v(X,Y,Z,.77*cos(a)*u-.4*cos(p)*sin(a),.64+sin(p)*.22,.77*sin(a)*u+.4*cos(p)*cos(a),[.44+.56*t,.16+.84*t,.12+.88*t],l,t,.7+.3*t,petal);
    }
    if(h<bands){
     const d=baseVertex+3*h;
     for(const index of [d,d+1])g.q(index,index+1,index+4,index+3);
    }
   }
  }
  g.tubo([base,point(.094,0,0),point(.125,0,.009)],[.011,.005,.004],5,lin(0xffba36));
  if(!simple)for(let st=0;st<6;st++){
   const u=.014*cos(st*TAU/6),v=.014*sin(st*TAU/6);
   g.tubo([point(.08,0,0),point(.11,u,v),point(.119,u,v)],[.0017,.0047,.003],3,lin(0xffcb5e));
  }
  g.tubo([point(.117,0,.006),point(.13,0,.011),point(.14,0,.012)],[.008,.016,.004],6,lin(0xffdf58),{cierra:true});
 }
 const places=pots.slice();
 // Keep the paved route clear. Smaller plantings break up the lavender
 // by the gate, then frame the benches, path and stalls on the park side.
 const add=(x,y,z,s,ry,c)=>places.push({x,y,z,s,ry,c});
 const border=[0xff5757,0xffbc63,0xff858a,0xffebe4,0xed3975];
 for(const [a,b] of [[-9.3,-.76],[1.32,4.85]]){
  for(let x=a+.14;x<b;x+=simple?1.67:1.02){
   add(x,-.061,9.03,.43+rng()*.13,rng()*TAU,rng.de(border));
  }
 }
 for(const x of [-20,-12,-4,4,11,19]){
  const p=46+7*sin(x*.085);
  for(const s of [-1,1]){
   const z=p+s*2.45;
   add(x,altura(x,z)-.04,z,.72+rng()*.36,rng()*TAU,rng.de(border));
   if(!simple)add(x+.52,altura(x+.52,z)-.04,z,.58,rng()*TAU,rng.de(border));
  }
 }
 for(const x of [-10,-8,-6,-4,-2,0,2]){
  const z=63.71;
  if(Math.abs(x+3.5)<2.3||Math.abs(x-1)<.4)continue;
  add(x,altura(x,z)-.04,z,.65,rng()*TAU,rng.de(border));
 }
 const shader=material(T,U,{nombre:'coastal-garden',lado:T.DoubleSide,
  declF:'uniform sampler2D uNervio;',uniformes:nervios(T,U,calidad,tirar),
  decl:'varying vec4 vColor; varying vec2 vLeaf; varying float vLayer;',
  declV:'attribute vec4 aColor,aMat; attribute vec3 aFlor;',
  antes:'vLeaf=uv; vLayer=aMat.y; vColor=vec4(aColor.rgb*aColor.rgb,aColor.a); if(aMat.y>1.5)vColor.rgb*=aFlor;',
  mover:`
   vec3 root=M[3].xyz;
   float breeze=sin(uTiempo*1.91+root.x*.84+root.z*.41)+.43*sin(uTiempo*3.03+root.z*.88);
   W.xz+=uViento.xy*uViento.z*.064*position.y*position.y*breeze;
  `,
  cuerpo:`
   // All detail follows the blade's UV coordinates. Fade narrow ribs
   // before they become smaller than a pixel and start shimmering.
   vec3 alb=vColor.rgb; float s=abs(vLeaf.x), t=vLeaf.y;
   float nearLeaf=1.-smoothstep(.033,.15,fwidth(t));
   vec3 grain=texture2D(uNervio,vec2(.5+.5*vLeaf.x,vLeaf.y)).rgb;
   if(vLayer>.5)alb*=.81+.65*(vLayer>1.5?grain.g:grain.r)+.29*grain.b;
   if(vLayer>.5&&vLayer<1.5){
    float midrib=1.-smoothstep(.015,.058,s);
    float edge=smoothstep(.83,1.,s);
    float veins=sin(130.*(t-s*.135+.035*s*s));
    alb*=1.+.24*edge+.46*midrib+nearLeaf*(.061*veins+.032*sin(99.*s));
    alb+=vec3(.055,.04,.006)*midrib;
   }
   if(vLayer>1.5)alb*=1.+(.105*cos(s*15.)+.05*cos(s*38.))*nearLeaf;
   if(!gl_FrontFacing)N=-N;
   float shade=min(sombraCasa(),sombraLejana(vP,N));
   col=iluminar(alb,N,V,vP,.61-uHumedad*.17,.031,vColor.a,.47,shade)+luzCasa(alb,N);
   col+=alb*.068;
  `});
 const geo=g.geometria(T),mesh=new T.InstancedMesh(geo,shader,places.length),obj=new T.Object3D();
 const colors=new Float32Array(places.length*3);
 places.forEach(({x,y,z,s,ry,c},i)=>{
  obj.position.set(x,y,z);obj.rotation.y=ry;obj.scale.setScalar(s);obj.updateMatrix();
  mesh.setMatrixAt(i,obj.matrix);colors.set(lin(c),i*3);
 });
 geo.setAttribute('aFlor',new T.InstancedBufferAttribute(colors,3));
 mesh.name='Coastal garden';mesh.receiveShadow=true;poner(mesh);tirar.push(shader);
 return {plantas:places.length,hojas:places.length*leaves,flores:places.length*buds};
}
