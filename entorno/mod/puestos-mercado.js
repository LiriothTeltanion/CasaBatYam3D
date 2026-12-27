// Painted market graphics in the house's local palette.
// The type is native RTL. Numbers and hours use isolated LTR runs.
import {Malla,lin} from './comun.js';
const pi=Math.PI, tau=2*pi;
function ink(c,x,y,r,tint){
 c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function type(c,s,x,y,px,color,width,rtl=false){
 c.direction=rtl?'rtl':'ltr';c.fillStyle=color;c.font='bold '+px+'px Arial';
 c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,width);
}
function emblem(c,x,y,r,fruit){
 c.save();c.translate(x,y);c.scale(r/60,r/60);
 ink(c,0,0,57,fruit?'#ffca68':'#a2e4d8');
 ink(c,0,0,53,fruit?'#0d4439':'#113345');
 if(fruit){
  ink(c,0,4,39,'#ffe2a4');ink(c,0,4,34,'#ed721b');
  for(let j=0;j<8;j++){c.translate(0,4);c.rotate(pi/4);c.translate(0,-4);c.fillStyle='#ffeac1';c.fillRect(-1,4,2,34)}
  ink(c,0,4,5,'#ffe2a4');
  c.fillStyle='#9dca62';c.beginPath();c.ellipse(-19,-31,23,8,.3,0,tau);c.fill();
 }else{
  c.strokeStyle='#fee8af';c.lineWidth=5;c.beginPath();c.arc(24,1,13,0,tau);c.stroke();
  c.fillStyle='#fff1d0';c.beginPath();c.roundRect(-28,-9,53,32,[2,2,17,17]);c.fill();
  c.fillRect(-32,27,66,4);c.lineWidth=3;
  for(let j=-11;j<=11;j+=11){c.beginPath();c.moveTo(j,-15);c.bezierCurveTo(j+13,-23,j-12,-24,j+2,-35);c.stroke()}
 }
 c.restore();
}
export function fascia(c,main,sub,color,store,on){
 const fruit=store===0||color==='#1e5a4a';
 const wash=c.createLinearGradient(0,0,1024,140);
 wash.addColorStop(0,fruit?'#153c31':'#132a40');wash.addColorStop(.51,color);wash.addColorStop(1,fruit?'#0b3c34':'#0b273b');
 c.fillStyle=wash;c.fillRect(0,0,1024,176);
 c.lineWidth=3;c.strokeStyle=fruit?'#f4bd63':'#8ad1cc';c.strokeRect(6,6,1012,164);
 c.lineWidth=1.5;c.strokeRect(12,12,1000,152);
 emblem(c,101,88,69,fruit);
 type(c,main,516,68,88,'#fff2cd',630,true);
 type(c,sub,516,134,34,fruit?'#ffcd77':'#a2e4d8',640,true);
 if(store<0)emblem(c,923,88,69,fruit);
 else{
  c.fillStyle=on?'#ffe6a9':'#82918a';c.beginPath();c.roundRect(842,48,147,80,12);c.fill();
  type(c,on?'פתוח':'סגור',915,72,37,'#122c2e',134,true);
  type(c,fruit?'06:00–20:00':'06:00–23:00',915,105,22,'#122c2e',131);
 }
}

