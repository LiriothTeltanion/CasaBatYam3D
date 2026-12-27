// Bat Yam · 
// Openings are applied to each decoded LOD before upload. Keep all the source
// light charts, UVs and material IDs, even on a wall made of just two triangles.
import { roofWork } from './planta.js';
import { cutSuites,cell } from './suites.js';
import { buildSuites } from './suites-3d.js';
// Office-to-stair pocket. Remove only the wall faces in each
// streamed quality level. The bathroom return and the bookcase stay intact.
const stairDoor=[4.78,5.18,-.025,2.35,-5.099,-4.039];
const garage = [4.17,5.50,-.04,2.30,2.81,3.91];
const roof = [5.36,6.40,2.936,4.38,-3.62,-3.022];

export function abrirPasos(mesh) {
  roofWork(mesh,subtract);
  cutSuites(mesh,subtract);
  const zone=mesh.zona;
  if (zone==='pared'||zone==='edif') subtract(mesh,stairDoor);
  if (['pared','gpared','edif','cocina','garaje'].includes(zone)) subtract(mesh,garage);
  if (['edif','cubierta','terraza'].includes(zone)) subtract(mesh,roof);
}

function subtract(mesh,box) {
  const { datos,lo,k,caja }=mesh;
  for(let a=0;a<3;a++)if(lo[a]>=box[2*a+1]||lo[a]+caja[a]<=box[2*a])return;
  const attrs=datos.slice(0,-1), pos=attrs[0], source=datos.at(-1), base=pos.length/4;
  const sides=box.map((v,i)=>(v-lo[i>>1])*65535/k);
  const out=[], extra=attrs.map(()=>[]), arity=attrs.map(a=>a.length/base);
  const get=(i,d)=>i<base?pos[4*i+d]:extra[0][4*(i-base)+d];
  function split(a,b,t) {
    const i=base+extra[0].length/4;
    for(let h=0;h<attrs.length;++h){
      const data=attrs[h],add=extra[h],w=arity[h];
      for(let j=0;j<w;j++){
        const A=a<base?data[w*a+j]:add[w*(a-base)+j], B=b<base?data[w*b+j]:add[w*(b-base)+j];
        add.push(A+(B-A)*t);
      }
    }
    return i;
  }
  for(let u=0;u<source.length;u+=3) {
    const a=source[u],b=source[u+1],c=source[u+2];
    let outside=false;
    for(let j=0;j<3;j++) {
      const x=pos[4*a+j],y=pos[4*b+j],z=pos[4*c+j];
      if(Math.max(x,y,z)<=sides[2*j]||Math.min(x,y,z)>=sides[2*j+1]){outside=true;break}
    }
    if(outside){out.push(a,b,c);continue}
    // At each plane the exterior polygon is final. Only its interior remainder
    // has to be split by the next plane. The last remainder is the opening.
    let poly=[a,b,c];
    for(let j=0;j<6&&poly.length>=3;j++) {
      const d=j>>1, plane=sides[j], sign=j%2?-1:1, keep=[], inside=[];
      let prev=poly.at(-1),h=(get(prev,d)-plane)*sign;
      for(const v of poly) {
        const w=(get(v,d)-plane)*sign;
        if(w*h<0){const p=split(prev,v,h/(h-w));keep.push(p);inside.push(p)}
        if(w<=0)keep.push(v);
        if(w>=0)inside.push(v);
        prev=v;h=w;
      }
      for(let l=2;l<keep.length;l++)out.push(keep[0],keep[l-1],keep[l]);
      poly=inside;
    }
  }
  if(extra[0].length)attrs.forEach((a,i)=>{
    const next=new a.constructor(a.length+extra[i].length);next.set(a);
    next.set(a instanceof Float32Array?extra[i]:extra[i].map(Math.round),a.length);
    datos[i]=next;
  });
  mesh.n=datos[0].length/4;mesh.i=out.length;
  datos[datos.length-1]=mesh.n>65535?new Uint32Array(out):new Uint16Array(out);
}

