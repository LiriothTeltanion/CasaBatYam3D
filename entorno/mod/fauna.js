// Bat Yam. One GPU batch per species. All markings use rest-space
// coordinates so the coat stays attached when a head turns or a leg swings.
import {lin, material} from './comun.js';
const cream=0xffefd3, ink=0x221c22, chalk=0xfffcf6;
const plain=[.72,0,0,0], fur=[.79,1,0,0], eye=[.21,0,0,0], feather=[.8,2,0,0];

export function materialFauna(T,U){
 return material(T,U,{nombre:'fauna-costera',vecinas:true,lado:T.DoubleSide,
  decl:'varying vec3 vLocal; varying vec4 vCoat; varying vec2 vType;',
  declV:'attribute vec4 aPaso, aAnda, aColor, aMat; attribute vec3 aTinte;',
  antes:`
   vLocal = aMat.y<-.5?vec3(uv,0.):p; vType = aMat.xy;
   vCoat = vec4(aColor.rgb * aColor.rgb, aColor.a);
   if(aMat.y == 1.) vCoat.rgb *= aTinte;
   float phase = uTiempo * aAnda.x + aAnda.y, t = uTiempo + aAnda.y;
   // The diagonal legs share a beat. A paw plants below its own shoulder.
   if(abs(aPaso.x)==1.){
    float stride = sin(phase)*aPaso.x*aAnda.z;
    float lift = max(0.,cos(phase)*aPaso.x)*aAnda.z;
    float w=clamp((aPaso.z-p.y)/aPaso.z,0.,1.);
    p.x += stride * aPaso.w * w;
    p.y += lift*w*w*aPaso.w*.32;
   }
   if(aPaso.x==2.){
    float weight = smoothstep(.0,.21,length(p.xy-aPaso.yz));
    p.z += weight*.083*sin(t*4.7+weight);
    p.y += weight*.021*sin(t*2.7);
   }
   if(aPaso.x==3.){
    if(aPaso.w>2.5){
     float lift=.62*smoothstep(-.39,.91,sin(t*1.04));
     mat2 fold=mat2(cos(lift),sin(lift),-sin(lift),cos(lift));
     p.xy=fold*(p.xy-vec2(.069,.204))+vec2(.069,.204);n.xy=fold*n.xy;
    }
    float a=.17*sin(t*1.47)+.07*sin(t*3.12);
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    p.xz=turn*(p.xz-vec2(aPaso.y,0.))+vec2(aPaso.y,0.);
    n.xz=turn*n.xz;
    p.y += .006*sin(phase*2.)*aAnda.z;
    if(aPaso.w>.5){
     float peck=(aPaso.w>1.5?.87:.69)*pow(max(.0,sin(t*2.51)),8.);
     mat2 nod=mat2(cos(peck),-sin(peck),sin(peck),cos(peck));
     p.xy=nod*(p.xy-vec2(.036,.17))+vec2(.036,.17);
     n.xy=nod*n.xy;
    }
   }
   if(aPaso.x==4.){
    float k=abs(p.z), s=sign(p.z);
    float flap=smoothstep(-.38,.73,sin(t*1.7))*sin(phase-k*1.35)*.76;
    float a=s*(flap+.14*sin(t*1.23))*smoothstep(.03,.14,k);
    mat2 bend=mat2(cos(a),sin(a),-sin(a),cos(a));
    p.zy=bend*p.zy; n.zy=bend*n.zy;
   }`,
  cuerpo:`
    vec3 alb=vCoat.rgb;
    if(!gl_FrontFacing) N=-N;
    if(vType.y>.5){
     vec3 d=vLocal;
     vec2 uv=(d.xy+vec2(.38,.71)*d.z)*vec2(.8,3.8);
     vec2 fibre=texture2D(uRuido,uv).rg-.5;
     float detail=(vType.y>1.5?.48:1.)*(1.-smoothstep(1.2,9.,length(cameraPosition-vP)));
     if(vType.y<1.5){
       float back=smoothstep(.05,.25,d.y);
       float bands=.5+.5*sin(51.*d.x+7.*sin(11.*d.y+d.z*14.)+fibre.x*.85);
       float stripe=smoothstep(.69,.97,bands)*back;
       alb*=1.-mix(.07,.37,step(.76,vType.x))*stripe;
       alb*=.92+.20*smoothstep(.03,.29,d.y);
     } else {
       if(vType.y>2.5){
        // Black and ivory coverts on the curved wing, without raised bands.
        float shaft=d.x-.7*(d.y-.106)-4.*(d.y-.106)*(d.y-.106);
        float bars=sin(shaft*228.);
        float aa=max(.025,min(1.,fwidth(bars)));
        float ink=smoothstep(.08-aa,.08+aa,bars)*(1.-smoothstep(.006,.023,shaft));
        alb=mix(alb,vec3(.92,.87,.73),ink);
       }
       float shafts=sin(340.*d.z+37.*d.x)*sin(117.*d.x);
       alb*=1.+shafts*.061*detail;
     }
     N=normalize(N+vec3(fibre.x,fibre.y,-fibre.x)*.16*detail);
     alb*=1.+(fibre.x*.36+fibre.y*.2)*detail;
    }
    // A single continuous cornea, dark limbal ring and soft catchlight.
    // The iris coordinates travel with the eye, including the head turn.
    if(vType.y<-.5){
      float r=length(vLocal.xy);
      alb=mix(vec3(.011,.008,.013),alb,(1.-smoothstep(.77,.98,r))*smoothstep(.52,.64,r));
      float glint=1.-smoothstep(.08,.19,length(vLocal.xy-vec2(-.26,.28)));
      alb=mix(alb,vec3(1.),glint);
    }
    float shade=min(sombraCasa(),sombraLejana(vP,N));
    col=iluminar(alb,N,V,vP,vType.x,.034,vCoat.a,.08,shade)+luzCasa(alb,N);
    col+=alb*(.033+.055*abs(dot(N,V)));
  `});
}

