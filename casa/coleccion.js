// Bat Yam · Interchangeable models share the house material atlas.
// Each variant is one batch. Inactive variants are deliberately invisible to
// color, depth and shadow passes. Only stable keys are stored, never mesh data.
import {floorY} from './planta.js';
const {sin,cos,PI}=Math,H=PI/2;
const pine=[225,201,169],nut=[213,185,153],cream=[252,242,211],clay=[191,91,61],
 lagoon=[34,107,117],slate=[39,55,74],sage=[107,149,121],honey=[210,147,66],
 ink=[32,36,39],gilt=[215,161,96],white=[249,246,235],rust=[153,65,39];
const lift=v=>{v.y+=floorY};
export function collection(tools){
 const groups=[];
 function offer(room,key,title,labels,build){
   const meshes=labels.map((label,n)=>{
     const k=tools.batch(tools.inside,lift);
     build(k,n);
     const mesh=k.join(title+' · '+label);
     mesh.visible=n===0;
     return mesh;
   });
   groups.push({room,key,title,labels,meshes});
 }
 function select(values){
   for(const {key,meshes} of groups){
     const n=values?.[key],i=Number.isInteger(n)&&n>=0&&n<meshes.length?n:0;
     meshes.forEach((m,j)=>m.visible=j===i);
   }
 }
 return {offer,select,groups};
}