// A single indexed mesh carries a whole shop's price cards, package labels,
// side-shelf lettering and terminal. Shelf-facing normals are explicit.
export function printShop(ctx,a,fruit){
 const {T,tirar,poner,calidad}=ctx;
 const scale=calidad==='baja'?.5:1,canvas=document.createElement('canvas');
 const p=canvas.getContext('2d');
 const dark=fruit?'#153e33':'#152f41',gold=fruit?'#ffc95f':'#a5e2d8';
 // The same inventory powers price tickets, upright package fronts and shelf facings.
 const names=fruit?[
  'תפוזים','אבוקדו','תפוחים','לימונים','אגסים','רימונים',
  'עגבניות','מלפפונים','חצילים','פלפלים','גזר','ענבים',
  'שקדים','תמרים','אגוזים','צימוקים','פיסטוק','תאנים'
 ]:[
  'חלב','שוקו','יוגורט','מיץ תפוזים','מים','לימונדה',
  'סודה','מיץ ענבים','קפה קר','קפה','תה ירוק','קמח',
  'סוכר','אורז','שיבולת שועל','בייגלה','חטיף תירס','שוקולד'
 ];
 const prices=fruit?
  ['5.90','9.90','7.90','6.90','8.90','11.90','6.90','4.90','8.90','9.90','5.90','14.90','19.90','15.90','18.90','9.90','22.90','11.90']:
  ['7.20','8.90','4.50','12.90','5.00','8.90','6.90','14.90','9.90','19.90','13.90','5.90','6.90','8.90','11.90','6.90','4.90','8.90'];
 const colors=fruit?
   ['#fd801c','#6b8e28','#e84124','#ffd338','#a7bc43','#bf2131','#df321f','#2d7f47','#573653','#ed491a','#f77927','#822d57','#c77318','#9e4521','#cc9656','#65274f','#7b9833','#b74656']:
   ['#1e78bd','#813a2a','#ad2959','#ff8204','#2589c9','#97c82a','#1552a4','#80305a','#99402d','#ae261d','#08774b','#4d9cd5','#e35660','#138e92','#e59421','#2a54b4','#ee3d19','#652746'];
 const width=1536,height=1536;
 canvas.width=width*scale;canvas.height=height*scale;
 p.scale(scale,scale);
 const pos=[],uv=[],idx=[];
 function card(x,y,z,w,h,u,v,W,H,side=0){
  const k=pos.length/3;
  for(const [l,b] of [[0,1],[1,1],[1,0],[0,0]]){
   pos.push(a+x+(side?0:(.5-l)*w),y-.39+(.5-b)*h,70+z+side*(l-.5)*w);
   uv.push((u+2+l*(W-4))/width,1-(v+2+b*(H-4))/height);
  }
  idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 const tile=n=>[170*(n%9),Math.floor(n/9)*328];
 function rounded(x,y,w,h,r,c){
  p.fillStyle=c;p.beginPath();p.roundRect(x,y,w,h,r);p.fill();
 }
 function grain(x,y,rx,ry,tilt,c){
  p.fillStyle=c;p.beginPath();p.ellipse(x,y,rx,ry,tilt,0,tau);p.fill();
 }
 for(let n=0;n<18;n++){
  const [x,v]=tile(n),accent=colors[n],paper='#fff8de';
  // Distinct red-framed price rails replace the repeating house emblems.
  // Keep a quiet strip between tiles so the mip chain does not mix their edges.
  p.save();p.translate(x,v);
  rounded(0,0,168,116,4,'#bc1111');rounded(8,8,152,100,3,paper);
  type(p,names[n],84,26,35,'#121519',143,true);
  p.fillStyle='#ae1111';p.fillRect(8,43,152,3);
  const kg=fruit&&n<12;
  type(p,prices[n],99,kg?70:78,kg?45:50,'#081017',106);
  type(p,'₪',28,kg?70:78,31,'#941917',27);
  if(kg)type(p,'לק״ג',84,97,19,'#861c18',126,true);
  p.translate(0,120);
  const light=n%3===0||(!fruit&&n<3),bg=light?paper:accent;
  rounded(0,0,168,206,2,bg);
  const shadow=p.createLinearGradient(0,0,168,0);
  shadow.addColorStop(0,'#0004');shadow.addColorStop(.12,'#fff1');
  shadow.addColorStop(.44,'#fff3');shadow.addColorStop(.78,'#fff0');shadow.addColorStop(1,'#0004');
  p.fillStyle=accent;p.fillRect(0,0,168,13);
  p.fillStyle=light?accent:paper;p.beginPath();p.moveTo(0,17);p.quadraticCurveTo(84,31,168,17);
  p.lineTo(168,72);p.quadraticCurveTo(84,81,0,72);p.fill();
  type(p,names[n],84,48,40,light?'#fff':dark,146,true);
  ink(p,84,123,43,light?accent:paper);ink(p,84,123,38,'#fff6d2');
  if(!fruit&&n<3){
   // A wave and a drop on dairy cartons.
   p.fillStyle=accent;p.beginPath();p.moveTo(84,90);p.bezierCurveTo(96,112,119,142,84,148);
   p.bezierCurveTo(49,142,72,112,84,90);p.fill();
   grain(77,126,4,10,.14,paper);
   if(n===0)type(p,'3%',85,131,16,paper,34);
  }else if(!fruit&&[3,5,7].includes(n)){
   ink(p,84,124,32,accent);
   for(let i=0;i<8;i++){
    const t=i*pi/4;p.strokeStyle=paper;p.lineWidth=2.5;p.beginPath();p.moveTo(84,124);
    p.lineTo(84+32*Math.cos(t),124+32*Math.sin(t));p.stroke();
   }
   grain(67,96,14,5,.48,'#4a892d');
  }else if(!fruit&&[4,6].includes(n)){
   for(let j=0;j<3;j++){
    p.strokeStyle=accent;p.lineWidth=6;p.beginPath();p.moveTo(56,109+j*14);
    p.bezierCurveTo(76,98+j*14,94,122+j*14,111,109+j*14);p.stroke();
   }
  }else if(!fruit&&[8,9].includes(n))emblem(p,84,124,37,false);
  else if(!fruit&&n===15){
   // Knotted pretzel, corn curls and chocolate squares have different marks.
   p.strokeStyle='#9b4812';p.lineCap='round';p.lineWidth=10;
   p.beginPath();p.moveTo(62,143);p.bezierCurveTo(128,92,121,151,84,148);
   p.bezierCurveTo(47,151,40,92,106,143);p.stroke();
   p.strokeStyle='#e5a229';p.lineWidth=5;p.stroke();
   for(let k=0;k<8;k++)ink(p,61+6*k,128+7*Math.sin(k),1.8,paper);
  }else if(!fruit&&n===16){
   for(let k=0;k<5;k++){
    const u=59+k*12,v=130-14*Math.sin(k*pi/4);
    p.strokeStyle=k%2?'#d68419':'#ffbd16';p.lineCap='round';p.lineWidth=11;
    p.beginPath();p.moveTo(u,v+11);p.quadraticCurveTo(u+7,v,u,v-12);p.stroke();
   }
  }else if(!fruit&&n===17){
   p.save();p.translate(84,123);p.rotate(.41);
   for(let i=-1;i<=0;i++)for(let j=-1;j<=0;j++){
    rounded(i*25,j*25,25,25,3,'#54241b');rounded(i*25+3,j*25+3,16,17,3,'#91442a');
   }
   p.restore();
  }else{
   const tint=!fruit&&n===10?'#6ca339':fruit?accent:'#b9692b';
   for(let k=0;k<7;k++){
    const t=k*pi/3;
    grain(84+(k===6?0:22)*Math.cos(t),124+(k===6?0:22)*Math.sin(t),7,13,t+.8,k%2?tint:'#d29c53');
   }
  }
  type(p,fruit?'פיצוחים':n<9?'לשמור בקירור':'בת ים',84,182,22,light?dark:paper,130,true);
  if(fruit&&[13,15,17].includes(n)){
   p.fillStyle=bg;p.fillRect(12,167,144,28);type(p,'פירות מיובשים',84,182,20,light?dark:paper,140,true);
  }
  p.fillStyle=shadow;p.fillRect(0,0,168,206);
  p.restore();
 }
 const sideTitles=fruit?['ירקות טריים','פירות העונה']:['חטיפים וממתקים','מוצרי יסוד'];
 const frontTitles=fruit?['ישר מהשדה','פירות העונה']:['מאפים טריים','לחם טרי'];
 for(let s of [-1,1]){
  const i=s>0?1:0,v=660+i*152;
  p.fillStyle=dark;p.fillRect(0,v,1024,148);p.strokeStyle=gold;p.lineWidth=4;p.strokeRect(8,v+8,1008,132);
  type(p,sideTitles[i],512,v+73,104,'#fff4d9',780,true);
  for(const x of [90,934])emblem(p,x,v+74,50,fruit);
  card(s*2.45,2.51,3,4.22,.36,0,v,1024,148,s);
  rounded(1032,v,496,148,6,dark);p.strokeStyle=gold;p.strokeRect(1040,v+8,480,132);
  type(p,frontTitles[i],1280,v+74,80,'#fff3da',440,true);
  card(s*2.03,.42,-1.372,1.48,.278,1032,v,496,148);
 }
 p.fillStyle='#102e2d';p.fillRect(0,968,358,138);
 type(p,fruit?'ק״ג':'₪',61,1037,52,gold,82,true);
 type(p,fruit?'1.260':'18.00',222,1037,84,'#bdffd7',218);
 card(1.86,1.235,2.294,.342,.143,0,968,358,138);
 p.fillStyle=gold;p.fillRect(366,968,580,138);
 type(p,fruit?'מיץ סחוט טרי':'קפה לדרך',656,1037,91,dark,526,true);
 card(1.54,.495,1.951,1.12,.315,366,968,580,138);
 p.fillStyle=dark;p.fillRect(954,968,574,138);
 type(p,fruit?'טעמי העונה':'מבצע השבוע',1241,1037,95,'#fff3d3',534,true);
 card(-1.485,.535,1.897,.717,.184,954,968,574,138);
 card(-1.067,.535,2.715,1.34,.184,954,968,574,138,-1);
 for(let j=0;j<2;j++){
  const u=768*j;
  rounded(u,1114,762,162,6,j?'#b42f20':dark);
  p.strokeStyle='#ffd786';p.strokeRect(u+9,1123,744,144);
  const feature=fruit?['מיץ תפוזים','תוצרת הארץ']:['קפה לדרך','לחם מהתנור'];
  type(p,feature[j],u+382,1195,101,'#fff1c6',667,true);
  card((j?1:-1)*2.328,1.95,-.214,1.717,.368,u,1114,762,162);
 }
 // Limited-run window posters and the wider mural on each outer wall.
 // Their Hebrew headings, currency and hours use separate text runs.
 for(let j=0;j<3;j++){
  const u=512*j,v=1282;
  p.save();p.translate(u,v);
  const back=j===1?'#9d2e1b':dark,cream='#fff3ca',hot=fruit?'#ffca61':'#87e6db';
  rounded(0,0,506,248,8,back);
  p.lineWidth=5;p.strokeStyle=hot;p.strokeRect(9,9,488,230);
  const title=fruit?['מיץ סחוט','תפוזים','מהשדה לשכונה']:['קפה ומאפה','לחם כפרי','מכולת הים'];
  const focus=fruit?['12','5.90','פרי הדר']:['18','11.90','בת ים'];
  if(j<2){
   type(p,title[j],253,53,64,cream,461,true);
   type(p,focus[j],318,136,91,j?cream:hot,255);
   type(p,'₪',126,136,58,cream,85);
   type(p,fruit?(j?'לק״ג':'לכוס'):(j?'לכיכר':'עד הצהריים'),253,206,36,cream,446,true);
  }else{
   emblem(p,105,123,77,fruit);
   type(p,title[2],329,71,52,cream,300,true);
   type(p,focus[j],329,129,52,hot,288,true);
   type(p,fruit?'06:00–20:00':'06:00–23:00',329,190,33,cream,308);
  }
  p.restore();
  if(j<2)card((j?1:-1)*2.282,1.432,-.241,.852,.532,u,v,506,248);
  else{
   const s=fruit?1:-1;
   card(s*3.715,1.572,1.966,2.26,1.438,u,v,506,248,-s);
  }
 }
 return {
  tint(n){return colors[n]},
  price(x,h,z,n,w=.24,side=0){const [u,v]=tile(n);card(x,h,z,w,w*.65,u,v,168,116,side)},
  pack(x,h,z,n,w,d,side=0){const [u,v]=tile(n);card(x,h,z,w,d,u,v+120,168,206,side)},
   finish(){
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map:texture,toneMapped:false});
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    const panels=new T.Mesh(geo,mat);panels.name=fruit?'מחירים · ירקנייה':'מחירים · מכולת';poner(panels);tirar.push(texture,mat);
    return mat;
   }
 };
}