// Smooth ellipsoids with analytic normals. The ring count scales independently
// from the silhouette, so a phone can keep the face and the gait.
function sculpt(f,lite){
 const ball=(x,y,z,rx,ry,rz,c,m=plain,n=lite?7:12)=>{
  const col=lin(c),k=Math.max(3,Math.floor(n*.6)),start=f.nv;
  for(let i=0;i<=k;i++){
   const a=Math.PI*(i/k-.5),b=Math.cos(a),v=Math.sin(a);
   for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n,u=b*Math.cos(t),w=-b*Math.sin(t);
    const inv=1/Math.hypot(u/rx,v/ry,w/rz);
    f.v(x+rx*u,y+ry*v,z+rz*w,u/rx*inv,v/ry*inv,w/rz*inv,col,0,0,.92+v*.08,m);
    if(i<k){
     const l=start+i*n+j,r=start+i*n+(j+1)%n;
     if(i)f.t(l,r,l+n);
     if(i<k-1)f.t(r,r+n,l+n);
    }
   }
  }
 };
 const tube=(pts,r,c,m=plain,n=lite?5:8)=>f.tubo(pts,r,n,lin(c),{m,cierra:true});
 return {ball,tube};
}

export function companion(Figura,cat,lite=false){
 const f=new Figura(),{ball,tube}=sculpt(f,lite),n=lite?8:16,q=lite?6:10;
 const c=cat?0xfff2df:0xf1bb74, dark=cat?0xc38662:0x9c5834;
 const coat=cat?fur:[.73,1,0,0], y=cat?.222:.365, X=cat?.187:.253,Y=cat?.327:.542;
 // Rump, rib cage, chest and bib.
 ball(-.023,y,0,cat?.205:.31,cat?.095:.147,cat?.091:.121,c,coat,n);
 ball(X*.65,y+.024,0,cat?.083:.121,cat?.108:.153,cat?.089:.119,c,coat,n);
 ball(X*.91,y+.021,0,cat?.052:.094,cat?.088:.132,cat?.072:.098,cream,plain,n);
 const root=cat?-.184:-.266;
 f.parte([2,root,y,0]);
 if(cat){
  tube([[root,y,0],[-.253,.29,.008],[-.287,.376,.02],[-.278,.467,.025],[-.249,.514,.028],[-.215,.536,.026],[-.189,.54,.019]],[.027,.029,.026,.023,.023,.022,.019],c,coat);
  ball(-.189,.54,.019,.021,.02,.02,cream,plain,q);
 }else{
  tube([[root,y,0],[-.37,.42,0],[-.45,.515,0],[-.487,.577,0],[-.523,.599,0]],[.035,.051,.049,.035,.011],c,coat);
  ball(-.504,.594,0,.04,.032,.032,cream,plain,q);
 }
 for(const s of [-1,1])for(const j of [-1,1]){
  const x=j*(cat?.134:.193),z=s*(cat?.054:.076),a=cat?.029:.04;
  f.parte([s*j,x,y,cat?.082:.138]);
  const leg=(dx,h,k)=>[x+dx,h,z,a*k,.86*a*k];
  f.torno([leg(0,.023,.74),leg(-.007,y*.34,.77),leg(j<0?-.017:.011,y*.49,.91),leg(j<0?.012:0,y*.75,1.37),leg(0,y,1.64)],lite?6:10,lin(c),coat);
  ball(x+.011,.024,z,a*1.26,.024,a*.97,cream,plain,q);
  if(!lite)for(const t of [-1,0,1]) ball(x+a*1.21,.018,z+t*a*.48,a*.56,.017,a*.39,cream,plain,6);
 }
 f.parte([3,X*.67,Y,0]);
 if(!cat){
  ball(.208,.463,0,.105,.126,.105,c,coat);
  f.torno([[.218,.469,0,.106,.115],[.224,.497,0,.105,.111]],n,lin(0x007e80),plain);
  ball(.317,.462,0,.014,.022,.022,0xffbe54,eye,q);
 }
 const r=cat?.103:.133;
 const face=(u,v,w,a,b,d,color,m=plain,k=q)=>ball(X+r*u,Y+r*v,r*w,r*a,r*b,r*d,color,m,k);
 face(0,0,0,1,.92,.99,c,coat,n);
 for(const s of [-1,1]){
  if(cat){
   const ear=(a,h,w,b)=>[X+a*r,Y+h*r,s*w*r,r*b,r*b*.9];
   f.torno([ear(-.03,.44,.58,.41),ear(-.09,.88,.72,.23),ear(-.15,1.25,.89,.041)],q,lin(c),coat);
   f.torno([ear(.183,.6,.62,.208),ear(.062,.892,.73,.137),ear(-.06,1.147,.844,.019)],q,lin(0xe78a81),plain);
  }else{
   face(-.25,-.098,s*.91,.425,.846,.285,dark,coat,n);
   face(-.11,.45,s*.72,.39,.43,.285,dark,coat,q);
   face(.676,.427,s*.504,.109,.063,.133,cream);
  }
  // Slant and flatten the cornea against the round skull. One surface
  // prevents the nested irises intersecting at grazing viewing angles.
  const first=f.nv;
  face(.782,.123,s*.567,.091,.158,.153,cat?0x82ae78:0xae6233,[.17,-1,0,0],lite?8:15);
  for(let j=first;j<f.nv;j++){
    const k=j*3,dx=f.p[k]-X-r*.782,dz=f.p[k+2]-s*r*.567,nx=f.n[k],nz=f.n[k+2];
    f.u[2*j]=dz/(r*.153);f.u[2*j+1]=(f.p[k+1]-Y-r*.123)/(r*.158);
    f.p[k]=X+r*.782+.81*dx-s*.586*dz;f.p[k+2]=s*r*.567+.81*dz+s*.586*dx;
    f.n[k]=.81*nx-s*.586*nz;f.n[k+2]=.81*nz+s*.586*nx;
  }
  face(cat?.888:1.03,-.235,s*.224,cat?.296:.456,.275,.309,cream,plain,lite?6:11);
  if(cat)tube([[X+.118,Y-.018,0],[X+.116,Y-.031,.002*s],[X+.116,Y-.035,.013*s],[X+.115,Y-.032,.023*s]],[.0018,.0016,.0016,.0011],0x704238,plain,4);
  if(cat&&!lite)for(let j=-1;j<=1;j++){
    tube([[X+.096,Y-.028+j*.006,.036*s],[X+.11,Y-.028+j*.01,.082*s],[X+.104,Y-.028+j*.021,.137*s]], [.00145,.001,.00024],0xf9edd7,plain,3);
  }
 }
 if(!cat){
  face(1.11,-.402,0,.32,.145,.339,ink);
  face(1.24,-.53,0,.174,.179,.188,0xf28d91);
 }
 face(cat?1.151:1.46,-.132,0,.145,.117,.184,cat?0xb3615b:ink,eye);
 return f;
}