const LEFT=6.10, RIGHT=7.872, RUN=RIGHT-LEFT, MID=1.46, BOTTOM=-.04, TOP=2.96;
const clamp=t=>Math.max(0,Math.min(t,1));
export const enEscalera=(x,z)=>x>5.25&&x<8.70&&z>=-5.53&&z<=-3.08;
export const accesoTejado=(x,z)=>x>5.55&&x<6.19&&z>=-3.33&&z< -2.46;
export const enPaso=(x,z)=>x>4.08&&x<5.24&&Math.abs(z-3.36)<.53;
export function nivelEscalera(x,z) {
  const t=clamp((x-LEFT)/RUN);
  return z< -4.53?BOTTOM+(MID-BOTTOM)*t:TOP-(TOP-MID)*t;
}
export function actualizarPlano(suelo) {
  for(let i=0;i<suelo.m.length;i++) {
    const [x,z]=suelo.centro(i);
    suelo.m[i]=cell(x,z,suelo.m[i]);
    if(x>3.85&&x<5.63&&z>3.06&&z<3.65)suelo.m[i]=1;
    if(x>5.17&&x<8.84&&z>=-5.68&&z< -3.11){
      // Keep separate lanes through the return. The upper landing meets the
      // roof in a small shared strip, so either walking direction can cross.
      const lower=z< -4.74&&x>5.46&&(x<5.98||z< -4.81&&z> -5.34);
      const upper=z> -4.32&&z< -3.76&&x>5.55;
      const turn=x>8.05&&z> -5.34&&z< -3.76;
      suelo.m[i]=+(x<8.53&&(lower||upper||turn||accesoTejado(x,z)||x>5.55&&x<6.19&&z> -3.8));
    }
    // A 0.48 m centre lane through the clear opening. Curve around the
    // post at (5.46,-4.36) and stay below the return flight until the turn.
    if(x>4.31&&x<5.90&&z> -4.86&&z< -4.33){
      if(x<5.20||z< -4.63)suelo.m[i]=1;
    }
    if(x>5.12&&x<5.86&&z>=-5.01&&z<=-4.75)suelo.m[i]=1;
    // The existing side passage stays on the ground outside the flight.
    if(x>=8.84&&x<9.06&&z> -5.82&&z< -3.48)suelo.m[i]=1;
    if(Math.hypot(x-8.02,z+6.67)<.53)suelo.m[i]=0;
  }
  suelo.holgura();
}

// A single static batch and two moving leaves. Geometry shares the original
// physical materials, scene lighting, shadow map, cutaway and texture arrays.
export function batch(E) {
  const { T }=E, cube=new T.BoxGeometry(), pos=[], normals=[], tint=[], uv=[], index=[];
  const table={stucco:0,stone:1,paving:2,oak:4,walnut:5,teak:6,paint:24,metal:25,glow:29,glass:31};
  const bronze=[72,65,57],gold=[201,151,92],teak=[232,210,184],sand=[245,238,216],dark=[48,50,46],light=[247,163,91];
  function box(type,color,x,y,z,w,h,d,slope=0) {
    const first=pos.length/3,vertex=cube.attributes.position,n=cube.attributes.normal,cs=Math.cos(slope),sn=Math.sin(slope);
    for(let i=0;i<vertex.count;i++) {
      const u=w*vertex.getX(i),v=h*vertex.getY(i),a=n.getX(i),b=n.getY(i),c=n.getZ(i);
      const X=x+cs*u-sn*v,Y=y+sn*u+cs*v,Z=z+d*vertex.getZ(i);
      pos.push(X,Y,Z);normals.push(cs*a-sn*b,sn*a+cs*b,c,table[type]/127);
      tint.push(...color,type==='metal'?145:226);
      uv.push(a?Z:X,b?Z:Y);
    }
    for(const i of cube.index.array)index.push(first+i);
  }
  function finish(name,glass=false,zone='parcela') {
    const material=E.casa.children.find(o=>o.userData.zona===(glass?'edif':zone)&&o.userData.clase===(glass?'cristal':'casa')).material;
    const g=new T.BufferGeometry(),mesh=new T.Mesh(g,material);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,4));g.setAttribute('nm',g.attributes.normal);
    g.setAttribute('tin',new T.Uint8BufferAttribute(tint,4,true));g.setAttribute('tuv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('luv',new T.BufferAttribute(new Uint16Array(uv.length),2,true));g.setIndex(index);
    mesh.name=name;mesh.castShadow=!glass;mesh.receiveShadow=true;if(glass)mesh.renderOrder=4;E.scene.add(mesh);cube.dispose();return mesh;
  }
  return {box,finish,bronze,gold,teak,sand,dark,light};
}

