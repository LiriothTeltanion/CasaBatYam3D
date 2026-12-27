// A shaded walk, a mosaic basin and a play court in Bat Yam.
// All motion comes from the environment's clock, including reduced motion.
import {Malla,lin,azar,material} from './comun.js';
import {altura} from './terreno.js';
import {parterres} from './parterres.js';
import {persona} from './vida.js';
import {vestir,materialPaseantes} from './paseantes.js';

const {cos,sin,PI}=Math,TAU=2*PI;
const path=x=>46+7*sin(.085*x);
const wood=[.83,0,0,7],dark=[.37,0,.28,-1],bulb=[.39,1.18,0,-1],stone=[.78,0,0,10];
const ink=0x215152,brass=0xbd8647,cedar=0xb67644,ivory=0xffedbb;
const waterLevel=altura(15,58)+.56;
const bearing=altura(-14,34)+2.3;
const lamp=(g,x,y,z,r,c=0xffd88c)=>{
 g.tubo([[x,y-r,z],[x,y-r*.67,z],[x,y,z],[x,y+r*.68,z],[x,y+r,z]],[r*.11,r*.72,r,r*.72,r*.11],7,lin(c),{m:bulb,cierra:true});
};
function buildWalk(g,low){
 // Three timber ribs span the paved part of the route. The laurel-green
 // shoes are anchored below the measured, sloping ground.
 const beam=(v,r,c=cedar,m=wood,n=8)=>g.tubo(v,r,n,lin(c),{m,cierra:true});
 const arch=(x,d,delta=0)=>[x,3.11+.32*(1-d*d/5.5)+delta,path(x)+d];
 for(const x of [7.04,10.86,14.6]){
  for(const s of [-1,1]){
   const z=path(x)+s*2.085,y=altura(x,z);
   g.caja(x,1.53+y*.5,z,.159,3.22-y,.154,lin(cedar),{m:[.73,0,0,-1]});
   g.caja(x,y+.188,z,.203,.475,.203,lin(ink),{m:dark});
   beam([[x,y+.38,z],[x,y+.46,z]],.146,brass,dark);
   beam([[x,2.28,z],arch(x,s*1.26,-.034)],.079,cedar,wood,7);
   for(const h of [2.32,2.83,3.03])g.caja(x,h,z,.184,.051,.184,lin(ink),{m:dark});
  }
  for(const o of [-.069,.069])beam(Array.from({length:17},(_,i)=>arch(x+o,(i-8)*.31)),.081,0xa9663f,[.82,0,0,-1]);
  const cord=Array.from({length:25},(_,i)=>{
   const t=i/24;return [x-.163,3.035-.405*sin(t*PI),path(x)+4.12*(t-.5)];
  });
  beam(cord,.011,ink,dark,4);
  for(let j=2;j<24;j+=3){
   const [a,y,z]=cord[j];beam([[a,y,z],[a,y-.061,z]],.033,brass,dark,6);
   lamp(g,a,y-.108,z,.062);
  }
 }
 for(const d of [-2.085,-1.07,0,1.07,2.085]){
  const v=Array.from({length:19},(_,i)=>arch(6.65+i*.467,d,.061));
  beam(v,.063,0x8a4a29);
 }
 for(let j=0;j<16;j++){
  const x=6.67+j*.555;beam(Array.from({length:10},(_,i)=>arch(x,(i-4.5)*.52,.126)),.033,0xcf9758,wood,5);
 }
 // Fine brass collars, frosted lantern ribs and a lower rain shield.
 for(let x=-23;x<26;x+=8){
   const z=path(x)+2.06,y=altura(x,z);
   for(const h of [.18,.33,2.93,3.48])beam([[x,y+h,z],[x,y+h+.034,z]],h<1?.117:.151,brass,dark);
   beam([[x,y+2.895,z],[x,y+3.035,z]],[.063,.188],ink,dark);
   if(!low)for(let j=0;j<6;j++){
    const a=j*TAU/6,p=(h,w)=>[x+cos(a)*w,y+h,z+sin(a)*w];
    beam([p(3.01,.156),p(3.23,.211),p(3.46,.169)],.008,ink,dark,4);
   }
 }
}
function ceramics(g,low){
 const y=waterLevel;
 const band=(r,h,k,c,m=dark)=>g.tubo([[15,y+h,58],[15,y+h+k,58]],r,low?40:72,lin(c),{m});
 band(2.153,-.44,.29,0x146068);band(2.213,-.082,.067,0xead5ac,stone);
 band(2.162,-.441,.025,brass);band(2.196,-.143,.024,brass);
 const n=low?48:96,cols=[0x0d5966,0x4da7a0,0x83d6c4,0xf3dabe,0xec8e45,0xf3dabe,0x83d6c4,0x4da7a0];
 for(let j=0;j<n;j++){
  const a=TAU*j/n,x=15+2.171*sin(a),z=58+2.171*cos(a);
  for(let k=0;k<3;k++){
    const col=cols[(j+(k===1?2:0))%8];
    g.caja(x,y-.371+.091*k,z,TAU*2.136/n,.085,.016,lin(col),{giro:a,m:[.27,0,.12,-1]});
  }
 }
 // Replace the abrupt pedestal by a stepped, fluted bronze profile.
 const levels=[[-.031,.52],[.068,.524],[.127,.452],[.184,.367],[.29,.354],[.61,.3],[.81,.255],[.86,.318],[.92,.354],[.97,.41],[1.1,.72],[1.21,.924],[1.28,.916]];
 g.tubo(levels.map(([h])=>[15,y+h,58]),levels.map(v=>v[1]),low?36:72,lin(0x277978),{m:dark,cierra:true,ondula:(u,a)=>1+.045*sin(a*12)*sin(u*PI)});
 for(const [h,r] of [[.09,.53],[.216,.38],[.859,.332],[1.19,.94],[1.277,.946]])band(r,h,.038,brass);
 for(let j=0;j<12;j++){
   const a=j*PI/6,c=cos(a),s=sin(a);
   g.tubo([[15+c*.392,y+.193,58+s*.392],[15+c*.282,y+.804,58+s*.282]],.022,6,lin(brass),{m:dark});
   lamp(g,15+c*1.85,y+.005,58+s*1.85,.063,0x8de7ef);
 }
}
// Water moves over two basins. Jet flow uses flight time, with lateral
// acceleration from wind and ripples centred on each impact point.
function fountain({T,U,calidad,poner,tirar}){
 const low=calidad==='baja',g=new Malla(),y=waterLevel,r=azar(229);
 const fluid=[0,0,0,-1],stream=[0,1,0,-1],drop=[0,2,0,-1];
 for(const [rad,h] of [[2,.014],[.873,1.321]])g.tubo([[15,y+h-.02,58],[15,y+h,58]],rad,low?40:72,lin(0x168b98),{cierra:true,m:fluid});
 for(let j=0;j<12;j++){
  const a=j*PI/6,c=cos(a),s=sin(a),k=low?10:20;
  const pos=t=>[15+c*(.815+.828*t),y+1.333+.646*t-1.971*t*t,58+s*(.815+.828*t)];
  const v=Array.from({length:k+1},(_,i)=>pos(i/k));
  g.tubo(v,v.map((_,i)=>.031-.013*i/k),low?5:8,lin(0x96e7e8),{m:stream});
  for(let h=0;h<(low?4:12);h++){
   const b=r()*TAU,d=r.entre(.021,.132),x=15+c*1.642+d*cos(b),z=58+s*1.642+d*sin(b);
   const h0=r.entre(.008,.037);
   g.tubo([[x,y+h0,z],[x,y+h0+.011,z],[x,y+h0+.021,z]],[.003,.009,.002],5,lin(0xe8ffff),{m:[r(),drop[1],0,-1]});
  }
 }
 const mat=material(T,U,{nombre:'park-water',lado:T.DoubleSide,
   decl:'varying vec2 vUV;varying float vLayer;',declV:'attribute vec4 aMat;',
   antes:'vLayer=aMat.y;vUV=uv;',
   mover:`
    vec2 local=W.xz-vec2(15.,58.);
    if(vLayer>.5&&vLayer<1.5){
      float f=clamp((length(local)-.815)/.828,0.,1.);
      W.xz+=uViento.xy*uViento.z*f*f*.105;
      W.y+=sin(uTiempo*7.+local.x*4.)*.024*f*(1.-f);
    }else if(vLayer>1.5){
      float tick=fract(uTiempo*2.41+aMat.x);
      W.y+=.42*tick*(1.-tick);
      W.xz+=uViento.xy*uViento.z*.12;
    }
   `,
   cuerpo:`
    vec2 p=vP.xz-vec2(15.,58.);
    float angle=atan(p.y,p.x),a=floor(.5+angle*1.909859)*.523599;
    vec2 impact=1.643*vec2(cos(a),sin(a))+.105*uViento.xy*uViento.z;
    float d=length(p-impact);
    float waves=sin(72.*d-uTiempo*11.)*exp(-5.2*d);
    float broad=sin(p.x*9.+uTiempo*3.)*sin(p.y*11.-uTiempo*2.);
    vec3 aqua=mix(vec3(.009,.189,.223),vec3(.04,.47,.49),.54+.24*broad+.21*waves);
    if(vLayer<.5){
     N=normalize(N+vec3(.09*broad+.24*waves,0.,.108*sin(uTiempo*2.+p.x*5.-p.y*7.)-.27*waves));
     float rim=.07+.58*pow(1.-clamp(dot(V,N),0.,1.),3.);
     col=mix(aqua,ambiente(vec3(0.,1.,0.)),rim);
     col+=vec3(.22,.59,.72)*waves*.18+vec3(.48,.87,.93)*(1.-smoothstep(.025,.17,d));
     col+=uNoche*vec3(.015,.12,.22)*(.6+.4*broad);
     col+=uSolCol*.53*pow(max(0.,dot(normalize(V+uSolDir),N)),88.);
    }else{
      float glint=.5+.29*sin(vUV.y*53.-uTiempo*15.)+.21*sin(vUV.y*115.-uTiempo*21.+sin(vUV.x*12.));
      float line=pow(abs(dot(N,V)),3.)*.58+glint*.31;
      col=mix(vec3(.024,.27,.369),vec3(.72,.96,1.),line);
      col+=vec3(.49,.83,1.)*(.15+.39*uNoche)*glint;
      if(vLayer>1.5)col+=.7;
    }
   `});
 const m=new T.Mesh(g.geometria(T),mat);m.name='Fountain · jets and ripples';poner(m);tirar.push(mat);
}