// A wing has an arched leading edge and individually tapered primaries.
// The same shoulder deformation applies to its feathers, keeping the tips
// attached through the complete flap and glide cycle.
export function bird(Figura,perched,lite=false){
 const f=new Figura(),{ball,tube}=sculpt(f,lite),q=lite?5:8,n=lite?7:13;
 const white=perched?0x9daebd:chalk, slate=perched?0x3c5367:0xa6b4c3;
 const y=perched?.132:0,x=perched?.103:.159;
 ball(-.009,y,0,.193,.086,.079,white,feather,n);
 ball(.074,y+.025,0,.108,.092,.073,white,feather,n);
 for(let i=-2;i<=2;i++){
  const z=i*.024;
  tube([[-.105,y,.015*i],[-.196,y+.024,z],[-.285,y+.023,z*1.12]],[.018,.024,.009],perched?slate:white,feather,lite?3:5);
 }
 if(perched){
  for(const s of [-1,1]){
   const z=s*.034;
   tube([[.014,y,z],[-.017,.049,z],[.005,.012,z]],[.013,.008,.006],0xbc645e);
   for(const j of [-1,1])tube([[.005,.012,z],[.046,.007,z+j*.017]],[.006,.002],0xbc645e,plain,4);
   ball(-.042,y+.014,s*.057,.148,.066,.035,slate,feather,n);
   for(let k=0;k<3;k++)tube([[-.051-.035*k,y+.065,s*.071],[-.09-.035*k,y+.019,s*.094],[-.105-.035*k,y-.017,s*.078]],[.007,.011,.004],0x273742,feather,4);
  }
  ball(.085,y+.078,0,.069,.09,.071,0x35615f,eye,n);
 }
 const h=y+(perched?.145:.074);
 if(perched)f.parte([3,.064,h,1]);
 ball(x,h,0,.067,.061,.059,perched?0x4c5d69:white,feather,n);
 for(const s of [-1,1]){
  ball(x+.026,h+.012,.049*s,.012,.012,.008,perched?0xffb147:0xf2b345,plain,q);
  ball(x+.029,h+.012,.053*s,.009,.009,.006,ink,eye,q);
  ball(x+.032,h+.016,.058*s,.0025,.0025,.0025,chalk,plain,4);
 }
 tube([[x+.044,h-.01,0],[x+.074,h-.012,0],[x+(perched?.104:.147),h-.019,0]],[.019,.017,.004],perched?0x373648:0xffb331,plain,q);
 if(perched)return f;
 f.parte([4,0,0,0]);
 for(const s of [-1,1]){
  const rim=[[.113,.036,.022,.25],[.127,.075,.157,.242],[.141,.114,.24,.238],[.15,.126,.285,.228],[.148,.13,.323,.224],[.134,.122,.39,.209],[.098,.098,.485,.181],[.064,.079,.543,.139]];
  const steps=lite?3:6;
  for(let j=0;j<rim.length-1;j++){
   const pt=(k,t)=>{
    const [a,b,c,d]=rim[k];return [a-d*t,b+Math.sin(t*Math.PI)*.025,c*s];
   };
   for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+1)/steps;
    f.cara(pt(j,t),pt(j+1,t),pt(j+1,u),pt(j,u),lin(u>.84?white:t<.3?0x9cabbf:0xc2ceda),{m:feather});
   }
  }
  const feathers=lite?5:9;
  for(let i=0;i<feathers;i++){
   const u=i/(feathers-1),z=.708-.163*u*u,x=-.038-.11*u;
   const root=[.087-.173*u,.104,.452*s],mid=[.037-.126*u,.064,(.562-.043*u)*s],tip=[x,.037-.045*u,z*s];
   const edge=lite?.034:.021;
   const side=(p,w)=>[p[0]+w,p[1]-.006,p[2]+w*s*.57];
   for(const dir of [-1,1]){
    const a=side(root,dir*edge),b=side(mid,dir*edge*1.11);
    f.cara(root,mid,b,a,lin(0x596879),{m:feather});
    f.cara(mid,tip,side(tip,dir*.003),b,lin(i%2?0x263044:0x354053),{m:feather});
   }
  }
 }
 return f;
}