function boundary({box,bronze,gold,teak,sand,dark,light},lite) {
  // The continuous core is opaque all the way down to the parapet. Even
  // between the slats there is no sightline into the patio from the pavement.
  for(const [a,b,z,side] of [[-9.35,9.35,-7.68,false],[-7.70,-5.01,9.35,true],[-7.70,-5.01,-9.35,true]]) {
    const span=b-a,n=Math.round(span/1.54),bay=span/n;
    const section=(mat,c,t,y,u,w,h,d)=>side?box(mat,c,z-Math.sign(z)*u,y,t,d,h,w):box(mat,c,t,y,z+u,w,h,d);
    section('stone',sand,(a+b)/2,.45,0,span,1.01,.185);
    section('stucco',[210,192,161],(a+b)/2,1.46,0,span,1.10,.107);
    section('stone',sand,(a+b)/2,.96,0,span,.064,.238);
    section('metal',bronze,(a+b)/2,2.024,0,span+.04,.062,.21);
    section('teak',teak,(a+b)/2,2.067,0,span+.04,.029,.211);
    for(let i=0;i<n;i++) {
      const from=a+bay*i,N=lite?10:15;
      for(let j=0;j<N;j++){
        const t=from+(j+.5)*bay/N,shade=.87+.117*Math.sin((i*N+j)*79.32);
        section('teak',teak.map(c=>Math.round(c*shade)),t,1.493,.085,bay/N-.015,1.00,.052);
        if(!lite&&j%3===1)section('teak',teak,t,1.505,-.075,.064,.985,.051);
      }
      for(const face of [-1,1])section('metal',bronze,from+bay/2,1.003,face*.081,bay,.039,.057);
    }
    for(let i=0;i<=n;i++) {
      const t=a+i*bay;
      section('stone',sand,t,.98,0,.169,2.115,.241);
      section('metal',bronze,t,2.057,0,.193,.034,.263);
      if(i%2===0){
        section('metal',dark,t,1.59,.14,.118,.278,.064);
        section('metal',gold,t,1.58,.178,.079,.208,.013);
        section('glow',light,t,1.58,.188,.041,.181,.011);
        section('metal',bronze,t,1.58,.203,.084,.036,.03);
      }
    }
  }
}

function stair({box,bronze,gold,teak,sand,dark,light},lite) {
  const count=7,dx=RUN/count,rise=(TOP-BOTTOM)/16;
  for(const sign of [1,-1]) {
    const z=sign>0?-5.045:-4.027, start=sign>0?LEFT:RIGHT, base=sign>0?BOTTOM:MID;
    // Eight rises per flight. The landing forms its eighth tread.
    const slope=sign*Math.atan2(1.5,RUN);
    for(let i=0;i<count;i++) {
      const x=start+sign*(i+.5)*dx,top=base+(i+1)*rise;
      box('stone',sand,x,top-.067,z,dx,.135,.939);
      box('teak',teak,x-sign*.014,top-.025,z,dx+.025,.05,.95);
      box('metal',gold,x-sign*.125,top+.001,z,.015,.002,.86);
      if(!lite)box('glow',light,x-sign*.135,top-.051,z,.017,.016,.69);
    }
    for(const side of [-1,1]){
      const Z=z+side*.456;
      const beam=(mat,c,y,h,w)=>box(mat,c,(LEFT+RIGHT)/2,base+.75+y,Z,Math.hypot(RUN,1.5),h,w,slope);
      beam('metal',bronze,-.105,.19,.067);
      beam('metal',dark,.957,.063,.057);beam('teak',teak,1.01,.054,.080);
      if(!lite)beam('metal',gold,.921,.009,.037);
      for(let i=0;i<=count*2;i++){
        const x=start+sign*i*dx*.5,y=base+1.5*i/(2*count),width=i%4===0?.039:.016;
        box('metal',bronze,x,y+.43,Z,width,1.105,width);
      }
    }
  }
  const landing=(x,z,y,w,d)=>{
    box('metal',dark,x,y-.103,z,w,.16,d);
    const N=Math.round(w/.118);
    for(let i=0;i<N;i++)box('teak',teak,x+w*((i+.5)/N-.5),y-.021,z,w/N-.004,.042,d);
  };
  landing(8.28,-4.54,MID,.816,1.96);
  landing(5.715,-4.036,TOP,.77,.949);
  landing(5.876,-3.276,TOP,1.044,.598);
  for(const z of [-3.65,-5.42])box('metal',bronze,8.591,.65,z,.102,1.46,.102);
  for(const z of [-3.69,-4.36])box('metal',bronze,5.461,1.41,z,.094,2.92,.094);
  const guard=(x,y,z,w,d)=>{
    const N=Math.ceil((w+d)/.137);
    box('teak',teak,x,y+1.01,z,w+.071,.054,d+.071);
    box('metal',dark,x,y+.957,z,w+.055,.063,d+.055);
    for(let i=0;i<=N;i++){
      const k=i/N-.5,s=i===0||i===N?.044:.017;
      box('metal',bronze,x+w*k,y+.438,z+d*k,s,1.068,s);
    }
  };
  guard(8.65,MID,-4.538,0,1.93);
  for(const z of [-3.571,-5.501])guard(8.26,MID,z,.782,0);
  guard(5.719,TOP,-4.483,.769,0);guard(5.358,TOP,-3.799,0,1.37);
  // Fill the ends of the old coping and hide the edge of the planter.
  for(const x of [5.363,6.40]){
    box('metal',bronze,x,3.476,-3.135,.073,1.15,.215);
    box('metal',gold,x,4.049,-3.135,.079,.027,.22);
  }
  // A continuous planter replaces the interrupted trough at the opening.
  box('teak',teak,6.715,3.886,-3.245,.657,.172,.177);
  box('paint',[69,54,42],6.718,3.975,-3.245,.607,.012,.137);
  for(const x of [6.495,6.959])box('metal',bronze,x,3.822,-3.188,.025,.061,.274);
  // Replant the olive outside the walking lane in a stone-lined bed.
  box('stone',sand,8.02,.104,-6.67,.882,.28,.88);
  box('paint',[81,63,49],8.02,.247,-6.67,.758,.012,.758);
}

