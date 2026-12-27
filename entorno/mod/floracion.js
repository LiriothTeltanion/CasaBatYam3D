import {cultivar} from './jardineras.js';
// Flowering along the coast and at home.
// A single art-directed atlas per quality tier. Local, deterministic, mipmapped.
// Red carries branching veins, green the radial folds, blue the surface grain.
import {Malla,azar,lin,material} from './comun.js';
import {altura,JARDINERAS} from './terreno.js';
const {cos,sin,PI}=Math, TAU=2*PI;
const atlas=new WeakMap();
export function nervios(T,U,calidad,tirar){
 if(atlas.has(U))return atlas.get(U);
 const w={ultra:2048,alta:1024,media:512,baja:256}[calidad],h=Math.min(w*2,2048);
 const c=document.createElement('canvas'); c.width=w;c.height=h;
 const k=c.getContext('2d',{alpha:false}),r=azar(1901);
 k.scale(w/1024,h/2048);
 k.fillStyle='#322e18';k.fillRect(0,0,1024,2048);
 k.globalCompositeOperation='lighter';k.lineCap='round';
 function stroke(x,y,a,b,X,Y,width,tone){
  k.strokeStyle=tone;k.lineWidth=width;
  k.beginPath();k.moveTo(x,y);k.quadraticCurveTo(a,b,X,Y);k.stroke();
 }
 for(const side of [-1,1]){
  for(let j=-3;j<=17;j++){
   const y=125*j+r()*33,reach=r.entre(220,358);
   const vein=t=>[512+side*512*t,y+reach*(1.55*t-.55*t*t)];
   for(const [d,tone] of [[22,'#180000'],[6,'#640000'],[2,'#370000']])
    stroke(...vein(0),512+256*side,y+.775*reach,...vein(1),d,tone);
   for(let f=1;f<9;f++){
    const [x,z]=vein((f+r()*.63)/10);
    stroke(x,z,x+side*43,z+132,x+side*98,z+176,3,'#3a0000');
    stroke(x,z,x+side*88,z+39,x+side*168,z+35,1.6,'#260000');
   }
  }
  for(let j=0;j<55;j++){
   const d=side*(j+r())*10;
   stroke(512+d*.4,0,512+d*1.4,962,512+d,2048,j%4?3:12,j%4?'#003200':'#004900');
  }
 }
 for(const width of [36,19,9])stroke(512,0,512,970,512,2048,width,'#4c0000');
 k.fillStyle='#000044';
 for(let j=0;j<w*4;j++)k.fillRect(r()*1024,r()*2048,2+r()*5,3+r()*10);
 const tex=new T.CanvasTexture(c);
 tex.name='Veins and silk';tex.flipY=false;tex.anisotropy=calidad==='baja'?1:4;
 const state={uNervio:{value:tex}};tirar.push(tex);atlas.set(U,state);return state;
}

// Smooth, cupped, overlapping petals. Rotate the flower on a tilted disc so
// every flower looks in a slightly different direction. Use the same stem
// coordinates for the calyx, the pollen ring and the base of every petal.
function corolla(g,base,R,az,tilt,color,count,bands,dark){
 const [x,y,z]=base,dx=cos(az),dz=sin(az),ct=cos(tilt),st=sin(tilt);
 const local=(u,v,w)=>[x+R*(dx*(ct*u+st*w)-dz*v),y+R*(ct*w-st*u),z+R*(dz*(ct*u+st*w)+dx*v)];
 const tone=lin(color),skin=[.48,2,0,-1];
 for(let k=0;k<count;k++){
  const a=k*TAU/count+.12,root=g.nv;
  for(let b=0;b<=bands;b++){
   const t=b/bands,s=.54+.54*sin(PI*t*.96);
   for(const wing of [-1,0,1]){
    const angle=a+wing*.72*s,rad=.037+t*(.93-.11*(k%2))*(1.-.17*wing*wing*t*t);
    const u=rad*cos(angle),v=rad*sin(angle),w=.18*sin(t*2.8)+(.18+.1*(k%2))*t+.13*s*wing*wing;
    const nx=st-.48*ct*u,ny=ct+.48*st*u;
    const tint=tone.map((e,i)=>e*(.46+.64*t)+.037*t*t+(i===0?.024:0));
    g.v(...local(u,v,w),nx*dx+.48*dz*v,ny,nx*dz-.48*dx*v,tint,wing,t,.72+.28*t,skin);
   }
   if(b<bands){const i=root+3*b;g.q(i,i+1,i+4,i+3);g.q(i+1,i+2,i+5,i+4)}
  }
 }
 const disk=dark?0x322335:0xffc346;
 g.tubo([base,local(0,0,.24),local(0,0,.36)],[R*.13,R*.22,R*.11],bands+3,lin(disk),{cierra:true});
 if(bands>3)for(let k=0;k<9;k++){
  const a=k*TAU/9,u=.23*cos(a),v=.23*sin(a);
  g.tubo([local(u*.64,v*.64,.11),local(u,v,.29),local(u,v,.36)],[.012*R,.037*R,.017*R],3,lin(dark?0x69517b:0xffdf7a));
 }
}