function book(k,x,y,z,w,d,c,a=0){
 k.box('linen',c,x,y+.017,z,w,.034,d,0,a);
 k.box('paint',cream,x+.002*sin(a),y+.017,z+.002*cos(a),w-.007,.024,d-.002,0,a);
 k.box('paint',gilt,x,y+.035,z,w*.47,.003,d*.08,0,a);
}
function headphones(k,x,y,z){
 // Over-ear headphones laid flat, with a split headband and two ear pads.
 const {rod,rim,box}=k;
 rim('metal',ink,x,y+.023,z,.093,.094,.121,H);
 rim('leather',nut,x,y+.023,z,.101,.102,.106,H);
 for(const s of [-1,1]){
   box('metal',gilt,x+s*.081,y+.024,z+.044,.027,.018,.058,0,-s*.37);
   rod('metal',slate,x+s*.069,y+.025,z+.068,.049,.041,.049);
   rod('metal',gilt,x+s*.069,y+.048,z+.068,.038,.006,.038);
   rod('paint',ink,x+s*.069,y+.052,z+.068,.035,.005,.035);
   rim('leather',ink,x+s*.069,y+.013,z+.068,.047,.047,.24,H);
 }
}
function travelCase(k,x,y,z,c){
 const {box,rod,drop}=k;
 drop('wool',c,x,y+.079,z,.148,.078,.217);
 for(const d of [-1,1]){
   box('leather',nut,x,y+.155,z+d*.129,.241,.014,.024);
   box('metal',gilt,x+.115,y+.151,z+d*.129,.023,.019,.035);
 }
 rod('leather',ink,x,y+.152,z,.008,.103,.008,H);
}
export function suitesCollection(k,sign,offer){
 const sea=sign<0,room=sea?'roomSea':'roomGarden',c=sea?lagoon:clay,b=sea?slate:rust;
 const z=sea?-2.795:2.095, desk=z+sign*1.97;
 const {box,rod,rim,lite}=k;
 // The purse and the book cannot obstruct a route, even from the doorway.
 offer(room,room+'-bench','Bench at the foot',['Tufted','Travel trunk','Slats'],(bch,n)=>{
   const {box,rod,bud,drop}=bch,x=-4.563;
   for(const s of [-1,1])for(const t of [-1,1]){
     rod('walnut',nut,x+s*.153,.146,z+t*.614,.027,.276,.027);
     rod('metal',gilt,x+s*.153,.045,z+t*.614,.029,.071,.029);
   }
   box('walnut',nut,x,.251,z,.398,.072,1.411);
   if(n===0){
     drop('wool',c,x,.359,z,.215,.102,.728);
     for(let i=-3;i<=3;i++)for(const side of [-1,1])
       bud('linen',b,x+.084*side,.455,z+.161*i,.013,.006,.013);
     for(const s of [-1,1])box('metal',gilt,x+s*.2,.247,z,.007,.012,1.38);
     book(bch,x,.46,z-.37*sign,.24,.306,cream,.13);
     if(sea)headphones(bch,x,.496,z-.37*sign);
     else book(bch,x,.496,z-.37*sign,.187,.238,sage,-.04);
   }else if(n===1){
     box('leather',c,x,.255,z,.418,.341,1.39);
     box('walnut',nut,x,.442,z,.436,.053,1.412);
     for(const s of [-1,1]){
       box('leather',nut,x,.479,z+s*.434,.443,.021,.056);
       box('leather',nut,x+.219,.287,z+s*.434,.021,.368,.056);
       box('metal',gilt,x+.23,.395,z+s*.434,.014,.067,.106);
       for(const dir of [-1,1])box('metal',gilt,x+.211,.257+dir*.141,z+s*.659,.027,.071,.088);
     }
     box('leather',b,x+.224,.305,z,.054,.034,.217);
     travelCase(bch,x,.47,z+.084,b);
   }else{
     for(let j=-3;j<=3;j++)box('oak',pine,x+.061*j,.306,z,.051,.044,1.451);
     drop('wool',cream,x,.391,z-.275,.206,.066,.361);
     travelCase(bch,x,.325,z+.33,c);
   }
 });
 offer(room,room+'-bed','Headboard',['Petals','Weave','Oak'],(p,n)=>{
   const {box,drop}=p;
   box('walnut',nut,-7.106,.64,z,.246,1.274,3.64);
   if(n===2){
     for(let i=-17;i<=17;i++)box('oak',pine.map(t=>t*(.86+.1*sin(i*5))),-6.969,.659,z+i*.10,.048,1.177,.077);
   }else if(n===0){
     for(let i=-7;i<=7;i++){
       const top=1.25+.173*cos(.414*i),a=z+i*.223;
       drop('wool',Math.abs(i)>4?cream:c,-7.012,top*.50,a,.095,top*.505,.112);
       if(!lite)box('metal',gilt,-6.918,.681,a,.009,.216,.005);
     }
   }else{
     for(let i=-12;i<=12;i++)box('oak',pine,-6.955,.631,z+i*.142,.044,1.218,.022);
     for(let j=0;j<19;j++)box('linen',j%3?cream:c,-6.949,.063+j*.064,z,.025,.045,3.44);
     for(let i=-11;i<=11;i+=2)box('walnut',nut,-6.929,.64,z+i*.142,.016,1.223,.021);
   }
 });
 offer(room,room+'-seat','Window seat',['Low chair','Pouf','Stool'],(p,n)=>{
   const {rod,rim,drop,box}=p,x=-4.705,t=desk-sign*.412;
   if(n===1){
     rod('walnut',nut,x,.05,t,.225,.10,.225);
     rod('wool',c,x,.329,t,.268,.467,.268);
     rod('linen',cream,x,.574,t,.281,.074,.281);
     rim('metal',gilt,x,.171,t,.271,.271,.225,H);
   }else{
     for(const s of [-1,1])for(const v of [-1,1]){
       rod('walnut',nut,x+.164*s,.254,t+.153*v,.023,.508,.023,.07*v,0,.081*s);
       rod('metal',gilt,x+.184*s,.031,t+.17*v,.024,.044,.024);
     }
     rod('oak',pine,x,.479,t,.261,.047,.261);
     drop('linen',c,x,.529,t,.248,.061,.245);
     if(n===0){
       for(const s of [-1,1])box('walnut',nut,x+.186*s,.685,t-.191*sign,.036,.494,.029,-.085*sign);
       drop('wool',c,x,.851,t-.224*sign,.267,.171,.061,-.16*sign);
       for(let j=-1;j<2;j++)p.bud('metal',gilt,x+.117*j,.854,t-.282*sign,.012,.012,.007);
     }else rim('metal',gilt,x,.222,t,.232,.232,.213,H);
   }
 });
 // Folded cotton runner, a slim picture light and a shadow gap over the bed.
 const rail=z+sign*.01;
 box('walnut',nut,-7.173,2.406,rail,.183,.038,1.83);
 box('glow',[249,184,112],-7.079,2.392,rail,.011,.009,1.75);
 for(const s of [-1,1]){
   box('metal',gilt,-7.185,2.435,z+s*.67,.135,.027,.022);
   if(s===1)if(s===1)for(let j=0;j<(lite?4:9);j++)box('oak',pine,-3.79,.369+.179*j,z+sign*1.28,.035,.036,1.68);
 }
  // Sculpted bedside alarm on a stack of books.
 const t=z-sign*1.315;
 rod('paint',b,-6.69,.827,t,.079,.061,.079,0,0,H);
 rim('metal',gilt,-6.65,.827,t,.081,.081,.112,0,H);
 rod('paint',cream,-6.652,.827,t,.074,.009,.074,0,0,H);
 for(let j=0;j<12;j++){
   const a=j*PI/6;
   box('paint',b,-6.646,.827+.059*cos(a),t+.059*sin(a),.003,.012,.004,a);
 }
 box('metal',ink,-6.642,.843,t-.012,.006,.048,.005,-.73);
 box('metal',b,-6.641,.836,t+.017,.008,.039,.005,1.23);
 for(const d of [-1,1])rod('metal',gilt,-6.69,.766,t+d*.048,.008,.047,.008,d*.4);
}