function frame({box,bronze,gold,teak,sand,dark,light}) {
  // Pocket door. Twin panels recess into the shared wall, keeping both the
  // kitchen worktop and the parked car clear of a swinging door leaf.
  for(const z of [2.842,3.878]) {
    box('oak',teak,4.983,1.147,z,.306,2.299,.079);
    box('metal',bronze,4.985,1.127,z,.092,2.255,.083);
    for(const x of [4.82,5.15]){
      box('walnut',teak,x,1.149,z,.043,2.298,.11);
      box('metal',gold,x+(x<5?-.024:.024),1.149,z,.006,2.294,.011);
    }
  }
  for(const x of [4.82,5.15]){
    box('walnut',teak,x,2.262,3.36,.043,.09,1.155);
    box('metal',gold,x+(x<5?-.024:.024),2.261,3.36,.006,.011,1.16);
  }
  box('walnut',teak,4.982,2.255,3.36,.302,.083,1.091);
  box('glow',light,4.98,2.205,3.36,.055,.017,.77);
  box('metal',dark,4.983,.003,3.36,.313,.016,1.048);
  for(const x of [4.859,5.113])box('metal',gold,x,.013,3.36,.012,.005,1.049);
  // Return panels close the ends of the existing countertop and shelves.
  for(const z of [2.821,3.899]){
    box('oak',teak,4.546,.461,z,.621,.881,.032);
    box('walnut',teak,4.634,1.501,z,.456,1.222,.034);
  }
}

function leaf(E,side) {
  const {box,finish,bronze,gold,teak,dark}=batch(E);
  const z=3.36+side*.243;
  box('walnut',teak,4.983,1.111,z,.047,2.2,.485);
  for(const x of [4.953,5.013]){
    for(let j=-3;j<=3;j++)box('oak',[192,151,110],x,1.121,z+.058*j,.018,2.099,.052);
    const sign=x<5?-1:1;
    box('metal',bronze,x+sign*.013,1.110,z-side*.151,.018,.435,.086);
    box('metal',gold,x+sign*.026,1.110,z-side*.151,.009,.391,.057);
    box('metal',dark,x+sign*.032,1.110,z-side*.151,.004,.345,.034);
  }
  return finish('Inner door · '+(side>0?'norte':'sur'));
}