function playground(g,low){
 const y=altura(-14,34);
 // Two offset triangular shade sails tensioned towards perimeter poles.
 // Barycentric patches keep the catenary edges attached to all anchors.
 const points=[[-19.79,3.71,31.53],[-13.71,4.77,27.79],[-8.14,3.67,31.83],[-9.42,4.67,37.92],[-18.43,4.09,38.09]];
 for(const [x,yPole,z] of points){
  const h=yPole+.46;
  g.tubo([[x,altura(x,z)-.17,z],[x,h+.16,z]],[.075,.052],8,lin(ink),{m:dark,cierra:true});
  lamp(g,x,h+.17,z,.084);
 }
 const sail=(ids,offset,color)=>{
  const [a,b,c]=ids.map(i=>points[i]),n=low?5:10;
  const pos=(i,j)=>{
   const u=i/n,v=j/n,w=1-u-v;
   const p=a.map((k,d)=>k*w+b[d]*u+c[d]*v);
   p[1]+=.46+offset-1.48*(u*v+u*w+v*w);
   return p;
  };
  for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){
   const face=[pos(i,j),pos(i+1,j),i+j===n-1?pos(i,j+1):pos(i+1,j+1),pos(i,j+1)];
   g.cara(...face,lin(color));g.cara(...face.reverse(),lin(color));
  }
  for(const edge of [i=>pos(i,0),i=>pos(0,i),i=>pos(i,n-i)])g.tubo(Array.from({length:n+1},(_,i)=>edge(i)),.026,5,lin(ivory));
 };
 sail([0,1,4],-.1,0x50a8a6);sail([1,3,4],-.02,0xffd691);sail([1,2,3],-.119,0xe5964f);
 // A timber playhouse with safety rails, ladder grips, painted porthole
 // and a pitched cap over the original flat roof.
 for(const s of [-1,1]){
  for(let j=0;j<9;j++){
   const x=-12.62+j*.154;
   g.caja(x,y+1.63,34+s*.692,.133,.58,.065,lin(j%3?0xde9646:0xf4bf63),{m:wood});
  }
  g.caja(-12,y+1.931,34+s*.692,1.52,.084,.106,lin(ivory));
  const outline=Array.from({length:25},(_,i)=>[-12+.26*cos(i*PI/12),y+2.218+.26*sin(i*PI/12),34+s*.708]);
  g.tubo(outline,.044,7,lin(0x318798));
  g.tubo([[-13.65,y+.64,34+s*.451],[-13.11,y+1.77,34+s*.451],[-12.71,y+1.93,34+s*.451]],.032,6,lin(0xefbe5b));
  for(let i=0;i<12;i++){
   const x=-13.02+i*.17;
   const face=[[x,y+2.9,34+s],[x+.17,y+2.9,34+s],[x+.17,y+3.364,34],[x,y+3.364,34]];
   const color=lin(i%2?0xdc6542:0xd15b39);
   g.cara(...face,color);g.cara(...face.reverse(),color);
  }
 }
 g.tubo([[-13.06,y+3.36,34],[-10.94,y+3.36,34]],.044,8,lin(ivory));
}

