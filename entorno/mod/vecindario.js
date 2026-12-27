// Animated household groups. The world clock selects routines, elapsed time
// animates movement. With reduced motion, the same keyframe can still change hour.
import { habitantes } from './balcones.js';
import { azar, lin, Malla } from './comun.js';
import { altura } from './terreno.js';
import { vestir, materialPaseantes } from './paseantes.js';
import { persona, perro, Figura } from './vida.js';
import { crearCoches, elegirColor } from './coches.js';
import { companion, bird, hoopoe, materialFauna } from './fauna.js';

const {PI,sin,cos}=Math;
const park=x=>46+7*sin(.085*x);
const day=[6,22],school=[8,19.5],senior=[6.5,20],night=[18,5.5],all=[0,24];
const during=(h,[a,b])=>b>a?h>=a&&h<b:h>=a||h<b;
function flock(ctx,mat){
 const {T,poner}=ctx,low=ctx.calidad==='baja',sea=low?8:22,n=sea+(low?5:16);
 const geo=bird(Figura,false,low).cierra(T);
 const wing=new Float32Array(n*4);
 for(let j=0;j<n;j++)wing.set([6.4+(j%5)*.31,1.72*j,0,0],4*j);
 geo.setAttribute('aAnda',new T.InstancedBufferAttribute(wing,4));
 geo.setAttribute('aTinte',new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3));
 const m=new T.InstancedMesh(geo,mat,n);m.name='Gulls over the marina';m.frustumCulled=false;poner(m);
 const o=new T.Object3D();
 return (t,h)=>{
  m.count=during(h,[5.25,19.15])?n:during(h,[19.15,20])?3:0;
  for(let i=0;i<m.count;i++){
   if(i>=sea){
     // Two flocks take different elliptical paths over the park, clear of roofs.
     const k=i-sea,p=t*.235+Math.floor(k/8)*2.94+(k%8)*.088,rx=13.7+(k%3)*1.04,rz=11.4+(k%5)*.81;
     o.position.set(-2+rx*cos(p),9.1+(k%3)*.67+sin(3*p+k*.2)*.49,48+rz*sin(p));
     o.rotation.set(.045*sin(p),Math.atan2(-rz*cos(p),-rx*sin(p)),-.17-.09*sin(2*p));
     o.scale.setScalar(.70+.096*(k%3));o.updateMatrix();m.setMatrixAt(i,o.matrix);continue;
   }
   const p=t*.204+i*.81,r=11+(i%7)*2.24;
   o.position.set(7+r*cos(p),-.8+i%5*1.24+1.05*sin(2*p),-123+r*sin(p));
   o.rotation.set(0,-p-PI/2,-.08*cos(2*p));o.scale.setScalar(.72+.141*(i%3));o.updateMatrix();m.setMatrixAt(i,o.matrix);
  }m.instanceMatrix.needsUpdate=true;return m.count;
 };
}
function traffic(ctx){
 const {T,poner,solidoI}=ctx,n=ctx.calidad==='baja'?8:16,r=azar(912),meshes=[],o=new T.Object3D();
 const list=Array.from({length:n},()=>({tipo:'compacto',x:0,y:-.58,z:16,ry:0,...elegirColor(r)}));
 // Reuse the local automotive finish and contact shadows. Transforms move
 // in lockstep. A moving object must never enter the baked shadow scene.
 crearCoches({...ctx,ultra:false,poner:m=>{m.name='Traffic · '+m.name;meshes.push(m);return poner(m)}},list);
 const lights=new Malla();
 for(const s of [-1,1]){
  lights.caja(-2.074,.718,.54*s,.055,.084,.255,lin(0xffecbf),{m:[.31,1.46,0,-1]});
  lights.caja(2.093,.885,.54*s,.047,.09,.248,lin(0xff2b16),{m:[.29,1.35,0,-1]});
 }
 const g=lights.geometria(T);g.setAttribute('aTinte',new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3));
 const m=new T.InstancedMesh(g,solidoI,n);m.name='Traffic · lights';m.frustumCulled=false;meshes.push(m);poner(m);
 const lanes=[15.78,18.56,-13.9,-17.25];
 return (t,h)=>{
  const active=h<5?2:h<6||h>=23?4:h<7||h>=21?Math.min(8,n):h<10||h>=15&&h<19?n:Math.floor(n*.75);
  for(let i=0;i<active;i++){
   const lane=i%4,sgn=lane%2?-1:1,offset=[8,29,14,51][lane],v=[9,8.1,10,9.6][lane];
   const x=((t*v+Math.floor(i/4)*47+offset+94)%188-94)*sgn;
   o.position.set(x,-.58,lanes[lane]);o.rotation.set(0,sgn>0?PI:0,0);o.updateMatrix();
   for(const mesh of meshes)mesh.setMatrixAt(i,o.matrix);
  }
  for(const mesh of meshes){mesh.count=active;mesh.instanceMatrix.needsUpdate=true}
  return active;
 };
}
export function crearVecindario(ctx){
 const {T,U,poner,tirar,calidad}=ctx,low=calidad==='baja',animales=materialFauna(T,U),animateBirds=flock(ctx,animales),drive=traffic(ctx);
 const mat=materialPaseantes(T,U),groups=[],r=azar(4321),o=new T.Object3D();tirar.push(mat,animales);
 const still=(x,z,yaw,when,c,size=1,y=altura(x,z))=>({at:()=>[x,y,z,yaw],when,c,size,fixed:true});
 const walk=(a,b,z,v,offset,when,c,size=1)=>({when,c,size,speed:v,at:t=>{
   const width=b-a,p=(t*v+offset)%(2*width),x=a+Math.min(p,2*width-p),f=typeof z==='function'?z:()=>z,y=f(x);
   // Ease through a half-turn instead of reversing instantly in one frame.
   const progress=Math.min(1,(p%width)/(v*.69));
   const yaw=(p>width?PI:0)-PI*(1-progress*progress*(3-2*progress))-Math.atan2(f(x+.25)-f(x-.25),.5);
   return [x,altura(x,y),y,yaw];
 }});
 function group(name,f,items,animal=false){
   const g=f.cierra(T),mesh=new T.InstancedMesh(g,animal?animales:mat,items.length),tints=new T.InstancedBufferAttribute(new Float32Array(items.length*3),3),stride=new T.InstancedBufferAttribute(new Float32Array(items.length*4),4);
   g.setAttribute('aTinte',tints);g.setAttribute('aAnda',stride);mesh.name=name;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;poner(mesh);groups.push({name,mesh,tints,stride,items});
   for(const item of items){item.phase=r()*PI*2;item.rgb=lin(item.c)}
 }
 function human(name,options,list,child=false){
  const outfit={piel:'#b9805a',pelo:'#34241e',fino:!low,...options};
  const f=vestir(persona(outfit),outfit,low);
  if(child)for(let i=0;i<f.p.length;i+=3){
   const y=f.p[i+1];if(y<1.5||f.a[4*(i/3)+3]<-2.5)continue;
   if(f.a[4*(i/3)+3]<-1.5)f.b[2*(i/3)+1]=1.5+(f.b[2*(i/3)+1]-1.5)*1.19;
   f.p[i]*=1.28;f.p[i+2]*=1.28;f.p[i+1]=1.5+(y-1.5)*1.19;
  }
  group(name,f,list);
 }
 human('Couples · walkers',{largoPelo:.185,ropa:'vestido',bolso:true},[
  walk(-23,23,x=>park(x)-.38,1.16,31,day,0x2e8586,.965),
  walk(-40,15,-26.35,1.12,37,[5.5,23.5],0xdf6647,.968),
  still(-16,36.2,1.25,school,0x2b7180,.95),
  still(1.73,74,PI/2,[6,20],0xe9be75,.96,-.38),
  walk(-9,3,67,1.04,5,[8,21],0xd66542,.94)
 ]);
 human('Couples · companions',{piel:'#875635',pierna:'#475971'},[
  walk(-23,23,x=>park(x)+.34,1.16,31.13,day,0xf3d7ae,1.06),
  walk(-40,15,-27.12,1.12,37.09,[5.5,23.5],0x325264,1.02),
  still(-5.9,74,PI/2,[6,23],0x68b1b1,1.01,-.38),
  walk(-21,17,-25.37,.93,23,night,0xded8c1,1.04)
 ]);
 human('Older neighbours',{piel:'#dda985',pelo:'#d1cfc6',pierna:'#705e51'},[
  walk(-21,23,x=>park(x)-.56,.78,16,senior,0x8794b6,.957),
  walk(-18,12,-28,.73,27,senior,0xc3b097,.93),
  walk(-16,18,21.96,.76,29,[6,21],0x627158,1)
 ]);
 human('Chat on the bench',{piel:'#d29b76',pelo:'#cecabd',postura:'sienta',largoPelo:.12},[

  still(9.36,49.05,-1.75,senior,0x50657b,.98,altura(9,49)+.014),
  still(-7.2,park(-7)-2.16,-1.5,day,0xe3ab48)
 ]);
 human('Reading in the park',{piel:'#ce9671',pelo:'#a79b85',postura:'sienta',largoPelo:.12,reading:true},[
  still(8.67,48.95,-1.39,senior,0xcd7b66,.956,altura(9,49)+.027)
 ]);
 human('Children · playing',{balloon:true,gorra:'#1e8e8a',ropa:'corto',mochila:true},[
  walk(-16.9,-11,31.35,1.35,2.53,school,0xffbb41,.645),
  walk(-16.4,-10.4,36.53,.92,3.9,school,0xfb6148,.705),
  walk(-9,3,66.32,1.04,5.23,[8,19],0x2b92c4,.66),
  walk(-23,23,x=>park(x)+1.02,1.16,31.32,[9,19],0xd96342,.62)
 ],true);
 human('Runners',{piel:'#7d513a',gorra:'#f2ead6',ropa:'corto'},[
  walk(-25,25,x=>park(x)+.82,2.25,10,[5,9.5],0x469cab),
  walk(-25,25,x=>park(x)+.91,2.22,19,[16,21],0xd76b49),
  walk(-24,22,21.48,2.1,30,[5,8],0xb95840)
 ]);
 // Residents linger out of the main pedestrian lane. The deck is built
 // above the sea, so it needs its own ground level for both feet and shadows.
 const pier=(x,z,angle,when,c,size=1)=>still(x,z,angle,when,c,size,-6.68);
 const visitors=[
  still(-6.03,66.09,1.55,day,0x1f8186,.97),
  still(1.98,67.44,-1.81,[6,20],0x923e2c,1.04),
  still(11.85,57.7,-.21,[7,22],0xe17a53,.97),
  pier(4.95,-129.84,1.33,[5.5,22],0xe6d9ab),
  walk(-24,22,10.75,1.08,20,[6,22],0x148988,.99),
  walk(-18,18,-26.9,1.09,29.34,night,0x6a9d94)
 ];
 if(!low)visitors.push(
  still(-12.5,37.48,1.22,school,0x5ca2bd),
  still(-8.97,67.55,-1.77,[6,23],0x66834f),
  pier(10.11,-128.79,2.09,[6,20],0xb25846,.96),
  walk(-22,20,21.19,1.07,16,day,0x4f708c),
  walk(-27,32,-24.86,1.18,34,day,0xd4aa4b,1.05)
 );
 human('Visitors · market and pier',{piel:'#b57e58',pelo:'#331b15',pierna:'#263650',mochila:true,camera:true},visitors);
 human('Neighbours · walk and shopping',{piel:'#e6af89',pelo:'#5a392c',pierna:'#626d62',largoPelo:.24,bolso:true},[
  still(-6.43,65.03,-1.24,[7,21],0xe2a443,.964),
  walk(-22,22,x=>park(x)-.19,1.02,35,day,0x7e517e,.93),
  pier(5.62,-129.72,1.76,[5.5,22],0x5fa6ae,.95),
  still(12.26,58.6,1.95,[7,22],0x71516b,1.05),
  ...(low?[]:[
   still(-7.46,72.24,-.67,[6,23],0x8f5047,1,-.376),
   still(.19,72.49,-.26,[6,20],0x2c9c95,.946,-.376),
   walk(-18,19,10.21,.91,22,day,0xcb625a),
   walk(-22,12,-27.74,.82,18,night,0x87605d)
  ])
 ]);
 group('Dogs',perro(T,low),[
  walk(-21,23,x=>park(x)+.48,.78,17,senior,0xffffff,.96),
  walk(-21,17,-25.98,.93,24,night,0xffffff,.72),
  walk(-16,18,21.28,.76,30,[6,21],0xffffff,.83),
  walk(-24,22,11.19,1.08,21,[6,22],0xb78e77,.76),
  still(-5.43,66.07,1.89,day,0xad7651,.87),
  pier(4.32,-129.52,.8,[5.5,22],0xfff3c5,.77)
 ],true);
 group('Cats',companion(Figura,true,low),[
  walk(-10,3,67.91,.42,8,all,0xdb9144,1.15),
  walk(-6,8,10.54,.36,7.82,night,0xcba58d,1.13),
  walk(-8,9,-28.43,.47,7.4,all,0x79736f,1.2),
  walk(-14,15,x=>park(x)-.99,.4,19,[17,7],0xc57e50,1.2),
  walk(-5,6,10.04,.44,4.13,day,0xab8164,1.16),
  still(12.39,56.17,-.45,day,0xd7cbbb,1.08)
 ],true);
 group('Pigeons',bird(Figura,true,low),[
  still(-2.83,65.84,1.12,[5,20],0xffffff,.97),
  still(-3.33,65.58,2.64,[5,20],0xffffff,1.08),
  still(-3.17,66.34,-1.74,[5,20],0xffffff,.91),
  still(10.49,52.27,1.17,[5,20],0xffffff,1.09),
  still(-6.63,64.5,2.41,[5.2,19.4],0xe2e7eb,.92),
  still(-6.21,64.26,.61,[5.2,19.4],0xddd4c9,.98),
  still(2.71,64.92,1.49,[6.1,19],0xe4e0d6,1.02),
  pier(8.2,-129.68,1.42,[5,20],0xffffff),
  ...(low?[]:[
    pier(8.83,-129.78,2.71,[5,20],0xffffff,.95),
    still(10.12,52.7,2.86,[5,20],0xffffff),
    still(10.74,52.83,-.6,[5,20],0xffffff,.87)
  ])
 ],true);
 group('Hoopoes',hoopoe(Figura,low),[
  still(6.055,51.79,.53,[6,19],0xffffff,1.18),
  still(10.17,48.49,2.81,[6,19],0xffffff,1.11),
  ...(low?[]:[still(-11.76,27.65,2.9,[6,19],0xffffff),still(20.18,57.86,1.7,[6,19],0xffffff)])
 ],true);
 const residents=habitantes(ctx.macetas.balcones,still,low);
 if(residents.length)human('Neighbours · balconies',{piel:'#bd8460',pelo:'#392822',ropa:'corto'},residents);
 // Ground contact pass reuses the surface gradient, so the shadow sits
 // under a pedestrian even on a sloping path. One draw for the whole crowd.
 const shadowMaterial=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:'varying vec2 vUv; void main(){ vUv=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
   fragmentShader:'varying vec2 vUv; void main(){ float d=dot(vUv,vUv); gl_FragColor=vec4(.033,.028,.022,.34*(1.-smoothstep(.0,.235,d))); }'
 });
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),shadowMaterial,groups.reduce((n,g)=>n+g.items.length,0));
 contact.name='Neighbour shadows';contact.frustumCulled=false;contact.renderOrder=1;
 poner(contact);tirar.push(shadowMaterial);
 let h=12,elapsed=0,stats={},storm=false,daylight=true;
 function actualizar(t){
  elapsed=t;let shadowIndex=0;
  for(const {name,mesh,items,tints,stride} of groups){
   let k=0;
   for(const item of items){
    if(!during(h,item.when))continue;
    if((storm||!daylight)&&(name==='Children · playing'||name==='Pigeons'||name==='Hoopoes'))continue;
    if(storm&&(name==='Neighbours · balconies'||name==='Runners'||name==='Chat on the bench'||name==='Reading in the park'))continue;
    const [x,y,z,yaw]=item.at(t);
    o.position.set(x,y,z);o.rotation.set(0,yaw,0);o.scale.setScalar(item.size);
    o.updateMatrix();mesh.setMatrixAt(k,o.matrix);
    const small=name==='Pigeons'||name==='Hoopoes';
    const pet=name==='Dogs'||name==='Cats'||small,size=item.size*(small?.48:1);
    const balcony=name==='Neighbours · balconies',dx=balcony?0:altura(x+.25,z)-altura(x-.25,z),dz=balcony?0:altura(x,z+.25)-altura(x,z-.25);
    o.position.set(x,y+(z<-100?.009:.022),z);o.rotation.set(z<-100?0:-Math.atan(dz*2),0,z<-100?0:Math.atan(dx*2));o.scale.set((pet?1.03:.87)*size,1,(pet?.55:.82)*size);
    o.updateMatrix();contact.setMatrixAt(shadowIndex++,o.matrix);
    tints.setXYZ(k,...item.rgb);stride.setXYZW(k,Math.min(12,(item.speed||0)*(name==='Cats'?14:name==='Dogs'?9:4.95)/item.size),item.phase,item.fixed?0:1,
      name==='Cats'?.082:name==='Dogs'?.138:name==='Chat on the bench'?0:name==='Reading in the park'?.25:1);k++;
   }
   stats[name]=k;mesh.count=k;mesh.visible=k>0;
   mesh.instanceMatrix.needsUpdate=tints.needsUpdate=stride.needsUpdate=true;
  }
  contact.count=shadowIndex;contact.instanceMatrix.needsUpdate=true;
  stats.gaviotas=animateBirds(t,daylight&&!storm?h:0);stats.autos=drive(t,h);
 }
 return {actualizar,aplicar(q){h=q.minuto/60;
   daylight=!q.noche&&q.minuto>=q.salida-18&&q.minuto<q.puesta+58;
   storm=q.viento>=39||q.lluvia>0||q.precipitacion>0;
   actualizar(elapsed)},info:()=>({...stats,hora:h})};
}
