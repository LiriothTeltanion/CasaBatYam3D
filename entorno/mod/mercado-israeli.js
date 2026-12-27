// Neighbourhood greengrocer and grocery.
// All opaque fixtures join the district's existing per-shop geometry. Labels
// live on one indexed atlas. One vertex-colour pass supplies glass and soft
// contact shadows, independent of the number of shelves or products.
import { azar, lin } from './comun.js';
import { altura } from './terreno.js';
const {sin,cos,PI}=Math,tau=2*PI;
const slate=0x1a252b, steel=0x6b7779, oak=0x9a6039, pine=0xd59b62, frost=0xedf7f4;
const glaze=[.19,0,.42,-1], cold=[.3,-1.46,0,-1], warm=[.4,-1.22,0,-1];

function glassAndShade({T,poner,tirar},a){
 const vertices=[],colors=[],indices=[];
 function panel(points,tint,alphas){
  const k=vertices.length/3, rgb=lin(tint);
  points.forEach(([x,y,z],i)=>{
   vertices.push(x+a,y-.39,z+70);colors.push(...rgb,alphas[i]);
  });
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 return {
  shadow(x,z,w,d){
   // Fade across four trapezoids outside the plinth, including the corners.
   const r=.155,corner=(i,e)=>[x+(i===0||i===3?-1:1)*(w/2+e),.021,z+(i<2?-1:1)*(d/2+e)];
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    panel([corner(i,0),corner(j,0),corner(j,r),corner(i,r)],0x291407,[.36,.36,0,0]);
   }
  },
  pane(x0,x1,y0,y1,z){
   const w=x1-x0;
   panel([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],0x90ccdc,[.04,.09,.14,.075]);
   for(const [k,width,alpha] of [[.12,.18,.105],[.34,.04,.13]]){
    const u=x0+k*w,v=u+width*w;
    panel([[u,y0,z],[v,y0,z],[v+.38*w,y1,z],[u+.38*w,y1,z]],0xebffff,[0,.04,alpha,alpha]);
   }
  },
  finish(){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(indices);
   const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
   const mesh=new T.Mesh(geo,m);mesh.name='זכוכית וצל';poner(mesh);tirar.push(m);
  }
 };
}