function swings({T,U,calidad,poner,tirar,solido}){
 const low=calidad==='baja',seats=[];
 const mat=materialPaseantes(T,U);tirar.push(mat);
 for(let i=0;i<2;i++){
  const x=i?-16.3:-18.1,g=new Malla();
  for(const s of [-1,1]){
   g.tubo([[s*.203,0,0],[s*.174,-1.78,0]],.013,6,lin(0x626979),{m:dark});
   for(const h of [-.17,-1.095,-1.704])g.tubo([[s*.187,h,0],[s*.187,h-.081,0]],.022,7,lin(0xeaba4c),{m:dark});
  }
  g.caja(0,-1.8,0,.46,.058,.268,lin(0x203454));
  g.caja(0,-1.829,0,.45,.013,.255,lin(0xd5934a));
  const seat=new T.Mesh(g.geometria(T),solido);seat.name='Swing '+(i+1);
  seat.position.set(x,bearing,34);poner(seat);seats.push(seat);
 }
 const options={piel:'#be835c',pelo:'#3e2720',pierna:'#385973',gorra:'#f3c567',swing:true,postura:'sienta',ropa:'corto',fino:!low};
 const f=vestir(persona(options),options,low);
 // The rider uses dedicated arms, independent of torso tessellation.
 // A soft rolled hem conceals the hip seam even at full extension.
 f.torno([[.04,.436,0,.157,.177],[.044,.55,0,.164,.18],[.024,.655,0,.126,.157]],12,[1,1,1],[.84,2,0,-1]);
 const skin=lin(options.piel);
 for(const s of [-1,1]){
  const elbow=[-.095,.815,s*.242],hand=[.064,1.046,s*.251];
  f.tubo([[-.057,1.028,s*.178],[-.072,1.004,s*.214],[-.089,.902,s*.228]],[.049,.061,.057],9,[1,1,1],{m:[.77,2,0,-1],cierra:true});
  f.tubo([[-.087,.927,s*.228],elbow,[.022,1.014,s*.246],hand],[.042,.038,.031,.031],8,skin,{cierra:true});
  f.torno([[.063,1.019,s*.249,.034,.028],[.071,1.054,s*.249,.044,.032],[.071,1.085,s*.249,.02,.019]],9,skin,[.6,0,.1,-1]);
 }
 // Padded knuckles curl around the chain as one rigid grip.
 for(const s of [-1,1]){
   for(let i=0;i<4;i++){
    const h=1.024+i*.014;
    f.tubo([[.078,h,s*.272],[.105,h,s*.261],[.107,h,s*.243],[.092,h,s*.229]],[.011,.009,.009,.005],6,skin,{cierra:true});
   }
   f.tubo([[.056,1.067,s*.232],[.08,1.067,s*.223],[.095,1.047,s*.226]],.01,6,skin,{cierra:true});
 }
 const geo=f.cierra(T);geo.setAttribute('aTinte',new T.InstancedBufferAttribute(new Float32Array(lin(0xe45634)),3));
 geo.setAttribute('aAnda',new T.InstancedBufferAttribute(new Float32Array([0,2,0,-1]),4));
 const rider=new T.InstancedMesh(geo,mat,1),o=new T.Object3D();rider.name='Swing · rider';rider.frustumCulled=false;poner(rider);
 return (t,active,wind)=>{
   seats[0].rotation.x=(active?.44:.022*wind)*sin(t*2.32+1.13);
   seats[1].rotation.x=.037*wind*sin(t*2.14+.3);rider.visible=active;
   if(!active)return;
   seats[0].updateMatrix();
   o.position.set(0,-2.084,.045);o.rotation.set(0,PI/2,0);o.scale.setScalar(.74);o.updateMatrix();
   o.matrix.premultiply(seats[0].matrix);rider.setMatrixAt(0,o.matrix);rider.instanceMatrix.needsUpdate=true;
 };
}