// Urban hoopoe, foraging in the lawn. The crest pivots at the crown before
// the whole head nods, so the black tips always follow their own feather.
export function hoopoe(Figura,lite){
 const f=new Figura(),{ball,tube}=sculpt(f,lite);
 const {cos,sin}=Math,n=lite?7:13,cinnamon=0xcc7547,apricot=0xefab75,black=0x23232a;
 ball(0,.096,0,.094,.051,.049,0xe8bd98,feather,n);
 ball(.038,.119,0,.064,.061,.046,apricot,feather,n);
 for(const s of [-1,1]){
  const z=.021*s;
  tube([[.005,.079,z],[-.013,.041,z],[.002,.009,z]],[.008,.005,.004],0x5b5243,plain,5);
  for(const d of [-1,1])tube([[.002,.009,z],[.031,.004,z+d*.011]],[.004,.001],0x5b5243,plain,4);
  ball(-.029,.106,.032*s,.093,.044,.022,black,[.8,3,0,0],n);
 }
 for(let i=-2;i<=2;i++){
  const z=i*.011;
  tube([[-.056,.105,z*.46],[-.125,.113,z],[-.182,.122,z*1.3]],[.016,.012,.007],black,feather,5);
  tube([[-.124,.114,z],[-.14,.117,z*1.08]],[.013,.011],chalk,feather,5);
 }
 f.parte([3,.043,.142,2]);
 ball(.062,.159,0,.044,.052,.039,cinnamon,feather,n);
 ball(.076,.189,0,.041,.039,.036,apricot,feather,n);
 tube([[.102,.185,0],[.14,.177,0],[.18,.163,0],[.211,.145,0]],[.011,.006,.004,.001],black,plain,7);
 for(const s of [-1,1]){
  ball(.09,.194,.031*s,.009,.009,.006,black,eye,7);
  ball(.093,.197,.036*s,.002,.002,.002,0xffffff,plain,4);
 }
 f.parte([3,.043,.142,3]);
 for(let j=0;j<9;j++){
  const a=.27+.21*j;
  const pt=r=>[.069-.096*cos(a)*r,.204+.098*sin(a)*r,.002*(j-4)*r];
  tube([pt(0),pt(.78),pt(.88)],[.005,.01,.01],j%2?0xd7773b:0xef9853,feather,5);
  tube([pt(.86),pt(.98),pt(1.02)],[.01,.009,.002],black,feather,5);
 }
 return f;
}