// A single leaf slides inside the east wall behind the library. The
// opening between the stiles keeps a sightline to the bottom stair.
function hallway(E,pack){
  const {box,teak,gold,bronze,dark,light}=pack,z=-4.569,x=4.98;
  for(const side of [-1,1]){
    const edge=z+.521*side;
    box('walnut',teak,x,1.175,edge,.32,2.35,.076);
    for(const face of [-1,1]){
      box('oak',teak,x+.167*face,1.175,edge,.034,2.35,.093);
      box('metal',gold,x+.187*face,1.175,edge,.007,2.35,.009);
    }
  }
  box('walnut',teak,x,2.312,z,.37,.102,1.142);
  box('glow',light,x,2.253,z,.042,.015,.91);
  box('teak',teak,5.08,.001,z,.531,.023,.994);
  for(const X of [4.85,5.099])box('metal',gold,X,.015,z,.023,.008,.97);
  for(let i=0;i<7;i++)box('teak',teak,5.386+i*.11,-.025,z-.257,.106,.042,1.38);
  // Brass stair pictogram above the lintel on a dark enamel plaque.
  box('metal',gold,4.829,2.49,z,.036,.237,.463);
  box('paint',[32,78,83],4.807,2.49,z,.014,.215,.439);
  for(let i=0;i<4;i++){
    box('metal',gold,4.794,2.43+i*.039,z+.099-i*.063,.012,.014,.074);
    if(i<3)box('metal',gold,4.794,2.45+i*.039,z+.068-i*.063,.012,.045,.014);
  }
  const leaf=batch(E),B=leaf.box;
  B('walnut',teak,x,.481,z,.053,.93,.978);
  for(let i=0;i<13;i++)B('oak',teak,x,.478,z+(i-6)*.071,.067,.843,.061);
  for(const side of [-1,1]){
    B('walnut',teak,x,1.133,z+.457*side,.076,2.241,.071);
    B('metal',gold,x+side*.051,1.037,z-.366,.033,.459,.025);
    for(const y of [.831,1.243])B('metal',bronze,x+side*.027,y,z-.366,.053,.025,.025);
  }
  B('walnut',teak,x,2.211,z,.077,.076,.979);
  for(const y of [.941,1.815,2.167])B('metal',dark,x,y,z,.047,.024,.884);
  for(const s of [-1,1])B('metal',bronze,x,1.555,z+s*.222,.044,1.232,.021);
  const panel=leaf.finish('Office · door to the first step');
  const glazing=batch(E);
  glazing.box('glass',[173,203,211],x,1.552,z,.009,1.214,.857);
  panel.add(glazing.finish('Office · passage glass',true));
  let amount=0;
  return {
    get amount(){return amount},
    blocks:(a,b)=>Math.abs(a-x)<.146&&Math.abs(b-z)<.49&&amount<.90,
    move(pos,dt,quiet){
      const target=pos&&Math.abs(pos.x-x)<1.55&&Math.abs(pos.z-z)<.83?1:0;
      if(amount===target)return false;
      amount=quiet?target:amount+Math.sign(target-amount)*Math.min(Math.abs(target-amount),4.4*dt);
      panel.position.z=1.022*amount*amount*(3-2*amount);
      if(amount===target)E.renderer.shadowMap.needsUpdate=true;
      return true;
    }
  };
}

export function crearEnlaces(E,suelo) {
  actualizarPlano(suelo);
  const suites=buildSuites(E);
  const pack=batch(E),lite=E.calidad==='baja';
  const hall=hallway(E,pack);
  boundary(pack,lite);stair(pack,lite);frame(pack);
  pack.finish('Private patio · teak stairs · way to the kitchen');
  const left=leaf(E,-1),right=leaf(E,1);
  let open=0;
  E.renderer.shadowMap.needsUpdate=true;
  return {
    bloqueado:(x,z)=>hall.blocks(x,z)||suites.blocked(x,z),
    get accesoOficina(){return hall.amount},
    update(pos,dt,quiet) {
      const cam=E.camera.position;
      const occupant=pos||(cam.y<2.7&&E.estado.corte>8?cam:null);
      const changed=suites.update(occupant,dt,quiet);
      const moved=hall.move(occupant,dt,quiet);
      const target=pos&&Math.abs(pos.x-4.985)<1.89&&Math.abs(pos.z-3.36)<1.08?1:0;
      if(open===target)return changed||moved;
      open=quiet?target:open+Math.sign(target-open)*Math.min(Math.abs(target-open),dt*3.23);
      const offset=.491*open*open*(3-2*open);
      left.position.z=-offset;right.position.z=offset;
      E.estado.puertaInterior=open>0;
      if(open===target)E.renderer.shadowMap.needsUpdate=true;
      return true;
    },
    get abierta(){return open>.87},
    get apertura(){return open}
  };
}