export function crearParque(ctx){
 const {T,calidad,poner,solido,somS}=ctx,low=calidad==='baja';
 const g=new Malla();buildWalk(g,low);ceramics(g,low);playground(g,low);
 const flowers=parterres(ctx,g);
 const mesh=new T.Mesh(g.geometria(T),solido);mesh.name='Park · pergola, sails and mosaic';mesh.receiveShadow=true;
 poner(mesh,{sombraCon:somS});fountain(ctx);
 const move=swings(ctx),fly=pollinators(ctx,flowers.beds);
 let rider=true,wind=.2,t=0,butterflies=0,population=1;
 const actualizar=now=>{t=now;move(t,rider,wind);butterflies=fly(t,population)};
 return {actualizar,aplicar(q){
   wind=Math.min(1,Math.max(.05,q.viento/36));
   rider=!q.noche&&q.minuto>=480&&q.minuto<Math.min(1170,q.puesta+58)&&q.viento<36&&!(q.lluvia>0||q.precipitacion>0);
   const insects=!q.noche&&q.minuto>=q.salida+19&&q.minuto<q.puesta-9&&q.viento<28&&!(q.lluvia>0||q.precipitacion>0);
   population=insects?(q.nubes>72||q.viento>19?.38:1):0;
   actualizar(t);
 },info:()=>({...flowers.counts,columpio:rider,mariposas:butterflies})};
}