// Everything except the fan and printed labels shares the original static
// store batch. Coordinates are local to the shop threshold, floor at y = 0.
export function fitStall(ctx,{a,fruit,X,rod,ball,box,accent,trim,wood,metal,ivory,lite}){
 const {T,poner,solido}=ctx;
 const brass=fruit?0xc58c40:0xbd8254, steel=0x45565e, oak=fruit?0x945332:0x72452d;
 const warm=[.4,-1.4,0,-1], glaze=[.19,0,.44,-1], ceramic=[.38,0,.08,10];
 const tube=(path,r,c,m,n=8)=>rod(path.map(([x,y,z])=>[a+x,y-.39,70+z]),r,c,m,n);
 const round=(x,y,z,r,h,c,m,n=8)=>ball(a+x,y-.39,70+z,r,h,c,m,n);
 // Raised wood joinery, hand-set tile border and pilasters.
 for(let j=0;j<14;j++){
  const z=.19+.41*j;
  for(const s of [-1,1]){
   X(s*2.192,.011,z,.344,.006,.391,(j%2)?ivory:accent,ceramic);
   box(a+s*2.192,-.373,70+z,.168,.005,.168,(j%2)?accent:ivory,ceramic,pi/4);
   X(s*1.996,.012,z,.028,.008,.407,brass,metal);
  }
 }
 for(const s of [-1,1]){
  X(s*2.53,2.51,3,.14,.44,4.31,oak,wood);
  for(const y of [2.311,2.706])X(s*2.44,y,3,.06,.036,4.32,brass,metal);
  for(let j=0;j<=4;j++){
   const z=.875+j*1.064;
   X(s*2.387,1.166,z,.064,2.29,.043,oak,wood);
   if(!lite)for(let i=0;i<5;i++)X(s*2.399,.313+i*.41,z,.128,.04,.083,brass,metal);
  }
  // Ribbed brims and bright glass in the original pendant positions.
  for(const z of [1.2,3.55]){
   tube([[s*1.47,2.673,z],[s*1.47,2.705,z]],.259,brass,metal,22);
   tube([[s*1.47,2.632,z],[s*1.47,2.674,z]],.221,0xffcd77,warm,22);
   if(!lite)for(let j=0;j<10;j++){
    const u=tau*j/10;
    tube([[s*1.47+.25*Math.cos(u),2.693,z+.25*Math.sin(u)],[s*1.47+.044*Math.cos(u),2.93,z+.044*Math.sin(u)]],.009,oak,metal,4);
   }
  }
  X(s*3.127,1.12,4.59,.144,2.24,.152,oak,wood);
  for(let j=0;j<2;j++){
   X(s*(1.34+2*j),1.48,-.122,.041,2.13,.065,brass,metal);
   X(s*(1.34+2*j),2.424,-.17,.223,.171,.19,ivory,ceramic);
   X(s*(1.34+2*j),2.361,-.18,.259,.052,.218,brass,metal);
  }
  // Brackets terminate inside the stand footprint; pedestrian lane stays clear.
  tube([[s*3.34,1.745,-.11],[s*3.34,2.21,-1.514]],.031,steel,metal);
  for(const q of [-1,1])X(s*2.03+q*.792,.522,-1.327,.068,.899,.078,oak,wood);
  for(const h of [.075,.723])X(s*2.03,h,-1.312,1.695,.047,.078,brass,metal);
  for(let j=0;j<3;j++)X(s*2.03,.839+.123*j,-1.272+.26*j,1.664,.077,.027,oak,wood);
  for(let i=0;i<6;i++)X(s*(2.74+.157*i),3.103,-.716,.068,.887,.05,oak,wood);
 }
 for(const y of [2.606,3.573])X(0,y,-.699,7.505,.054,.06,brass,metal);
 for(const y of [2.253,3.015])X(0,y,5.336,6.78,.061,.109,oak,wood);
 for(let j=0;j<8;j++)X(-3.206+j*.916,3.411,2.696,.108,.093,5.476,oak,wood);
 for(let j=0;j<3;j++)X(0,3.328,1.1+j*1.89,6.96,.125,.17,brass,wood);
 // A small hooked garland sags from the eaves of each business.
 for(let piece=0;piece<3;piece++){
  const path=[];
  for(let n=0;n<=12;n++){
   const x=-3.48+piece*2.32+n*2.32/12,y=2.193-.042*Math.sin(n*pi/12);
   path.push([x,y,-1.443]);
   if(n%2){
    tube([[x,y,-1.443],[x,y-.05,-1.443]],.022,steel,metal,5);
    round(x,y-.076,-1.443,.035,.049,0xffcc73,warm,6);
   }
  }
  tube(path,.008,steel,metal,4);
 }
 for(const s of [-1,1]){
  const x=s*2.451;
  // Plaster roundels with a half citrus wheel or a sun above three waves.
  tube([[x,2.67,5.559],[x,2.67,5.483]],.394,brass,metal,32);
  tube([[x,2.67,5.473],[x,2.67,5.451]],.356,ivory,undefined,32);
  if(fruit){
   tube([[x,2.67,5.445],[x,2.67,5.415]],.309,0xf7871b,undefined,24);
   for(let j=0;j<8;j++)tube([[x,2.67,5.405],[x+.311*Math.cos(j*pi/4),2.67+.311*Math.sin(j*pi/4),5.405]],.011,ivory,undefined,5);
  }else{
   tube([[x,2.79,5.443],[x,2.79,5.41]],.129,0xe88f31,undefined,18);
   for(let j=0;j<3;j++)tube(Array.from({length:13},(_,n)=>[x+(n-6)*.042,2.486+j*.066+.024*Math.sin(n*pi/3),5.402]),.014,accent,undefined,5);
  }
 }
 // Countertop accessories stay inside x=.76..2.32 and z=1.95..3.50.
 X(1.54,.986,1.958,1.573,.029,.038,brass,metal);
 if(fruit){
  X(1.201,1.017,2.497,.515,.064,.44,0xd1dfc4,glaze);
  tube([[1.201,1.03,2.497],[1.201,1.236,2.497]],[.186,.124],accent,metal,14);
  tube([[1.201,1.215,2.497],[1.201,1.281,2.497]],[.106,.254],0x99a59a,glaze,22);
  for(let j=0;j<4;j++)round(1.201+.086*Math.cos(j*pi/2),1.337,2.497+.086*Math.sin(j*pi/2),.068,.073,j%2?0xfb9624:0xeb4e1d,undefined,10);
  round(1.204,1.423,2.507,.069,.075,0xffaa21,undefined,10);
  tube([[1.204,1.489,2.507],[1.145,1.515,2.517],[1.101,1.514,2.514]],[.009,.027,.003],0x56822c,undefined,5);
  // Curved scale face and red hand.
  tube([[1.201,1.132,2.357],[1.201,1.132,2.313]],.096,brass,metal,16);
  tube([[1.201,1.132,2.303],[1.201,1.132,2.298]],.078,ivory,undefined,16);
  tube([[1.201,1.132,2.289],[1.247,1.179,2.289]],.008,0xb83415,undefined,4);
 }else{
  // An enamel espresso machine and two demitasses.
  X(1.236,1.017,2.505,.554,.067,.464,steel,metal);
  X(1.236,1.27,2.638,.531,.446,.179,0x913529,glaze);
  X(1.236,1.422,2.469,.549,.176,.323,0xae3723,glaze);
  X(1.236,1.509,2.469,.55,.028,.325,brass,metal);
  for(let q=0;q<2;q++){
   const x=1.109+q*.239;
   tube([[x,1.351,2.414],[x,1.256,2.414]],[.069,.029],steel,metal,9);
   tube([[x,1.047,2.397],[x,1.157,2.397]],[.049,.073],ivory,glaze,14);
   tube([[x,1.158,2.397],[x,1.161,2.397]],.065,0x64321d,glaze,14);
   tube([[x+.055,1.135,2.397],[x+.093,1.128,2.397],[x+.091,1.093,2.397],[x+.053,1.085,2.397]],.011,ivory,glaze,6);
   round(x,1.423,2.295,.028,.028,q?0xffb84b:0x8deac5,warm);
  }
 }
 // Small details live on the existing checkout, well behind its outer edge.
 if(!lite){
  if(fruit){
   for(let j=0;j<=12;j++){
    const t=(j-6)*pi/8;
    tube([[1.201+.059*Math.sin(t),1.132+.059*Math.cos(t),2.292],[1.201+.072*Math.sin(t),1.132+.072*Math.cos(t),2.292]],.003,steel,metal,4);
   }
   round(1.201,1.132,2.281,.012,.012,brass,metal,7);
   for(let i=0;i<4;i++){
    const x=1.84+.187*(i%2),z=2.731+.196*Math.floor(i/2);
    tube([[x,.982,z],[x,1.242,z],[x,1.303,z],[x,1.366,z]],[.073,.073,.036,.033],i%2?0xf49312:0xaa3730,glaze,10);
    tube([[x,1.32,z],[x,1.363,z]],.04,accent,metal,10);
    tube([[x,1.051,z],[x,1.152,z]],.075,ivory,ceramic,10);
   }
  }else{
   // Copper rail and a clockwork pressure gauge on the machine front.
   for(const y of [1.36,1.49])X(1.236,y,2.297,.551,.017,.028,brass,metal);
   tube([[1.232,1.423,2.303],[1.232,1.423,2.283]],.058,brass,metal,18);
   tube([[1.232,1.423,2.28],[1.232,1.423,2.274]],.044,ivory,undefined,18);
   tube([[1.232,1.423,2.27],[1.216,1.453,2.27]],.004,steel,metal,5);
   for(let j=0;j<7;j++)X(1.017+j*.071,1.052,2.451,.017,.009,.277,brass,metal);
   tube([[1.476,1.484,2.592],[1.476,1.692,2.592],[1.084,1.692,2.592],[1.084,1.481,2.592]],.014,brass,metal,6);
   for(let j=0;j<3;j++){
    const x=1.088+j*.154;
    tube([[x,1.526,2.464],[x,1.609,2.464]],[.064,.041],ivory,glaze,10);
    tube([[x+.031,1.592,2.464],[x+.074,1.591,2.464],[x+.079,1.555,2.464],[x+.033,1.555,2.464]],.009,ivory,glaze,6);
   }
  }
 }
 // One animated object per store. Its motor is fixed above the walkable volume.
 if(lite)return null;
 tube([[0,3.419,3.53],[0,2.853,3.53]],.038,steel,metal,8);
 round(0,2.914,3.53,.139,.081,brass,metal,14);
 const blades=new Malla();
 for(let j=0;j<4;j++){
  const t=j*pi/2;
  blades.caja(.386*Math.cos(t),0,-.386*Math.sin(t),.726,.031,.158,lin(fruit?0xa2673a:0xf0dcbb),{giro:t,m:wood});
 }
 const fan=new T.Mesh(blades.geometria(T),solido);
 fan.position.set(a,2.48,73.53);fan.name=fruit?'מאוורר · ירקנייה':'מאוורר · מכולת';poner(fan);
 return fan;
}

// A single transparent strip per espresso machine. Uses the environment's
// paused clock, with no per-frame allocations or additional update loop.
export function steam(ctx,a){
 if(ctx.calidad==='baja')return null;
 const {T,poner,tirar,U}=ctx;
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{clock:U.uTiempo},
  vertexShader:`varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 st;
   uniform float clock;
   void main(){
    float h=st.y;
    float v=clock*2.4-h*9.;
    float x=abs(st.x-.5)-.256;
    float d=x+.055*sin(v+st.x*9.)*h+.019*cos(v*.68+3.);
    float w=.009+.045*h;
    float opacity=.41*exp(-d*d/(w*w))*smoothstep(.0,.12,h)*(1.-smoothstep(.25,1.,h));
    gl_FragColor=vec4(.92,.94,1.,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(new T.PlaneGeometry(.468,.222),material);
 mesh.name='אדים · קפה';mesh.position.set(a+1.228,.882,72.39);
 poner(mesh);tirar.push(material);return mesh;
}