export function furnishMarket(ctx,fixtures){
 const {a,fruit,X,rod,wood,metal,lite,print,accent,g}=fixtures;
 const random=azar(fruit?785:433),glazing=glassAndShade(ctx,a);
 const tube=(path,r,c,m,n=8)=>rod(path.map(([x,y,z])=>[x+a,y-.39,z+70]),r,c,m,n);
 const cyl=(x,y,z,h,r,c,m=glaze,n=8)=>tube([[x,y,z],[x,y+h,z]],r,c,m,n);


 // Rounded produce uses analytic ellipsoid normals; the darker base, stem
 // dimple, slight lean and per-fruit variation also read in diffuse shade.
 function oval(x,y,z,rx,ry,rz,c,lean=0,n=lite?6:9,lobes=0){
  const rings=n<8?4:6,col=lin(c),gain=random.entre(.86,1.1);
  for(let i=0;i<3;i++)col[i]=Math.min(1,col[i]*gain);
  const k=g.nv;
  for(let j=0;j<=rings;j++){
   const t=PI*j/rings,rad=sin(t),up=-cos(t);
   for(let i=0;i<n;i++){
    const u=tau*i/n,r=rad*(1+lobes*cos(4*u)),px=r*cos(u),pz=-r*sin(u);
    const nx=px/rx,ny=up/ry,nz=pz/rz,scale=1/Math.hypot(nx,ny,nz);
    g.v(a+x+rx*px+lean*up,y-.39+ry*up,70+z+rz*pz,nx*scale,ny*scale,nz*scale,
        col,0,0,.49+.51*j/rings,glaze);
    if(j){
     const low=k+(j-1)*n+i,next=k+(j-1)*n+(i+1)%n;
     if(j>1)g.t(low,next,next+n);
     if(j<rings)g.t(low,next+n,low+n);
    }
   }
  }
 }
 function leaf(x,y,z,t,L,color){
  const tip=[x+L*cos(t)+a,y+L*.41-.39,70+z+L*sin(t)],p=[a+x,y-.39,70+z];
  const edge=s=>[p[0]+L*(.52*cos(t)+s*.22*sin(t)),p[1]+L*.43,p[2]+L*(.52*sin(t)-s*.22*cos(t))];
  const verts=[p,edge(1),tip,edge(-1)];g.cara(...verts,lin(color));g.cara(...verts.reverse(),lin(color));
 }
 function produce(x,y,z,n,r,detail=true){
  const c=print.tint(n),s=r*random.entre(.94,1.045),angle=tau*random();
  if(n===11){
   for(let k=0;k<(lite?4:8);k++){
    const theta=2.4*k,b=k>4?.28:.62;
    oval(x+s*b*cos(theta),y+s*(k>4?1.08:.49),z+s*b*sin(theta),s*.41,s*.47,s*.4,k%2?0x633655:0x83315a,0,5);
   }
   if(detail)leaf(x,y+1.43*s,z,angle,s*.81,0x589539);
   return;
  }
  if(n===10||n===7){
   // Carrots taper to a point. Cucumbers keep their full rounded shoulders.
   const dx=random.entre(-.025,.025),h=s*2.32;
   tube([[x,y+.018,z-.035],[x,y+.06,z-.02],[x+dx,y+h-.032,z+.02],[x+dx,y+h,z+.03]],
     [n===10?.009:s*.35,s*.49,s*.58,s*.3],c,glaze,lite?5:8);
   if(detail)for(let k=0;k<(n===10?3:1);k++)leaf(x+dx,y+h,z+.03,angle+k*2.1,s*.72,0x568935);
   return;
  }
  const h=s*[1.02,1.28,1,.89,1.18,1.04,.85,1,1.44,1.05,1,1][n];
  const b=n===8||n===1?.76:n===4?.84:.98;
  oval(x,y+h,z,s*b,h,s*b,c,random.entre(-.016,.016),lite?6:9,n===9?.105:n===6?.045:0);
  const y0=y+h*1.99;
  if(n===4||n===1)oval(x+.009,y0-.01,z,s*.49,s*.55,s*.48,c,.016,6);
  if(!detail)return;
  if(n===5){
   tube([[x,y0-.01,z],[x,y0+.021,z]],[s*.096,s*.24],0x9a2923,undefined,6);
  }else if(n===8||n===6||n===9){
   for(let j=0;j<4;j++)leaf(x,y0-.012,z,angle+j*1.57,s*.67,0x367233);
   cyl(x,y0-.01,z,.037,.009,0x488338,undefined,5);
  }else if(random()>.35){
   const e=n===4||n===1?s*.35:0;
   cyl(x+.01,y0+e-.015,z,.038,.005,0x79532e,undefined,4);
   leaf(x+.01,y0+e+.014,z,angle,s*.79,random()>.5?0x679d2e:0x387534);
  }
 }
 // Cartons, lidded tubs, glass drinks, snack pouches and pantry packs all
 // use a single item ID for the stock, its colour, lettering and price.
 function packaged(x,y,z,n,side=0,size=1,back=false){
  const color=print.tint(n),label=(h,w,d,depth)=>{
   if(!back)print.pack(x-side*depth,y+h,z-(side?0:depth),n,w,d,side);
  };
  if(!fruit&&n<9){
   if(n<2){
    X(x,y+.112,z,.129,.226,.136,frost);
    X(x,y+.23,z,.129,.027,.136,color);
    X(x,y+.255,z,.12,.032,.092,frost);
    X(x,y+.28,z,.136,.025,.022,color);
    if(!lite&&!back)cyl(x+.026,y+.253,z-.035,.026,.025,color);
    label(.12,.125,.19,.069);
   }else if(n===2){
    for(let k=0;k<2;k++){
     tube([[x,y+.123*k,z],[x,y+.123*k+.109,z]],[.061,.079],frost,glaze,8);
     cyl(x,y+.123*k+.108,z,.014,.082,color);
     label(.123*k+.056,.104,.077,.078);
    }
   }else{
    const h=n===8?.228:.296,r=n===8?.062:.07;
    const tint=n===3?0xffa62a:n===5?0xdaed6d:n===7?0x703456:n===8?0xb5663a:0x9bd9e5;
    tube([[x,y,z],[x,y+h*.68,z],[x,y+h*.84,z],[x,y+h,z]],[r*.94,r,r*.52,r*.45],tint,glaze,lite?7:10);
    cyl(x,y+h-.018,z,.034,r*.55,color,metal);
    label(h*.39,r*1.46,h*.49,r+.003);
    if(!lite&&!back)cyl(x,y+h*.65,z,.008,r*1.022,frost);
   }
  }else{
   const w=size*.164,depth=size*.128,h=size*(.243+.025*(n%3)),pouch=n>=15||fruit;
   X(x,y+h/2,z,side?depth:w,h,side?w:depth,color);
   label(h*.51,w*.97,h*.94,depth/2+.002);
   if(!back&&pouch){
    X(x,y+h+.01,z,side?depth*.65:w,.025,side?w:depth*.65,color);
    X(x,y+h+.031,z,side?.018:w*1.05,.02,side?w*1.05:.018,color);
   }
  }
 }
 // Back wall. A dark, recessed fridge bank contrasts with the open racks
 // of the greengrocer. All the controls sit behind the rear walking limit.
 const bays=4,stride=1.16;
 X(0,1.115,5.298,4.82,2.23,.42,fruit?0x704028:0x263439,wood);
 X(0,.15,4.88,4.78,.29,.553,fruit?oak:slate,fruit?wood:metal);
 X(0,2.212,4.894,4.78,.113,.577,fruit?oak:slate,fruit?wood:metal);
 X(0,2.173,4.614,4.686,.033,.044,fruit?0xffdda4:0xcbfaff,fruit?warm:cold);
 for(let i=0;i<5;i++){
  const x=(i-2)*stride;
  X(x,1.229,4.652,.052,1.937,.09,fruit?oak:slate,fruit?wood:metal);
  if(!fruit)X(x+.032,1.222,4.705,.018,1.864,.023,0xd5f8ff,cold);
 }
 for(let j=0;j<bays;j++){
  const x=(j-1.5)*stride;
  if(!fruit){
   glazing.pane(x-.549,x+.549,.307,2.15,4.638);
   const handle=x+(j%2?-1:1)*.481;
   X(handle,1.207,4.555,.027,.545,.033,0xc4cccc,metal);
   for(const h of [.953,1.457])X(handle,h,4.592,.034,.039,.09,steel,metal);
   if(!lite)for(let i=0;i<5;i++)X(x,.066+.029*i,4.598,.99,.012,.017,steel,metal);
   X(x+.428,.24,4.59,.17,.066,.023,0x141b21);
   X(x+.402,.24,4.576,.047,.02,.009,0x57cf95,cold);
  }
  for(let row=0;row<4;row++){
   const y=.324+row*.461;
   X(x,y,4.912,1.134,.048,.455,fruit?pine:steel,fruit?wood:metal);
   X(x,y-.029,4.734,1.093,.019,.036,fruit?0xffdfa2:0xdaffff,fruit?warm:cold);
   const n=(fruit?[[2,4,3,5],[6,7,9,8],[1,5,0,2],[10,3,6,0]]:[[4,5,2,0],[6,3,0,1],[7,5,8,2],[3,4,1,0]])[row][j];
   if(fruit){
    // Slatted crates have stepped floors. The back row sits high enough
    // for the second layer of fruit to catch the strip lights.
    X(x,y+.075,4.688,1.101,.094,.047,oak,wood);
    X(x,y+.127,4.684,1.104,.018,.055,pine,wood);
    for(const q of [-1,1])X(x+q*.531,y+.13,4.874,.029,.235,.413,oak,wood);
    X(x,y+.069,5.003,1.055,.096,.193,pine,wood);
    const count=n===7||n===10?8:5;
    for(let k=0;k<count;k++){
     const p=x+(k-(count-1)/2)*(.982/count),r=count===8?.077:.094;
     produce(p,y+.023,4.819+random.entre(-.012,.012),n,r,true);
     if(!lite)produce(p+.019,y+.117,5.005+random.entre(-.009,.009),n,r*.93,false);
    }
    X(x,y+.045,4.632,.327,.211,.025,0xab150c);
    print.price(x,y+.045,4.614,n,.305);
   }else{
    X(x,y+.025,4.676,1.093,.069,.024,0xdfebe8,metal);
    for(let k=0;k<6;k++){
     const p=x+(k-2.5)*.166;
     packaged(p,y+.024,4.812,n);
     if(!lite)packaged(p,y+.024,5.001,n,0,1,true);
    }
    // Ticket clips are on the rail inside the glazed door, never attached
    // to a bottle and never extending into the walking route.
    print.price(x,y+.012,4.65,n,.271);
   }
  }
 }
 glazing.shadow(0,4.898,4.74,.625);

 // Side runs. Four bays each, no repeated identical package silhouettes.
 for(const side of [-1,1]){
  X(side*3.006,1.149,2.945,.746,2.301,4.28,fruit?0x72462d:slate);
  X(side*2.76,.152,2.941,.701,.278,4.261,fruit?oak:slate,wood);
  glazing.shadow(side*2.77,2.946,.77,4.24);
  for(let row=0;row<5;row++){
   const h=.337+row*.413;
   X(side*2.792,h,2.952,.804,.053,4.269,fruit?pine:steel,fruit?wood:metal);
   X(side*2.394,h,2.952,.026,.068,4.261,fruit?oak:frost,fruit?wood:metal);
   X(side*2.434,h-.04,2.955,.021,.014,4.238,fruit?0xffdfae:0xbaf0ff,fruit?warm:cold);
   if(!fruit&&!lite){
    for(const lift of [.054,.094])X(side*2.414,h+lift,2.95,.012,.009,4.212,steel,metal);
   }
   for(let bay=0;bay<4;bay++){
    const z=1.407+bay*1.064,loose=fruit&&row<3;
    const n=fruit?(loose?(side<0?6:0)+(bay+row*2)%6:12+(bay+row+(side<0?2:0))%6):
     side<0?15+(bay+row)%3:9+(bay+row*2)%6;
    if(loose){
     X(side*2.422,h+.085,z,.039,.104,.991,oak,wood);
     X(side*2.448,h+.137,z,.079,.015,.992,pine,wood);
    }
    for(let k=0;k<5;k++){
     const d=z+(k-2)*.191;
     if(loose)produce(side*2.535,h+.027,d,n,.088,!lite);
     else packaged(side*2.525,h+.027,d,n,side,.979);
    }
    print.price(side*2.363,h,z,n,.181,side);
   }
  }
  const x=side*2.329;
  X(x,1.95,-.173,1.76,.404,.061,oak,wood);
  for(const d of [-1,1])X(x+d*.627,2.288,-.164,.017,.34,.03,steel,metal);
  // Glazing inside the window frames. The threshold between them remains open.
  glazing.pane(x-.905,x+.905,.717,2.383,-.05);
  // Projecting rails and shielded downlights point at the wall displays.
  X(side*1.987,3.145,2.848,.083,.072,4.327,slate,metal);
  X(side*1.987,3.104,2.848,.029,.017,4.287,0xffefd8,warm);
  for(const z of [.96,2.186,3.416,4.666]){
   cyl(side*1.987,2.991,z,.151,.021,steel,metal);
   tube([[side*1.987,3.028,z],[side*2.102,2.88,z]],.079,slate,metal,10);
   tube([[side*2.102,2.88,z],[side*2.109,2.871,z]],.066,0xffe3b1,warm,10);
  }
 }
 // A tiled back rail separates the suspended section signs from the ceiling.
 for(let i=0;i<8;i++)X(0,3.067+i*.051,5.501,6.834,.038,.076,i%2?oak:pine,wood);
 X(0,3.184,4.349,4.843,.071,.087,slate,metal);
 for(let j=0;j<4;j++){
  const x=(j-1.5)*stride;
  tube([[x,3.193,4.349],[x,2.966,4.472]],.079,steel,metal,10);
  tube([[x,2.966,4.472],[x,2.954,4.478]],.074,0xffecca,warm,10);
 }
 // Existing terminal and countertop. Add a paper bag, its loop handles,
 // a card reader, keys, receipt, and a low impulse display on the end.
 glazing.shadow(1.54,2.73,1.474,1.44);
 X(1.87,1.018,2.087,.227,.061,.174,slate,metal);
 X(1.87,1.052,2.12,.181,.009,.071,0x93d9cc,cold);
 for(let j=0;j<3;j++)for(let k=0;k<4;k++)X(1.807+.042*k,1.051,2.018+.024*j,.034,.009,.017,k<3?frost:j===0?0x128354:0xcb4d34);
 X(1.858,1.334,2.357,.167,.103,.009,frost);
 for(let i=0;i<4;i++)X(1.858,1.351+i*.009,2.351,.132-i*.013,.003,.003,steel);
 const bagX=1.387,bagZ=3.166;
 for(const s of [-1,1]){
  X(bagX+s*.153,1.184,bagZ,.012,.405,.202,0xc0884f);
  X(bagX,1.184,bagZ+s*.099,.308,.405,.012,0xe1ae70);
  tube(Array.from({length:11},(_,i)=>[bagX+.071*cos(i*PI/10),1.383+.091*sin(i*PI/10),bagZ+s*.092]),.007,oak,wood,5);
 }
 X(bagX,1.24,bagZ,.3,.038,.19,0x623c23);
 X(bagX,1.18,bagZ-.107,.237,.029,.007,accent);
 if(fruit){
  // Leafy bunches peeking out of the greengrocer’s purchase.
  for(let j=0;j<11;j++){
   const u=j*2.4,v=1.386+.07*sin(j*.42);
   const dx=.047*cos(u),dz=.04*sin(u);
   tube([[bagX,1.259,bagZ],[bagX+dx,v,bagZ+dz]],.007,0x4c7e37,undefined,4);
   leaf(bagX+dx,v,bagZ+dz,u,.131,j%2?0x6b9a32:0x408036);
  }
 }else{
  // A bowl of sweets by the checkout, after the small grocery in Kikar Milano.
  const cx=.936,cz=2.117;
  tube([[cx,.985,cz],[cx,1.018,cz],[cx,1.078,cz]],[.068,.113,.145],0x307d7f,glaze,18);
  cyl(cx,1.078,cz,.008,.144,0xffc579,metal,18);
  for(let j=0;j<15;j++){
   const r=.108*Math.sqrt(j/15),u=j*2.4;
   const x=cx+r*cos(u),y=1.083+.047*(1-j/15),z=cz+r*sin(u);
   const color=[0xe84146,0x65b94c,0xffcd26,0x3a8bed,0xf380b1][j%5];
   oval(x,y,z,.028,.021,.022,color,.005,7);
   if(!lite)for(const s of [-1,1])tube([[x+.018*s,y,z],[x+.04*s,y+.005,z]],[.005,.016],color,glaze,4);
  }
 }
 for(let j=0;j<3;j++){
  const y=.185+j*.237;
  X(.779,y,2.877,.132,.033,1.016,oak,wood);
  X(.718,y+.041,2.877,.021,.069,1.014,pine,wood);
  for(let k=0;k<6;k++)packaged(.77,y+.017,2.473+k*.16,(fruit?12:15)+j,1,.57);
 }

 // The low display island leaves an uninterrupted central aisle. Its dimensions
 // match the walking bounds in casa/recorrido.js including a small body margin.
 const x=-1.485,z=2.715;
 glazing.shadow(x,z,.81,1.6);
 X(x,.341,z,.795,.667,1.575,slate,metal);
 for(let i=0;i<7;i++){
  X(x,.092+i*.082,z,.821,.074,1.61,i%2?oak:pine,wood);
 }
 X(x,.535,1.914,.758,.207,.027,accent);
 X(-1.085,.535,z,.029,.204,1.389,accent);
 X(x,.676,z,.826,.071,1.61,fruit?pine:steel,fruit?wood:metal);
 for(const q of [-1,1]){
  X(x+q*.393,.748,z,.027,.129,1.603,fruit?oak:slate,wood);
  X(x,.748,z+q*.788,.82,.129,.034,fruit?oak:slate,wood);
 }
 if(fruit){
  // A half-height clear retaining panel keeps the fruit on the front tier.
  glazing.pane(x-.366,x+.366,.81,.943,1.944);
  X(x,.948,1.944,.758,.016,.021,steel,metal);
  for(let k=0;k<3;k++){
   const n=[0,2,4][k],d=2.198+.517*k;
   X(x,.803,d+.25,.803,.231,.022,pine,wood);
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    produce(x+(i-1.5)*.182,.71,d-.117+j*.207,n,.089,true);
    if(j===0&&i<3)produce(x+(i-1)*.182,.841,d,n,.087,true);
   }
   cyl(x-.113,.716,d+.155,.449,.009,slate,metal,5);
   X(x-.113,1.159,d+.155,.309,.204,.023,0xab150c);
   print.price(x-.113,1.159,d+.136,n,.295);
  }
 }else{
  // Counter-height chilled drinks, stepped up towards the central spine.
  for(let k=0;k<8;k++){
   const d=2.07+k*.183;
   for(const q of [-1,1]){
    const n=(q>0?[7,4,5,3]:[3,4,5,7])[Math.floor(k/2)];
    packaged(x+q*.259,.71,d,n);
    print.pack(x+q*.332,.827,d,n,.106,.145,-q);
   }
  }
  X(x,.988,z,.174,.534,1.411,slate,metal);
  for(let j=0;j<4;j++){
   const dz=2.2+j*.344;
   print.price(x+.09,1.118,dz,[7,4,5,3][j],.169,-1);
   print.price(x-.09,1.118,dz,[3,4,5,7][j],.169,1);
  }
  X(x,1.241,z,.274,.051,1.478,pine,wood);
  for(let j=0;j<7;j++)packaged(x,1.266,2.13+j*.195,15+j%3,-1,.96);
  X(x,1.139,2.001,.33,.208,.025,0xaa1d12);
  print.price(x,1.139,1.984,15,.315);
  glazing.pane(x-.386,x+.386,.809,1.037,1.945);
  X(x,1.043,1.947,.791,.02,.022,steel,metal);
 }
 arcade(fixtures,tube);
 glazing.finish();
}
// Shared arcade, eaves and park thresholds.
function arcade({a,fruit,X,wood,metal,accent,trim,lite,g},tube){
 const rand=azar(fruit?5043:6654),stone=[.85,0,0,10],leafMat=[.72,0,0,-1];
 const pale=0xf2d7a6;
 // The last two metres of paving fan out from the curved central path to
 // both doors. Sample the same terrain as the pedestrian controller and
 // rise to the thresholds over the final run. No new obstacle on the path.
 if(fruit){
  X(-3.8,1.708,-.34,.244,3.416,.468,0xe6cea4,stone);
  X(-3.8,2.505,-.619,.29,.106,.201,pale,stone);
  X(-3.8,3.079,-.612,.132,1.059,.116,oak,wood);
  X(-3.8,3.637,-.737,.139,.105,.175,pale,stone);
  const top=(x,z)=>{
   const t=Math.min(1,Math.max(0,(z-67.24)/1.077));
   return [x,(altura(x,z)+.012)*(1-t)-.388*t,z];
  };
  const grid=(s,t)=>{
   const u=t*t*(3-2*t),z=65.81+2.505*t;
   return [(-3.972+.472*u)+(1.394+6.183*Math.sin(t*PI*.5))*(s-.5)*2,z];
  };
  for(let i=0;i<8;i++)for(let k=0;k<24;k++){
   const tile=(dx,dy)=>top(...grid((k+dx)/24,(i+dy)/8));
   const edge=k===0||k===23||i===7;
   g.cara(tile(0,0),tile(0,1),tile(1,1),tile(1,0),lin(0x877864),{m:stone});
   const pad=(dx,dy)=>{const p=tile(dx,dy);p[1]+=.003;return p};
   const col=edge?0xc99157:rand.de([0xe2ceb0,0xc9bda9,0xd9c8a9,0xe6d5b8,0xd8c6ac]);
   g.cara(pad(.016,.024),pad(.016,.976),pad(.984,.976),pad(.984,.024),lin(col),{m:stone});
  }
 }
 // Split limestone plinth, ceramic inlay and non-slip entrance mats.
 for(let i=0;i<12;i++)X(-3.477+.632*i,-.049,-1.681,.625,.099,.051,i%2?0xcdaf87:0xe0c5a1,stone);
 X(0,.012,-.735,1.729,.016,.849,0x3d443c);
 X(0,.024,-.735,1.631,.012,.761,accent);
 for(let j=0;j<10;j++)X(0,.032,-1.059+.072*j,1.554,.004,.027,0x9f8864);
 // A folded ivy leaf has two shoulders, a pointed tip and a raised midrib.
 // Both sides are visible from the park and from under the awning.
 function ivy(x,y,z,r,t,turn,tone){
  const u=cos(t),v=sin(t),c=cos(turn),s=sin(turn);
  const vertex=(dx,dy,f)=>{
   const l=(u*dx-v*dy)*r,b=(u*dy+v*dx)*r;
   return [a+x+c*l+s*f*r,y-.39+b,70+z+s*l-c*f*r];
  };
  const stem=vertex(0,0,0),tip=vertex(0,-1.26,.18);
  for(const h of [-1,1]){
   const points=[stem,vertex(h*.688,.12,-.14),vertex(h*.51,-.646,.02),tip];
   const tint=lin(tone).map(k=>k*(h>0?1:.79));
   g.cara(...points,tint,{m:leafMat});g.cara(...points.reverse(),tint,{m:leafMat});
  }
 }
 function trailingVine(x,y,z,reach,lean,turn){
  const pieces=Math.ceil(reach/(lite?.19:.112)),phase=rand()*tau,points=[];
  for(let i=0;i<=pieces;i++){
   const t=i/pieces,d=lean*t+.041*sin(10*t+phase),w=.029*cos(13*t+phase);
   const X=x+d*cos(turn)-w*sin(turn),Y=y-t*reach,Z=z+d*sin(turn)+w*cos(turn);
   points.push([X,Y,Z]);
   for(let q=0;q<(lite?1:2);q++){
    const h=(i+q)%2?1:-1,leaf=h*rand.entre(.36,1.18);
    const tint=rand.de(t>.75?[0x699d32,0x8aa73d,0x4c892f]:[0x2c6529,0x477f32,0x5f963b,0x276e42,0x3b814b]);
    ivy(X,Y+.029*q,Z-.006,rand.entre(.081,.132)*(1.06-.25*t),leaf,turn+rand.entre(-.42,.42),tint);
   }
  }
  tube(points,.009,0x51612a,undefined,4);
 }
 for(const s of [-1,1]){
  // Corner pilasters over the existing planters. Fascia lettering and
  // price boards keep a safe margin from the drooping foliage.
  const column=s*3.596;
  X(column,1.741,-.377,.183,3.48,.28,0xe1caa7,stone);
  for(let j=0;j<9;j++)X(column,.174+j*.33,-.524,.21,.305,.058,j%2?0xcca478:0xefd4af,stone);
  for(const h of [.19,2.513,3.538]){
   X(column,h,-.411,.285,.124,.409,accent);
   X(column,h+.064,-.411,.302,.032,.418,0xd5a05b,metal);
  }
  tube([[column-s*.088,.036,-.563],[column-s*.088,1.922,-.563],[column-s*.088,2.269,-.669],
        [column-s*.088,2.342,-1.493]],.042,0x98704a,metal,8);
  for(const h of [.37,1.51])tube([[column-s*.088,h,-.563],[column-s*.088,h+.04,-.563]],.055,0xe6b465,metal);
  X(s*3.152,3.785,-.583,1.126,.295,.53,0xa85834,stone);
  X(s*3.152,3.933,-.583,1.178,.061,.584,0xc68252,stone);
  X(s*3.152,3.964,-.583,1.085,.013,.503,0x473a26);
  // Ivy rooted on the roof folds over the planter lip.
  for(let i=0;i<(lite?5:9);i++){
   const t=i/(lite?4:8),x=s*(2.722+t*.874),length=.363+.879*t+rand.entre(-.103,.227);
   tube([[x,3.978,-.49],[x+.022,4.096,-.703],[x,3.977,-.916]],.016,0x436829,undefined,5);
   trailingVine(x,3.997,-.918,length,s*rand.entre(-.037,.103),0);
   ivy(x,4.047,-.811,.144,rand.entre(2.38,3.91),rand.entre(-.41,.41),0x518538);
  }
  // A shorter run catches the canvas ends, away from the hanging offers.
  for(let i=0;i<(lite?2:4);i++){
   const x=s*(3.175+.126*i);
   tube([[x,2.34,-1.419],[x,2.362,-1.603]],.012,0x49622c,undefined,4);
   trailingVine(x,2.363,-1.612,.31+i*.121,s*rand.entre(-.065,.049),0);
  }
  X(s*2.282,1.432,-.211,.884,.557,.043,slate,metal);
  for(const h of [-1,1])X(s*2.282+h*.338,1.729,-.194,.015,.128,.022,steel,metal);
 }
 // Continuous cap unifies both shops without covering their distinct signs.
 X(0,3.637,-.737,7.58,.105,.175,0xf2ddbc,stone);
 X(0,3.694,-.737,7.58,.039,.211,trim,metal);
 X(0,3.576,-.766,7.58,.019,.084,0xffe4ae,warm);
 // The outer wall addresses walkers arriving from the side of the park.
 const side=fruit?1:-1;
 X(side*3.686,1.572,1.966,.045,1.483,2.309,0x7c4b2d,wood);
 for(let i=0;i<6;i++){
  const z=3.408+i*.39;
  X(side*3.691,1.742,z,.051,3.18,.058,oak,wood);
  trailingVine(side*3.753,3.601,z,rand.entre(1.074,2.617),.142,side*PI/2);
 }
 for(const h of [.509,1.52,2.51,3.343])X(side*3.733,h,4.402,.05,.037,2.271,oak,wood);
}