// Two lobes per wing and a flexible white rim. One draw call for the
// whole flight, including the pairs that hover beside the pergola.
function pollinators({T,U,poner,tirar,calidad},beds){
 const g=new Malla(),n=calidad==='baja'?4:12;
 const body=lin(0x2a2828);
 g.tubo([[-.034,0,0],[0,0,0],[.024,.003,0]],[.002,.004,.002],5,body,{cierra:true});
 for(const s of [-1,1]){
  g.tubo([[.017,0,0],[.029,.007,s*.007],[.039,.01,s*.012]],.0009,3,body);
  for(const rear of [true,false]){
   const k=calidad==='baja'?9:18;
   const rim=(t,f)=>{
    const a=TAU*t/k;
    const x=rear?-.016+.018*cos(a):.012+.025*cos(a);
    const y=rear?.021+.018*sin(a):.029+.027*sin(a);
    return [x*f,sin(a)*.001+(rear?-.001:0),s*y*f];
   };
   for(let i=0;i<k;i++){
     const base=g.nv;
     for(const [rad,color] of [[0,0x263434],[.66,0x47a5e8],[.89,0x5f8bc5],[.94,0x1b2336],[1,0xfff0d3]]){
      for(const j of [i,i+1])g.v(...rim(j,rad),0,1,0,lin(color),0,0,1,[0,1,0,-1]);
     }
     for(let j=0;j<4;j++){const z=base+j*2;g.q(z,z+1,z+3,z+2)}
   }
  }
 }
 const mat=material(T,U,{nombre:'mariposas',lado:T.DoubleSide,
  decl:'varying vec3 vTint;',declV:'attribute vec4 aColor,aMat;attribute float aPhase;',
  antes:`
   vTint=aColor.rgb*aColor.rgb;
   if(aMat.y>.5){
    float f=(.48+.75*sin(uTiempo*28.+aPhase))*sign(p.z);
    mat2 rot=mat2(cos(f),sin(f),-sin(f),cos(f));
    p.zy=rot*p.zy;n.zy=rot*n.zy;
   }
  `,cuerpo:`
    if(!gl_FrontFacing)N=-N;
    col=iluminar(vTint,N,V,vP,.67,.03,1.,.5,sombraLejana(vP,N))+.1*vTint;
  `});
 const geo=g.geometria(T),m=new T.InstancedMesh(geo,mat,n),o=new T.Object3D();
 geo.setAttribute('aPhase',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i*5.31),1));
 m.name='Blue butterflies';m.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // The initial batch bounds must still cover subsequent short flights.
 m.boundingSphere=new T.Sphere(new T.Vector3(0,1,47),31);poner(m);tirar.push(mat);
 const anchors=[[5.41,51.69],[7.93,48.27],[9.83,53.61],[10.64,49.26],...beds];
 return (t,amount)=>{
   m.count=Math.round(n*amount);m.visible=m.count>0;
   for(let i=0;i<m.count;i++){
    const [ax,az]=anchors[i%anchors.length],a=t*(.73+i*.031)+i*2.13;
    const x=ax+.46*sin(a)+.19*cos(a*3.2),z=az+.31*sin(2.02*a);
    const h=.65+.21*sin(2.54*a)+.18*cos(a*4.51);
    o.position.set(x,altura(x,z)+h,z);
    o.rotation.set(.38*sin(a*2.),-Math.atan2(.62*cos(a*2.02),.46*cos(a)-.61*sin(a*3.2)),.18*cos(a*3.));
    o.scale.setScalar(.85+(i%3)*.12);o.updateMatrix();m.setMatrixAt(i,o.matrix);
   }
   m.instanceMatrix.needsUpdate=true;return m.count;
 };
}
