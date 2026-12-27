// A ribbon of salt-tolerant beds and a flowering trellis.
// Foliage uses world-space gusts. Every bract on a twig shares the same bend.
import {Malla,azar,lin,material} from './comun.js';
import {nervios} from './floracion.js';
import {altura} from './terreno.js';

const {cos,sin,PI,hypot}=Math,TAU=2*PI;
const path=x=>46+7*sin(.085*x);
const vinePalette=[0xf53677,0xdc206a,0xff668f,0xeb466d,0xd32059];
const leafPalette=[0x558338,0x3e733c,0x739632,0x718c42,0x376743];
const gravel=[0xc6ad84,0xb7a68e,0xcdb693,0xa5947a];

export function parterres(ctx,hard){
 const {T,U,calidad,poner,tirar}=ctx;
 const low=calidad==='baja',fine=calidad==='ultra',medium=calidad==='media';
 const g=new Malla(),r=azar(6519),beds=[];
 const blade=[.62,0,0,-1],petal=[.44,1,0,-1];
 const counts={ramas:0,bracteas:0,limonium:0,onagras:0,gramineas:0};
 // A folded lance, two independently lit faces. Geometry is explicitly
 // tapered to avoid transparent cards, especially when viewed from above.
 function spear(a,b,w,c,mat=blade,roll=r()*TAU,fold=.27){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const tx=cos(roll)*w,ty=sin(roll*2)*w*.48,tz=sin(roll)*w;
  const mid=[x+.49*dx,y+.49*dy+w*fold,z+.49*dz];
  const left=[mid[0]-tx,mid[1]-ty,mid[2]-tz],right=[mid[0]+tx,mid[1]+ty,mid[2]+tz];
  const l=lin(c),base=g.nv;
  // Use a cupped silhouette for petals, with finer tessellation on the
  // closest and broadest bracts. Three parallel curves meet at both tips.
  if(!low&&w>.028){
   const blossom=mat===petal,wide=blossom&&w>.042;
   const bands=medium?3:wide?(fine?8:5):fine?5:blossom?4:3;
   const wings=wide&&!medium?[-1,-.5,0,.5,1]:[-1,0,1],cols=wings.length;
   for(let j=0;j<=bands;j++){
    const t=j/bands,s=sin(t*PI),shape=blossom?
       Math.max(0,sin(PI*t**1.28))**.49:Math.max(0,s)**.72*(.87+.22*t);
    for(const wing of wings){
      const v=wing*shape,edge=Math.abs(wing);
      const curl=blossom?.22*wing*wing+.064*sin(4*t+roll+5*wing):.26*edge;
      const X=x+t*dx+v*tx,Y=y+t*dy+v*ty+shape*w*(curl+fold),Z=z+t*dz+v*tz;
      const bend=blossom?.17+.36*t:.09;
      g.v(X,Y,Z,-cos(roll)*wing*.45-sin(roll)*bend,.88,-sin(roll)*wing*.45+cos(roll)*bend,
        l.map(k=>k*(.47+.66*t+.085*edge)),wing,t,.69+.31*t,mat);
    }
    if(j<bands){
     for(let c=0;c<cols-1;c++){const i=base+j*cols+c;g.q(i,i+cols,i+cols+1,i+1)}
    }
   }
   return;
  }
  for(const [p,s] of [[a,.58],[left,1],[mid,.77],[right,.9],[b,1.18]]){
    const d=p===left?-1:p===right?1:0;
    g.v(...p,cos(roll)*d*.55,.87,sin(roll)*d*.55,l.map(v=>v*s),d,p===a?0:p===b?1:.5,.97,mat);
  }
  g.t(base,base+1,base+2);g.t(base+1,base+4,base+2);
  g.t(base,base+2,base+3);g.t(base+3,base+2,base+4);
 }
 // Woody bougainvillea with papery three-bract clusters and white throats.
 function twig(x,y,z,a,len,drop){
  const tip=t=>[x+len*t*cos(a),y+sin(t*PI)*.12-drop*t**2,z+len*t*sin(a)];
  const k=low?4:fine?10:7;
  g.tubo([tip(0),tip(.35),tip(.68),tip(1)],[.016,.011,.007,.003],4,lin(0x60482a));
  counts.ramas++;
  for(let j=0;j<k;j++){
   const u=tip((j+.64)/k),b=a+j*2.4,dx=cos(b),dz=sin(b);
   spear(u,[u[0]+dx*.194,u[1]+r.entre(-.06,.12),u[2]+dz*.194],.072,r.de(leafPalette),blade,b+PI/2);
   if(j<k*.34||r()<.28)continue;
   const p=[u[0]+dx*.075,u[1]+.054,u[2]+dz*.075];
   for(let i=0;i<3;i++){
    const angle=b+i*TAU/3;
    spear(p,[p[0]+cos(angle)*.099,p[1]+.054+r()*.044,p[2]+sin(angle)*.099],.052,r.de(vinePalette),petal,angle+PI/2);
    counts.bracteas++;
   }
   if(!low)spear(p,[p[0]+.013,p[1]+.092,p[2]+.007],.014,0xffeccc,petal);
  }
 }
 // A vine canopy, layered over the curved timber walkway.
 for(const x of [7.04,10.86,14.6]){
  for(const s of [-1,1]){
   const z=path(x)+s*2.085;
   const bark=Array.from({length:57},(_,j)=>[x+.13*cos(j*.33),altura(x,z)-.13+(3.14-altura(x,z))*j/56,z+.13*sin(j*.33)]);
   hard.tubo(bark,bark.map((_,i)=>.045-.00064*i),6,lin(0x60432d));
   for(let j=4;j<15;j+=low?3:1)twig(...bark[4*j],r()*TAU,r.entre(.23,.58),r()*.29);
  }
 }
 for(let k=0;k<(low?54:fine?220:146);k++){
  const x=r.entre(6.7,15.05),d=(r()<.5?1:-1)*r.entre(.4,2.3);
  const y=3.19+.32*(1-d*d/5.5);
  twig(x,y,path(x)+d,r()*TAU,r.entre(.43,1.19),r.entre(.13,.46)+Math.abs(d)*.114);
 }
 // Grass tufts, blue sea-lavender with cream corollas and four-petalled
 // yellow evening primroses. Plant in drifts rather than random dots.
 function clump(x,z,size,kind){
  const y=altura(x,z)-.039;
  const blades=low?6:kind===0?16:9;
  for(let i=0;i<blades;i++){
   const a=i*2.39996,l=size*r.entre(.17,.52),h=size*r.entre(.12,.55);
   const dx=cos(a),dz=sin(a),tone=r.de([0x487657,0x8e9f4f,0x3c7258,0x71884a,0x729963]);
   const width=size*(kind?.037:.017);
   const pos=t=>[x+dx*(.022+l*t*t),y+h*(1.6*t-.8*t*t),z+dz*(.022+l*t*t)];
   if(low)spear(pos(0),pos(1),width,tone,blade,a+PI/2);
   else{
    let base=g.nv;
    for(let j=0;j<=3;j++){
     const t=j/3,w=width*(1.08-t**2);
     const [px,py,pz]=pos(t);
     for(const s of [-1,1])g.v(px-s*dz*w,py,pz+s*dx*w,-dx*(1-t),.45+t*.55,-dz*(1-t),lin(tone).map(v=>v*(.47+t*.69)),s,t,.67+.33*t,blade);
     if(j<3)g.q(base,base+1,base+3,base+2);base+=2;
    }
   }
  }
  if(!kind){counts.gramineas++;return}
  if(kind===1)counts.limonium++;else counts.onagras++;
  for(let k=0;k<(low?2:4);k++){
   const a=k*2.39996+x,dx=cos(a),dz=sin(a),h=r.entre(.46,.78)*size;
   const base=[x,y,z],stem=[x+.062*dx,y+h*.69,z+.062*dz],top=[x+.154*dx,y+h,z+.154*dz];
   g.tubo([base,stem,top],[.009,.006,.003],low?3:4,lin(0x709245));
   if(kind===1){
    for(let n=0;n<(low?3:6);n++){
     const b=n*2.39996,amount=n*.015,root=[top[0]+amount*cos(b),top[1]-amount*.43,top[2]+amount*sin(b)];
     if(n>2)g.tubo([stem,root],.0035,3,lin(0x597349));
     for(let j=0;j<3;j++){
      const p=b+TAU*j/3;
      spear(root,[root[0]+cos(p)*.045,root[1]+.047,root[2]+sin(p)*.045],.03,r.de([0x8173d9,0x5357b6,0x8c71cc,0x9885e9]),petal,p+PI/2);
     }
     if(!low)spear(root,[root[0],root[1]+.052,root[2]+.018],.012,0xffefd4,petal);
    }
   }else{
    for(let j=0;j<4;j++){
      const p=a+j*PI/2;
      spear(top,[top[0]+cos(p)*.075,top[1]+.037,top[2]+sin(p)*.075],.052,j%2?0xffd542:0xffee8b,petal,p+PI/2,.21);
    }
    spear(top,[top[0]+.01,top[1]+.046,top[2]],.023,0xe39518,petal);
    if(!low&&!medium){
     for(let j=0;j<5;j++){
      const b=j*TAU/5+a,X=top[0]+cos(b)*.016,Z=top[2]+sin(b)*.016;
      g.tubo([top,[X,top[1]+.042,Z],[X,top[1]+.054,Z]],[.0018,.0035,.0025],3,lin(j%2?0xffa116:0xffd230));
     }
    }
   }
  }
 }
 const clear=(x,z)=>Math.abs(x-5-9*sin(.07*z))>1.75&&hypot(x+14,z-34)>6.85&&hypot(x-15,z-58)>4.27;
 for(const s of [-1,1]){
  for(let x=-24;x<25;x+=low?.8:.39){
   const offset=r.entre(2.13,3.42),z=path(x)+s*offset;
   if(!clear(x,z)||s===-1&&Math.abs((x+27)%8-4)<1.17&&offset<3.07)continue;
   const kind=(Math.round(x*1.2)+45)%4;
   clump(x,z,r.entre(.59,1.08),kind>2?0:kind);
   if(kind===2)beds.push([x,z]);
  }
 }
 for(let j=0;j<(low?27:66);j++){
  const a=j*2.39996,dist=r.entre(4.49,6.72),x=15+cos(a)*dist,z=58+sin(a)*dist;
  if(z>54.45)clump(x,z,r.entre(.82,1.41),j%3);
 }
 // Rounded pockets of grass and limestone behind both seats.
 for(const [cx,cz] of [[7.8,47.75],[9.35,47.86],[6.86,52.7],[10.85,54.3],[-16,27.39],[-10.4,28.32],[20,57.1]]){
  for(let j=0;j<(low?7:19);j++){
   const x=cx+r.entre(-.87,.87),z=cz+r.entre(-.61,.61);
   if(!clear(x,z)||Math.abs(z-path(x))<1.95)continue;
   clump(x,z,r.entre(.6,1.05),j%4?0:j%3+1);
   if(j%3===0){
    const y=altura(x,z),d=r.entre(.087,.21);
    hard.tubo([[x,y-.12,z],[x,y+.02,z],[x+.025,y+d*.52,z]],[d*.79,d,d*.49],7,lin(r.de(gravel)),{cierra:true,ondula:(t,b)=>1+.085*sin(b*3.7+t)});
   }
  }
 }
 const mat=material(T,U,{nombre:'parterres',lado:T.DoubleSide,
  declF:'uniform sampler2D uNervio;',uniformes:nervios(T,U,calidad,tirar),
  decl:'varying vec4 vTint; varying float vBract;varying vec2 vBlade;',declV:'attribute vec4 aColor,aMat;',
  antes:'vTint=vec4(aColor.rgb*aColor.rgb,aColor.a);vBract=aMat.y;vBlade=uv;',
  mover:`
    float gust=sin(.98*W.x+.58*W.z+uTiempo*2.2)+.42*sin(1.1*W.x-.5*W.z+uTiempo*3.75);
    float reach=smoothstep(-.06,.67,W.y);
    W.xz+=uViento.xy*(.015+.092*uViento.z)*reach*gust;
  `,
  cuerpo:`
   if(!gl_FrontFacing)N=-N;
   if(N.y<0.)N.y=abs(N.y)*.65;
   N=normalize(N);
   float shade=min(sombraLejana(vP,N),sombraCasa());
   vec3 alb=vTint.rgb;
   float aa=1.-smoothstep(.048,.24,fwidth(vBlade.y));
   vec3 grain=texture2D(uNervio,vec2(.5+.5*vBlade.x,vBlade.y)).rgb;
   if(vBract>0.||vBlade.y>.0){
     float relief=mix(grain.r,grain.g,vBract);
     alb*=.81+.68*relief+.28*grain.b;
     float s=abs(vBlade.x);
     float vein=sin(91.*(vBlade.y-s*.22+.03*s*s));
     alb*=1.+aa*(.061*vein+.18*(1.-smoothstep(.02,.087,s)))+.085*s;
   }
   col=iluminar(alb,N,V,vP,.62-.17*uHumedad,.024,vTint.a,.48,shade)+luzCasa(alb,N);
   col+=alb*(.055+.089*vBract)*(1.-.55*uNoche);
  `});
 const mesh=new T.Mesh(g.geometria(T),mat);
 mesh.name='Bougainvillea, sea lavender and evening primrose';mesh.receiveShadow=true;poner(mesh);tirar.push(mat);
 return {counts,beds};
}

