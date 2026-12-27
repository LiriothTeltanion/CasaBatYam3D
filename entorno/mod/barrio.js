// Bat Yam · A neighbourhood imagined around the house.
// Static details are batched per district, with one texture per storefront.
// The booths are visitable all day. Trading hours govern staff and fixtures.
import { fascia, printShop, fitStall, steam } from './puestos-mercado.js';
import { furnishMarket } from './mercado-israeli.js';
import { Malla, lin, azar, NIVEL_MAR } from './comun.js';
import { altura } from './terreno.js';
import { velero } from './vida.js';
import { jardinCostero } from './jardin-costero.js';
import { crearParque } from './parque.js';
import { crearVecindario } from './vecindario.js';

const wood=[.79,0,0,7],stone=[.87,0,0,10],light=[.29,1.2,0,-1],metal=[.33,0,.38,-1];
const black=0x29383c,honey=0xa36944,ivory=0xf4e0be,green=0x146758;
const {cos,sin,PI}=Math,TAU=2*PI;
export function crearBarrio(ctx){
 const {T,calidad,poner,solido,somS,tirar,solidoI}=ctx;
 const rnd=azar(271218),lite=calidad==='baja',signs=[],shops=[];
 let g=new Malla();
 const box=(x,y,z,w,h,d,c,m,giro=0)=>g.caja(x,y,z,w,h,d,lin(c),{m,giro,abajo:.78});
 const rod=(path,r,c,m,steps=8)=>g.tubo(path,r,steps,lin(c),{m,cierra:true});
 function ball(x,y,z,r,h,c,m,steps=7){
  rod([[x,y-h,z],[x,y-h*.57,z],[x,y,z],[x,y+h*.63,z],[x,y+h,z]],[r*.18,r*.83,r,r*.78,r*.15],c,m,steps);
 }
 function batch(name,shadow=true){
  const mesh=new T.Mesh(g.geometria(T),solido);
  mesh.name=name;mesh.receiveShadow=true;poner(mesh,{sombraCon:shadow?somS:null});g=new Malla();return mesh;
 }
 function sign(a,y,z,w,h,main,subtitle,color,store=-1){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=176;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:tex}),panel=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  panel.position.set(a,y,z);panel.rotation.y=PI;panel.name='rotulo-'+main;
  poner(panel);tirar.push(mat,tex);
  const p=canvas.getContext('2d');let previous;
  const paint=on=>{
   if(on===previous)return;previous=on;
   fascia(p,main,subtitle,color,store,on);
   tex.needsUpdate=true;
  };
  paint(true);signs.push({paint,mat,store});
 }
 const pots=[];
 function plant(x,y,z,r){
  rod([[x,y,z],[x,y+.48,z],[x,y+.53,z]],[r*.69,r,r*1.06],0xae5837,stone,12);
  rod([[x,y+.51,z],[x,y+.537,z]],r*.976,0x4e3929,undefined,24);
  const id=pots.length;
  pots.push({x,y:y+.53,z,s:.96,ry:id*1.9,c:[0xffb934,0xfb4e3b,0xff86a1,0xffebae][id]});
  // Keep the seed sequence of produce and unrelated scenery unchanged.
  for(let i=0;i<48;i++)rnd();
  rod([[x,y+.452,z],[x,y+.477,z]],[r*1.047,r*1.07],0xffb066,stone,24);
  // Model the open rim as a ring, leaving dark earth visible inside.
  const lip=Array.from({length:33},(_,j)=>[x+r*1.013*cos(j*TAU/32),y+.529,z+r*1.013*sin(j*TAU/32)]);
  rod(lip,.021,0x994d33,stone,8);
 }
 // The sea-facing market on the northern edge of the park.
 for(const [idx,a] of [.3,-7.3].entries()){
  const fruit=!idx,accent=fruit?green:0x244865,trim=fruit?0xe99538:0x57b4bb;
  const X=(x,y,z,w,h,d,c,m)=>box(a+x,y-.39,z+70,w,h,d,c,m);
  const print=printShop(ctx,a,fruit);
  const fixtures={g,a,fruit,X,rod,ball,box,accent,trim,wood,metal,ivory,lite,print};
  X(0,-.086,2.05,7.58,.17,7.48,0xd3c8af,stone);
  for(let j=0;j<14;j++)X(0,.004,.19+.41*j,6.96,.009,.397,j%2?0xd5c29f:0xe3ccb0,stone);
  X(0,1.81,5.68,7.4,3.7,.22,accent);
  X(0,3.57,2.53,7.56,.2,6.54,ivory,stone);
  X(0,3.74,2.53,7.58,.12,6.57,accent);
  for(const s of [-1,1]){
   X(s*3.55,1.78,2.77,.25,3.61,5.86,ivory,stone);
   X(s*3.34,1.45,0,.33,3.08,.44,accent);X(s*1.35,1.31,0,.13,2.66,.19,accent);
   X(s*2.31,.33,0,2,.66,.16,accent);
   for(let k=0;k<13;k++)X(s*(1.43+k*.145),.31,-.113,.08,.6,.065,honey,wood);
   X(s*2.31,.68,-.11,2.04,.07,.35,ivory,stone);
   X(s*2.31,2.43,-.02,2,.085,.18,trim);
   X(s*2.31,1.51,0,.055,1.65,.14,accent);
   // Keep the district seed stable when changing the merchandise.
   for(let i=0;i<(fruit?2:5)*(lite?10:19);i++)rnd();
   for(const z of [1.2,3.55]){
    X(s*1.47,3.18,z,.024,.67,.024,black);rod([[a+s*1.47,2.55,z+70],[a+s*1.47,2.31,z+70]],[.04,.255],trim,metal,16);
    ball(a+s*1.47,2.28,z+70,.119,.091,0xffe098,[.38,-2,0,-1]);
   }
   plant(a+s*3.24,-.39,68.83,.29);
  }
  X(0,3.09,-.44,7.44,.98,.51,accent);
  sign(a,2.71,69.295,5.25,.88,fruit?'פרי הדר':'מכולת הים',fruit?'פירות וירקות  ·  בת ים':'המכולת השכונתית  ·  בת ים',fruit?'#12574d':'#203e55',idx);
  // A canvas canopy drapes over a bowed brass rod, not a flat decal.
  for(let j=0;j<24;j++){
   const x=a-3.6+.3*j,c=j%2?ivory:fruit?0xc46335:0x388e95;
   const p=(f,d)=>[x+d,2.31-.42*f-.08*sin(f*PI),69.58-f*1.13];
   for(let k=0;k<4;k++){
    const f=k/4,u=(k+1)/4,ps=[p(f,0),p(f,.302),p(u,.302),p(u,0)];
    g.cara(...ps,lin(c));g.cara(...ps.reverse(),lin(c));
   }
   X(x-a+.15,2.21,-1.55,.301,.158,.035,c);
  }
  if(fruit)for(let i=0;i<216;i++)rnd();
  furnishMarket(ctx,fixtures);
  sign(a,2.24,75.35,3.65,.625,fruit?'פירות וירקות':'חלב ומשקאות',fruit?'טרי בכל בוקר  •  ישירות מהמשק':'מוצרי חלב  •  מיצים  •  שתייה קרה',fruit?'#1e5a4a':'#1b3447');
  X(1.54,.46,2.73,1.46,.92,1.44,accent);X(1.54,.94,2.73,1.56,.082,1.55,honey,wood);
  for(let k=0;k<12;k++)X(.88+k*.12,.45,1.99,.06,.81,.05,0xaf7649,wood);
  X(1.86,1.07,2.38,.4,.17,.33,black);X(1.86,1.235,2.34,.386,.192,.06,black);
  X(1.86,1.235,2.303,.342,.143,.012,0x92d5c7,[.46,-.42,0,-1]);
  for(const s of [-1,1]){
   const x=s*2.03;
   X(x,.36,-.87,1.62,.74,.82,accent);
   for(let k=0;k<4;k++)X(x,.18*k+.15,-1.31,1.64,.119,.048,honey,wood);
   for(let k=0;k<3;k++){
    const row=k*.26-1.135,h=.76+.123*k;
    X(x,h,row,1.64,.12,.282,honey,wood);
    for(let i=0;i<10;i++){
     let p=x+(i-4.5)*.155,c=(fruit?[0xd9341c,0xfaa01b,0xb3bb28,0xe36917,0xf58c0d,0xffa11d]:[0xc38746,0xc7975d,0xd1ae61,0xe5ae63,0xab6e35,0xdabb7f])[k+(s>0?3:0)];
     if(fruit){
      ball(a+p,h-.241,70+row,.068+.01*rnd(),.065+.023*rnd(),c);
      if(!lite&&i%2===0)ball(a+p+.032,h-.168,70+row,.037,.016,green);
     }else{
      const p0=a+p;
      if(s<0){
       // Individual pastry rows, distinct from the upright baguette display.
       const h0=h-.264;
       ball(p0,h0,70+row,.072,.06,c,wood,8);
       if(!lite)for(let j=0;j<4;j++){
        const dx=.034*cos(1.4*j),dz=.043*sin(1.4*j);
        ball(p0+dx,h0+.054,70+row+dz,.008,.004,ivory,undefined,4);
       }
       continue;
      }
      if(k===2&&i%2===0){
       // Braided golden loaves in the upper baskets.
       for(let j=0;j<5;j++){
        const pos=p0-.027+j*.043;
        ball(pos,h-.243+(j===0||j===4?-.016:0),70+row+(j%2?.032:-.023),.061,.065,0xc48237,undefined,lite?6:9);
       }
       continue;
      }
      if(k===2)continue;
      const k0=h-.31, z0=70+row;
      rod([[p0,k0,z0],[p0,k0+.087,z0+.023],[p0,k0+.228,z0+.082],[p0,k0+.281,z0+.1],[p0,k0+.29,z0+.1]],[.05,.072,.077,.044,.016],c,undefined,lite?6:10);
      if(!lite)for(let cut=0;cut<3;cut++){
       const z1=z0-.04+.021*cut,y1=k0+.125+.047*cut;
       rod([[p0-.033,y1-.012,z1+.01],[p0,y1,z1],[p0+.038,y1+.015,z1+.019]],[.004,.009,.004],0xffdc93,undefined,4);
      }
     }
    }
   }
  }
  const fan=fitStall(ctx,fixtures);
  shops.push({fan,vapor:fruit?null:steam(ctx,a),ink:print.finish(),open:true});
  batch(fruit?'פרי הדר':'מכולת הים');
 }
 // Park furniture follows the two existing paths. The fountain occupies
 // the centre of the round paved area, leaving a 1.5 m walking ring.
 for(let x=-23;x<26;x+=8){
  const z=46+7*sin(x*.085),y=altura(x,z+2.06),b=altura(x,z-2.16);
  rod([[x,y-.2,z+2.06],[x,y+.34,z+2.06],[x,y+3.17,z+2.06]],[.12,.074,.051],black,metal);
  ball(x,y+3.24,z+2.06,.197,.287,0xffcc81,light,12);
  rod([[x,y+3.45,z+2.06],[x,y+3.61,z+2.06]],[.31,.036],black,metal);
  if(x===9)continue; // An existing bench already serves this point.
  for(const s of [-1,1])box(x+s*.76,b+.14,z-2.16,.12,.62,.54,black);
  for(let i=0;i<5;i++)box(x,b+.48,z-2.39+i*.117,2.04,.052,.102,honey,wood);
  for(let i=0;i<4;i++)box(x,b+.55+i*.114,z-2.45,2.04,.088,.066,honey,wood);
  for(const s of [-1,1])box(x+s*.76,b+.68,z-2.48,.065,.49,.071,black);
 }
 const fy=altura(15,58);
 rod([[15,fy-.46,58],[15,fy+.4,58],[15,fy+.54,58]],[2.13,2.13,2.2],0xe8d5b7,stone,40);
 // Water, spillways and mosaic are generated in parque.js.
 const park=crearParque(ctx);
 for(let j=0;j<8;j++){
   const a=TAU*j/8,x=-14+6.48*cos(a),z=34+6.48*sin(a);
   if(Math.abs(z-39)<1.75)continue;
   const y=altura(x,z);
   rod([[x,y-.1,z],[x,y+3.72,z]],.056,black,metal);
   const next=TAU*(j+1)/8,nx=-14+6.48*cos(next),nz=34+6.48*sin(next);
   if(Math.abs(nz-39)<1.75)continue;
   const line=Array.from({length:13},(_,i)=>{const t=i/12;return [x+(nx-x)*t,y+3.7+(altura(nx,nz)-y)*t-.54*sin(t*PI),z+(nz-z)*t]});
   rod(line,.012,black,undefined,4);
   for(const p of line.filter((_,i)=>i%2))ball(...p,.061,.091,0xffc97a,light);
 }
 batch('Park · fountain, lights and benches');
 // Timber pier on piles and a transverse viewing platform.
 for(let n=0;n<220;n++){
  const z=-83.1-.2*n,y=-6.68-.41*Math.max(0,Math.min(1,(z+90)/7));
  box(7,y-.088,z,3.78,.174,.196,rnd.de([0xb4815c,0xad794d,0x9d6946]),wood);
 }
 for(let n=0;n<109;n++)box(-3.8+n*.2,-6.765,-128.94,.195,.17,4.02,rnd.de([0xa97852,0xad7751]),wood);
 for(const s of [-1,1]){
  for(let j=0;j<12;j++){
   const z=-84-j*3.82,x=7+1.76*s;
   box(x,-7.13,z,.19,2.63,.19,0x6e503b,wood);
   box(x,-5.79,z,.205,.134,.205,0xffda9a,light);
   if(j<11)for(const h of [-6.25,-5.97])rod([[x,h,z],[x,h-.071,z-1.91],[x,h,z-3.82]],.028,0xdec5a7);
  }
  for(let j=0;j<4;j++){
   const z=-103-j*6.82;
   box(7+s*7.7,-6.94,z,11.82,.235,1.17,honey,wood);
   for(const r of [3.5,8,12.85]){box(7+s*r,-7.19,z,.23,1.88,.23,black);box(7+s*r,-6.2,z,.25,.13,.25,s>0?0x6edaba:0xff6142,light)}
  }
 }
 for(let i=0;i<=10;i++){
  const x=7+(i-5)*2.13;box(x,-7.29,-130.81,.18,3.18,.18,0x76594a,wood);
  if(i<10)for(const y of [-6.21,-5.8])box(x+1.065,y,-130.81,2.14,.085,.077,ivory,wood);
  if(i%2===0)ball(x,-5.65,-130.81,.124,.135,0xffda9a,light);
 }
 batch('Marina · walkway and moorings',false);
 const boats=[];
 for(const striped of [false,true]){
  const n=lite?2:4,geo=velero(striped).geometria(T),mesh=new T.InstancedMesh(geo,solidoI,n);
  geo.setAttribute('aTinte',new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3));
  mesh.name='Moored sailing boats';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(7,0,-115),32);poner(mesh);boats.push(mesh);
 }
 const garden=jardinCostero(ctx,pots),neighbors=crearVecindario(ctx),o=new T.Object3D();
 function actualizar(t){
   neighbors.actualizar(t);park.actualizar(t);
   // The shared clock already handles reduced motion and pauses.
   for(const shop of shops)if(shop.fan&&shop.open)shop.fan.rotation.y=t*PI*1.2;
   boats.forEach((m,k)=>{
    for(let i=0;i<m.count;i++){
     const j=i*2+k,s=j%2?1:-1,f=j*.91+t*.85;
     o.position.set(7+s*7.31,NIVEL_MAR+.09*sin(f),-106.4-Math.floor(j/2)*6.82+(j>=6?-1:0));
     o.rotation.set(.064*sin(f+.7),s>0?0:PI,.027*cos(f*.8));o.scale.setScalar(.72+.045*((j*7)%4));o.updateMatrix();m.setMatrixAt(i,o.matrix);
    }m.instanceMatrix.needsUpdate=true;
   });
 }
 return {actualizar,info:()=>({...neighbors.info(),jardin: garden,parque:park.info()}),aplicar(q,l){
  neighbors.aplicar(q,l);park.aplicar(q);
  for(const {paint,store,mat} of signs){
    const day=q.minuto/60,open=store<0||day>=6&&day<(store?23:20);
    paint(open);mat.color.setScalar(open?.97:.34);
    if(store>=0){shops[store].open=open;if(shops[store].vapor)shops[store].vapor.visible=open;shops[store].ink.color.setScalar(open?.91:.26)}
  }
 }};
}