function tea(k,x,y,z){
 const {rod,drop,rim,pot,box}=k;
 rod('walnut',nut,x,y+.012,z,.312,.023,.312);
 rim('metal',gilt,x,y+.026,z,.302,.302,.193,H);
 const t=x+.089;
 drop('porc',lagoon,t,y+.124,z-.026,.122,.102,.122);
 rod('porc',cream,t,y+.218,z-.026,.073,.021,.073);
 rim('metal',gilt,t,y+.23,z-.026,.071,.071,.067,H);
 rod('metal',gilt,t,y+.244,z-.026,.021,.028,.021);
 rim('walnut',nut,t+.109,y+.146,z-.026,.082,.073,.228);
 pot('porc',lagoon,t-.12,y+.156,z-.026,.043,.162,.043,0,0,.87);
 for(const d of [-1,1]){
   let px=x-.112,pz=z+.141*d;
   rod('porc',cream,px,y+.031,pz,.094,.014,.094);
   pot('porc',clay,px,y+.081,pz,.061,.089,.061);
   rod('paint',rust,px,y+.126,pz,.056,.003,.056);
   rim('metal',gilt,px,y+.125,pz,.061,.061,.081,H);
   rim('porc',clay,px-.062,y+.086,pz,.027,.029,.093);
   box('metal',gilt,px+.087,y+.041,pz,.009,.005,.116);
 }
}
function vinyl(k,x,y,z){
 const {box,rod,rim}=k;
 box('walnut',nut,x,y+.042,z,.514,.08,.394);
 box('metal',ink,x,y+.083,z,.5,.012,.38);
 rod('metal',gilt,x+.053,y+.101,z,.164,.027,.164);
 rod('paint',ink,x+.053,y+.118,z,.159,.012,.159);
 for(let j=0;j<(k.lite?2:7);j++){
   const r=.069+j*.013;
   rim('metal',slate,x+.053,y+.124,z,r,r,.018,H);
 }
 rod('paint',clay,x+.053,y+.126,z,.048,.003,.048);
 rod('metal',gilt,x+.053,y+.13,z,.005,.013,.005);
 rod('metal',slate,x-.193,y+.119,z+.121,.038,.056,.038);
 box('metal',gilt,x-.145,y+.151,z+.018,.011,.011,.24,0,-.434);
 box('paint',cream,x-.096,y+.143,z-.09,.027,.028,.041);
 for(const s of [-1,1]){
   const a=x+.402*s;
   box('walnut',nut,a,y+.133,z,.168,.261,.184);
   box('paint',ink,a,y+.133,z-.092,.155,.249,.009);
   for(const [r,h] of [[.056,.091],[.03,.199]]){
     rod('paint',slate,a,y+h,z-.104,r,.021,r,H);
     rim('metal',gilt,a,y+h,z-.116,r,r,.058);
     rod('paint',ink,a,y+h,z-.116,r*.51,.009,r*.51,H);
   }
 }
 headphones(k,x-.11,y,z-.36);
}
function sketch(k,x,y,z){
 for(const d of [-1,1]){
   const u=x+d*.151;
   k.box('linen',slate,u,y+.01,z,.302,.018,.383);
   k.box('paint',cream,u,y+.024,z,.293,.013,.374);
   if(d===-1){
     for(let j=0;j<8;j++){
       k.box('metal',ink,u,y+.031,z-.12+j*.028,.244,.001,.002);
       k.bud('paint',lagoon,u+.095*cos(j*6.02),y+.033,z-.12+j*.028,.016,.003,.008);
     }
   }else{
     for(let j=0;j<3;j++){
       const c=[clay,lagoon,slate][j];
       k.rod('paint',c,u+.048*(j-1),y+.033+j*.002,z+.056*(j-1),.069,.002,.069);
     }
   }
 }
 for(let j=0;j<7;j++)k.rim('metal',gilt,x,y+.032,z-.15+j*.05,.019,.019,.044);
 k.rod('oak',pine,x-.363,y+.077,z+.084,.057,.152,.057);
 for(let i=0;i<6;i++)k.rod('paint',[clay,lagoon,honey][i%3],x-.363+.029*cos(i),y+.179,z+.084+.029*sin(i),.007,.21,.007,.21,i);
 book(k,x+.259,y,z+.346,.289,.189,clay,-.24);
}
export function loungeCollection(k,offer){
 const {box,rod,rim,lite}=k,x=.31,z=-3.12;
 offer('salaAlta','table','Coffee table',['Stone','Walnut','Marble'],(p,n)=>{
   const {box,rod,rim,drop}=p;
   if(n===0){
     for(const s of [-1,1]){
       rod('stone',cream,x+.218*s,.233,z-.063*s,.183,.411,.183);
       rod('metal',gilt,x+.218*s,.061,z-.063*s,.187,.041,.187);
     }
     rod('stone',cream,x,.457,z,.568,.102,.568);
     rim('metal',gilt,x,.433,z,.569,.569,.104,H);
     rim('porc',cream,x,.5,z,.563,.563,.14,H);
   }else if(n===1){
     for(const s of [-1,1])for(const d of [-1,1])rod('walnut',nut,x+.263*s,.234,z+.32*d,.044,.442,.044,.12*d,0,-s*.19);
     box('oak',pine,x,.463,z,.971,.09,1.03);
     for(const s of [-1,1])box('metal',gilt,x+.486*s,.439,z,.005,.015,1.024);
     box('walnut',nut,x,.174,z,.711,.043,.806);
     for(let j=0;j<3;j++)book(p,x,.196+j*.035,z+.134,.329,.279,[cream,clay,lagoon][j],.12*j);
   }else{
     rod('walnut',nut,x,.23,z,.306,.423,.306);
     for(let j=0;j<28;j++){
       const t=2*PI*j/28;
       rod('oak',pine,x+.297*cos(t),.227,z+.297*sin(t),.025,.394,.025);
     }
     rod('marble',white,x,.474,z,.558,.068,.558);
     rim('metal',gilt,x,.446,z,.558,.558,.317,H);
   }
 });
 offer('salaAlta','seating','Sofas',['Bouclé','Stitched','Linen'],(p,n)=>{
   const {box,drop,bud}=p;
   for(const side of [-1,1]){
     const a=x+side*1.56,c=n===0?(side<0?[130,169,160]:[217,156,124]):n===1?slate:cream;
     if(n===2)box('wool',cream,a+.399*side,.701,z,.225,.887,2.46,0,0,-.115*side);
     else drop('wool',c,a+.384*side,.666,z,.157,.531,1.246,0,0,-.12*side);
     for(let i=-1;i<=1;i++){
       const pos=z+.72*i;
       if(n===2)box('wool',white,a-side*.062,.401,pos,.812,.198,.702);
       else drop('wool',c,a-.051*side,.409,pos,.426,.125,.364);
       drop('wool',n===1?c:white,a-side*.059,.493,pos,.458,.074,.377);
       drop('linen',c,a+.204*side,.812,pos,.18,.38,.42,0,0,-.17*side);
       if(n!==2)for(const j of [-1,1]){
         bud('linen',cream,a+.022*side,.854,pos+.137*j,.021,.019,.021);
         if(n===1&&!lite)for(let row=0;row<6;row++)box('linen',cream,a-.478*side,.414,pos+j*(.04+.05*row),.007,.016,.023);
       }
     }
   }
 });
 // Three functional identities on the garden side, away from the tea hotspot.
 offer('salaAlta','tabletop','Window table',['Record player','Tea','Sketches'],(p,n)=>{
   [vinyl,tea,sketch][n](p,-.92,.767,3.08);
 });
 // Recessed display between the two rooms, viewed from the library.
 for(const y of [.917,1.468,2.044]){
   box('walnut',nut,-2.72,y,-.3,.213,.04,.986);
   box('metal',gilt,-2.611,y,-.3,.012,.013,.954);
   box('glow',honey,-2.684,y-.024,-.3,.027,.008,.888);
 }
 for(let j=0;j<9;j++){
   const a=-.66+j*.056,h=.22+.071*cos(j);
   box('linen',[slate,lagoon,cream,clay][j%4],-2.713,.938+h/2,a,.166,h,.052);
   box('paint',gilt,-2.627,.979,a,.004,.012,.042);
 }
 k.plant(-2.699,1.49,-.058,.104);
 for(let j=0;j<3;j++){
   const a=-.637+.134*j;
   k.pot('porc',[cream,lagoon,slate][j],-2.689,1.56+.022*j,a,.064,.144+.044*j,.064);
   rod('porc',gilt,-2.689,1.654+.044*j,a,.032,.06,.032);
 }
 // Slender framed record sleeves by the dining table.
 for(let j=0;j<3;j++){
   const q=2.11+.715*j;
   box('oak',pine,1.496,1.687,q,.026,.742,.669);
   box('linen',[slate,clay,lagoon][j],1.474,1.687,q,.021,.695,.627);
   rod('paint',ink,1.458,1.687,q,.24,.019,.24,0,0,H);
   rod('paint',cream,1.441,1.687,q,.073,.017,.073,0,0,H);
   for(let i=0;i<(lite?1:4);i++)rim('metal',gilt,1.442,1.687,q,.112+.038*i,.112+.038*i,.024,0,H);
 }
}
export function bathCollection(k,offer){
 // Repeat the window's rhythm in a slim, shallow shelving unit above the bench.
 const {box,rod,rim,plant}=k;
 for(const z of [1.834,2.652])box('metal',gilt,1.729,1.677,z,.035,1.266,.029);
 for(const y of [1.12,1.654,2.205])box('teak',pine,1.748,y,2.237,.224,.038,.853);
 plant(1.761,1.676,2.435,.102);
 for(let j=0;j<5;j++){
   const z=1.946+.137*j,y=1.143,h=.14+.095*(j%2),color=[clay,cream,lagoon,slate,cream][j];
   rod('porc',color,1.768,y+h*.5,z,.051,h,.051);
   rod('metal',gilt,1.768,y+h+.016,z,.033,.029,.033);
   box('paint',white,1.819,y+h*.5,z,.005,.065,.065);
 }
 offer('banoAlto','bath','Bath bench',['Cane','Stone','Teak'],(p,n)=>{
   const x=1.942,z=3.08;
   if(n===0){
     for(let j=-3;j<=3;j++)p.box('teak',pine,x+.063*j,.494,z,.056,.076,1.714);
     for(const s of [-1,1])for(const t of [-1,1])p.rod('teak',nut,x+s*.168,.234,z+t*.728,.037,.46,.037);
     for(let j=-2;j<=2;j++)p.box('oak',pine,x+j*.069,.147,z,.059,.036,1.492);
     for(let j=0;j<3;j++){
       p.rod('wool',j===1?lagoon:cream,x,.256,z+j*.188-.18,.086,.34,.086,0,0,H);
       p.rim('linen',sage,x+.174,.256,z+j*.188-.18,.062,.062,.078,0,H);
     }
   }else{
     p.box(n===1?'marble':'teak',n===1?white:pine,x,.494,z,.44,.076,1.714);
     for(const pos of [2.32,3.84])p.box(n===1?'stone':'walnut',n===1?cream:nut,1.944,.227,pos,.395,.458,.047);
   }
 });
 // Rounded soap tray, brush and three fragrance reeds.
 rod('porc',cream,1.97,.552,2.858,.111,.031,.111);
 rim('metal',gilt,1.97,.568,2.858,.106,.106,.111,H);
 k.pot('porc',clay,1.97,.63,2.858,.066,.131,.066);
 for(let i=-2;i<3;i++)rod('oak',nut,1.97,.802,2.858+i*.024,.003,.246,.003,.17*i);
}