// The pot batch and the park batch share a material. Only the park uses
// instancing. Vertical displacement is measured from the soil, even upstairs.
export function floracion({T,U,calidad,poner,tirar,lista,grupo}){
 const low=calidad==='baja',high=calidad==='alta'||calidad==='ultra',fine=calidad==='ultra';
 const r=azar(388),infos={anemonas:0,espigas:0,floresMaceta:0,bracteasEnVuelo:0};
 const mat=material(T,U,{nombre:'Mediterranean bloom',lado:T.DoubleSide,
  decl:'varying vec4 vBloom; varying vec2 vBud; varying float vSkin;',
  declV:'attribute vec4 aColor, aMat;',
  declF:'uniform sampler2D uNervio;',uniformes:nervios(T,U,calidad,tirar),
  antes:`
   vBloom=vec4(aColor.rgb*aColor.rgb,aColor.a);vBud=uv;vSkin=aMat.y;
   #ifdef USE_INSTANCING_COLOR
     if(aMat.y>1.5)vBloom.rgb*=instanceColor;
   #endif
  `,
  mover:`
   #ifdef USE_INSTANCING
    vec3 anchor=M[3].xyz;
    float h=max(0.,W.y-anchor.y);
   #else
    vec3 anchor=vec3(aMat.z,aMat.w,0.);
    float h=max(0.,W.y-anchor.y);
   #endif
   float gust=sin(uTiempo*2.45+.73*anchor.x+.52*anchor.z)+.28*sin(uTiempo*4.8+anchor.z);
   W.xz+=uViento.xy*gust*(.026+.108*uViento.z)*h*h;
  `,
  cuerpo:`
   vec3 alb=vBloom.rgb;
   vec3 detail=texture2D(uNervio,vec2(.5+.5*vBud.x,vBud.y)).rgb;
   if(vSkin>.5){
    float fiber=mix(detail.r,detail.g,step(1.5,vSkin));
    alb*=.83+.61*fiber+.19*detail.b+.11*smoothstep(.64,1.,abs(vBud.x));
    if(vSkin>1.5)alb+=vec3(.23,.14,.09)*(1.-smoothstep(.0,.14,abs(vBud.y-.32)));
   }
   if(dot(N,V)<0.)N=-N;
   float shade=min(sombraCasa(),sombraLejana(vP,N));
   col=iluminar(alb,N,V,vP,.58-uHumedad*.19,.022,vBloom.a,.51,shade)+luzCasa(alb,N);
   col+=alb*(.071-.047*uNoche);
  `});
 tirar.push(mat);
 infos.avesDelParaiso = cultivar({T,calidad,mat,grupo,tirar});
 const g=new Malla();
 const flower=[.034,.76,-.029];
 g.tubo([[0,0,0],[-.034,.43,-.012],flower],[.008,.006,.004],low?3:5,lin(0x588339));
 const leaves=low?4:9;
 for(let i=0;i<leaves;i++){
  const a=2.39996*i,dx=cos(a),dz=sin(a),h=i<leaves-3?.079:.443,L=r.entre(.122,.24);
  const start=g.nv,n=low?2:4,tone=lin(r.de([0x537433,0x568b43,0x328055,0x6a913e]));
  for(let j=0;j<=n;j++){
   const t=j/n,s=sin(t*PI),x=(h>.3?-.033:-.009)+dx*L*t,z=(h>.3?-.012:0)+dz*L*t;
   for(const w of [-1,0,1])g.v(x-w*dz*.044*s,h+.085*t+.066*s+.014*w*w*s,z+w*dx*.044*s,
    -.3*dx+t*dx,.82,-.3*dz+t*dz,tone,w,t,.49+.49*t,[.6,1,0,-1]);
   if(j<n){const q=start+j*3;g.q(q,q+1,q+4,q+3);g.q(q+1,q+2,q+5,q+4)}
  }
 }
 corolla(g,flower,.091,1.17,.52,0xfff9f3,6,low?2:fine?7:5,true);
 const points=[];
 function drift(cx,cz,count,span,height,y=null){
  const tone=r.de([0xe42029,0xf43b42,0xf77464,0xec2446,0xdb293b,0x7561dc]);
  for(let j=0;j<count;j++){
   const x=cx+r.entre(-span,span),z=cz+r.entre(-.22,.22);
   if(z>23&&(Math.abs(x-5-9*sin(.07*z))<1.81||Math.abs(z-46-7*sin(.085*x))<1.98||Math.hypot(x-15,z-58)<4.38))continue;
   points.push([x,y??altura(x,z)-.027,z,height*r.entre(.68,1.14),r()<.82?tone:0xfff8dc]);
  }
 }
 for(const [x,z] of [[6.85,52.6],[8.1,47.61],[9.28,48.02],[10.44,54.48],[14.85,50.18],[4.03,45.46],[4.44,51.35],[-16,27.39],[-10.4,28.32],[20,57.1],[-9.3,63.71],[2.23,63.71]]){
  drift(x,z,low?3:high?9:5,.66,1.07);
 }
 if(!low)for(let x=-22;x<=22;x+=2.8){
  const z=46+7*sin(.085*x)+(r()<.5?2.67:-2.67);
  if(Math.hypot(x+14,z-34)>7.2)drift(x,z,fine?9:5,.59,.91);
 }
 for(const x of [-8.6,-6.13,-3.24,-1.45,2.18,3.91])drift(x,8.74,low?2:high?6:4,.44,.78,-.072);
 if(!low)for(const x of JARDINERAS){
  if(Math.abs(x)<(fine?120:70))drift(x,-23.3,high?10:5,1.04,.86,-.11);
 }
 const mesh=new T.InstancedMesh(g.geometria(T),mat,points.length),obj=new T.Object3D();
 points.forEach(([x,y,z,s,c],i)=>{
  obj.position.set(x,y,z);obj.rotation.y=r()*TAU;obj.scale.set(s,s,s);obj.updateMatrix();
  mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color(c));
 });
 mesh.name='Promenade anemones';mesh.receiveShadow=true;poner(mesh);tirar.push(mesh);infos.anemonas=points.length;

 // Pots from the house survey. Keep the existing leaf atlases underneath.
 if(!low){
  const pot=new Malla(),stalk=lin(0x739556),spike=[0xa68ee4,0x8571d5,0x9071cb,0x7360bc,0xc6a3fb];
  for(const h of lista){
   const {tipo,x,y,z,radio,alto}=h;
   if(!['lavanda','geranio','tomillo'].includes(tipo))continue;
   const lavender=tipo==='lavanda',thyme=tipo==='tomillo';
   const startIndex=pot.nv;
   const n=lavender?(fine?12:high?8:4):high?8:5;
   for(let j=0;j<n;j++){
    const a=j*2.39996+.26+x,dx=cos(a),dz=sin(a),H=alto*r.entre(.75,1.04),R=r.entre(.3,1.13)*radio;
    const stem=t=>[x+dx*R*t,y+H*t,z+dz*R*t];
    pot.tubo([stem(0),stem(.56),stem(1)],[.003,.002,.0016],4,stalk);
    if(lavender){
     infos.espigas++;
     // A whorl of individual violet florets at each node.
     for(let b=0;b<7;b++){
      const t=.744+.042*b,l=H*(.034-.0029*b);
      const [X,Y,Z]=stem(t);
      for(let q=0;q<3;q++){
       const phi=a+b*1.37+q*TAU/3;
       const tip=(d,f)=>[X+l*d*cos(phi),Y+l*f,Z+l*d*sin(phi)];
       const c=lin(r.de(spike));
       pot.tubo([[X,Y,Z],tip(.66,.54),tip(1.03,1.33)],[.24*l,.46*l,.19*l],4,c,{cierra:true});
       if(high&&q!==1){
        const p=tip(1.22,1.6),s=.35*l;
        pot.cara(tip(.76,.83),[p[0]-.6*s,p[1],p[2]+s],tip(1.52,1.84),[p[0]+s,p[1],p[2]-.51*s],lin(0xc0a1ee));
       }
      }
     }
    }else{
     const n=thyme?3:6;
     for(let j=0;j<n;j++){
      const a=j*TAU/n,rad=alto*(thyme?.073:.092);
      const top=stem(1),p=[top[0]+rad*cos(a),top[1]+rad*.75,top[2]+rad*sin(a)];
      pot.tubo([top,p],[.0017,.001],3,stalk);
      corolla(pot,p,rad*.78,a,.65,thyme?r.de([0xffe4ef,0xec90bb,0xfffbe7]):r.de([0xff3b4f,0xec1d41,0xda1933,0xff6c7a]),5,thyme?2:4,false);
      infos.floresMaceta++;
     }
    }
   }
   // Anchor this whole clump to its declared pot, never to world zero.
   for(let k=startIndex;k<pot.nv;k++){pot.a[4*k+2]=x;pot.a[4*k+3]=y}
  }
  if(pot.nv){
   const pots=new T.Mesh(pot.geometria(T),mat);
   pots.name='Pots · lavender, geranium and thyme';pots.receiveShadow=true;poner(pots);
  }
 }
 // Dry bracts detach from the trellis and tumble in the breeze. Each is
 // a folded 3D leaf with its own phase and terminal velocity. No CPU loop.
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const n=fine?76:high?46:0;let fall=null;
 if(n&&!reduced?.matches){
  const sheet=new Malla(),seeds=[];
  for(let i=0;i<n;i++){
   const x=r.entre(6.86,14.88),z=46+7*sin(.085*x)+r.entre(-1.93,1.93);
   const shape=[.51,0,r(),r.entre(.108,.189)],size=r.entre(.021,.045);
   const tone=lin(r.de([0xff4778,0xf55374,0xff9eaf,0xed2866,0xfa88c2])),b=sheet.nv;
   for(const [dx,dy,dz] of [[-1,0,0],[-.22,.12,-.68],[0,-.29,0],[-.12,.08,.65],[.51,.27,.42],[1,.46,0],[.51,.02,-.53]]){
    sheet.v(dx*size,dy*size,dz*size,0,1,0,tone,dx,dz,1,shape);
    seeds.push(x,3.09,z,altura(x,z));
   }
   for(const [u,v] of [[0,1],[1,6],[6,5],[5,4],[4,3],[3,0]])sheet.t(b+2,b+u,b+v);
  }
  const geo=sheet.geometria(T);
  geo.setAttribute('aSource',new T.Float32BufferAttribute(seeds,4));
  geo.boundingSphere=new T.Sphere(new T.Vector3(10.7,1.3,51.3),12);
  const dust=material(T,U,{nombre:'Bracts in the wind',lado:T.DoubleSide,
   decl:'varying vec3 vPaper;',declV:'attribute vec4 aMat,aColor,aSource;',
   antes:`
    float t=fract(aMat.z+uTiempo*aMat.w);
    float angle=6.283*(aMat.z+2.*t)+sin(t*13.5);
    mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    p*=smoothstep(0.,.085,t)*(1.-smoothstep(.88,1.,t));
    p.xy=spin*p.xy;p.xz=spin*p.xz;n.xy=spin*n.xy;n.xz=spin*n.xz;
    p.xz+=aSource.xz+uViento.xy*(.24+uViento.z*2.35)*t+vec2(.21*sin(angle),.14*cos(angle));
    p.y+=mix(aSource.y,aSource.w+.008,t*(.58+.42*t))+.07*sin(2.*angle)*(1.-t);
    vPaper=aColor.rgb*aColor.rgb;
   `,
   cuerpo:`
    if(dot(N,V)<0.)N=-N;
    col=iluminar(vPaper,N,V,vP,.61,.02,.91,.57,min(sombraCasa(),sombraLejana(vP,N)))+vPaper*.06;
   `});
  fall=new T.Mesh(geo,dust);fall.name='Bracts in the wind';fall.receiveShadow=true;poner(fall);tirar.push(dust);
 }
 return {
  aplicar(q){
   if(fall)fall.visible=!reduced?.matches&&q.viento>2&&(q.lluvia??0)<.42;
   infos.bracteasEnVuelo=fall?.visible?n:0;
  },
  info:()=>({...infos,textura:mat.uniforms.uNervio.value.image.height})
 };
}

