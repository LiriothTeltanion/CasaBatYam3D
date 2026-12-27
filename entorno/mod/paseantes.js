import {book,camera,balloon} from './gestos-paseo.js';
// Near-camera clothing, faces and movement for the park.
// Reuse Figura's joint stream. Each detail shares the parent's draw call.
import {lin} from './comun.js';
import {materialSolido} from './solido.js';

const cloth=[.84,0,0,-1], metal=[.31,0,.4,-1], lens=[.19,0,.28,-1];
const {sin,cos,PI}=Math;
export function vestir(f,options,light=false){
 const seated=options.postura==='sienta',dress=options.ropa==='vestido';
 const short=options.ropa==='corto', bag=options.mochila;
 const long=options.largoPelo>0, dark=lin(options.pelo||'#382624');
 const hw=long||dress?.93:1.03, n=light?10:12, y0=seated?-.38:0;
 const cream=0xf4ebd0,brown=0x744932;
 const tube=(v,r,c,m=cloth,q=light?4:6)=>f.tubo(v,r,q,lin(c),{m,cierra:true});
 const ring=(x,y,z,w,d,thick,c,m=cloth)=>f.torno([[x,y,z,w,d],[x,y+thick,z,w,d]],n,lin(c),m);
 const lean=seated?.12:-.03;
 f.parte([0,0,0,0]);
 f.fija=(x,y,z)=>[x*cos(lean)-(y-.92)*sin(lean),.92+y0+x*sin(lean)+(y-.92)*cos(lean),z];
 // Collar, striped hems and straps follow the same transform as the torso.
 ring(.001,1.439,0,.077,.144*hw,.009,cream);
 if(!seated){
  if(dress){
   ring(.005,1.046,0,.111,.154,.038,brown);
   ring(.005,1.068,0,.112,.156,.006,0xc39b5d);
  }else{
   for(const [y,w,d] of [[1.182,.115,.16],[1.242,.123,.172],[1.302,.121,.18]]){
    ring(.012,y,0,w+.004,d*hw+.006,short?.021:.012,short?0xffcf78:0x30535b);
    if(!light)ring(.012,y+.02,0,w,d*hw,.004,cream);
   }
  }
 }
 if(bag){
  for(const s of [-1,1]){
   tube([[-.155,1.37,s*.085],[-.025,1.448,s*.126],[.065,1.402,s*.14],[.111,1.26,s*.118],[.086,1.15,s*.11],[-.045,1.086,s*.135],[-.166,1.089,s*.094]],.016,0x343946);
  }
  f.torno([[-.22,1.052,0,.035,.084],[-.245,1.096,0,.043,.113],[-.24,1.213,0,.046,.097],[-.216,1.23,0,.033,.084]],n,lin(0x5b8293),cloth);
  ring(-.246,1.188,0,.047,.1,.008,0xd2995d);
  f.caja(-.277,1.285,0,.012,.055,.076,lin(0xe1a962),{m:cloth});
 }
 if(options.bolso){
  // Slung across the body, clear of the moving elbow.
  tube([[.03,.95,.244],[.108,1.11,.075],[.146,1.28,-.043],[.069,1.403,-.112],[0,1.45,-.108],[-.088,1.37,-.09],[-.109,1.14,.035],[-.044,.952,.224]],.011,brown);
  ring(.019,.922,.235,.137,.05,.021,0xdd9b4a);
 }
 if(options.reading){
   tube([[.031,1.451,-.078],[.096,1.391,-.055],[.134,1.34,0],[.096,1.391,.055],[.031,1.451,.078]],.0035,0xb77c30,metal);
   ring(.14,1.318,0,.008,.014,.024,0xf4bd5a,metal);
 }
 if(short&&!seated){
   // Small embroidered badge on the tee. Its vertices follow the chest.
   ring(.111,1.327,.081,.009,.022,.035,cream);
   ring(.118,1.334,.081,.005,.013,.018,0x26868b);
 }
 if(options.camera)camera(f);
 if(options.balloon)balloon(f,light);
 // Profile, glasses, copper earrings and lock highlights. Adjacent skin
 // details never become detached when the shader turns the head.
 for(const s of [-1,1]){
  const z=.031*s;
  if(!light){


   for(let j=0;j<5;j++){
    const a=.15+j*.151;
    const strand=long?[[-.056,1.54-options.largoPelo,a*s*.066,.011,.019],[-.069,1.59-options.largoPelo*.6,a*s*.082,.031,.026],[-.055,1.603,a*s*.076,.05,.024],[-.04,1.677,a*s*.079,.066,.024],[0,1.737,a*s*.06,.048,.016]]:[[-.076,1.61,a*s*.064,.01,.013],[-.078,1.687,a*s*.082,.021,.02],[-.053,1.727,a*s*.064,.032,.022],[.008,1.755,a*s*.022,.038,.019]];
    f.torno(strand,6,dark.map(k=>k*(.83+.2*(j%3))),cloth);
   }
  }
  if(long)ring(.017,1.574,.076*s,.009,.008,.025,0xf1b553,metal);
  if((seated&&!short)||(!short&&!long&&!bag)){
   const rim=Array.from({length:17},(_,j)=>{
    const a=j*PI/8; return [.117-.008*cos(a),1.63+.019*sin(a),s*(.034+.026*cos(a))];
   });
   tube(rim,.0029,seated?0x4d382e:0x18313c,metal);
   tube([[.109,1.631,s*.059],[.058,1.636,s*.075],[.008,1.63,s*.081]],.0031,0x423233,metal);
   if(!seated)f.torno([[.116,1.613,s*.034,.004,.012],[.117,1.632,s*.034,.007,.026],[.116,1.647,s*.034,.004,.019]],n,lin(0x244050),lens);
  }
 }
 if((seated&&!short)||(!short&&!long&&!bag))tube([[.117,1.632,-.009],[.122,1.637,0],[.117,1.632,.009]],.0027,0x423233,metal);
 f.fija=(x,y,z)=>[x,y+y0,z];
 if(!dress&&!seated){
  // Continuous waistband keeps moving upper thighs inside the shirt.
  f.torno([[0,.842,0,.148,.191],[0,.92,0,.142,.183],[0,1.029,0,.117,.17]],n,[1,1,1],[.82,2,0,-1]);
  ring(0,.835,0,.152,.194,.017,0x30535b);
 }
 if(dress&&!seated){
  ring(0,.521,0,.224,.247,.017,cream);
  ring(0,.56,0,.219,.242,.009,0xf5c068);
 }
 for(const s of [-1,1]){
  const z=s*.212*hw;
  if(!seated){
    f.parte([-s*.42,1.4,0,0]);ring(0,1.241,z*1.05,.048,.046,.013,cream);
    f.parte([-s*.42,1.4,-.35,1.135],[0,.3]);
    if(s===-1)ring(.007,.911,z*1.1,.029,.026,.027,0x3b3936);
    if(s===-1)f.caja(.008,.925,z*1.1-.024,.035,.036,.008,lin('#bd874d'),{m:metal});
  }
  f.parte([seated?0:s*.44,.9+y0,seated?0:1,.49+y0],seated?[1.50,1.46]:[0,0]);
  ring(.052,.004,s*.092,.136,.049,.017,0x544a46);
  if(!light)for(let j=0;j<3;j++){
    tube([[.05+.018*j,.076-.006*j,s*.092-.022],[.05+.018*j,.084-.006*j,s*.092],[.05+.018*j,.076-.006*j,s*.092+.022]],.0035,0x43515d);
  }
 }
 f.parte([0,0,0,0]);f.fija=null;
 if(options.reading)book(f);
 return f;
}

// Pivot both positions and normals. A stance leg straightens on contact;
// the idle cycle is independent from the stride so seated people still talk.
export function materialPaseantes(T,U){
 return materialSolido(T,U,{nombre:'paseantes',instancias:true,corte:false,
 declV:`attribute vec4 aPaso,aAnda; attribute vec2 aBase;
 mat2 twist(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}`,
 mover:`
 vec3 q=position;
 vec3 nn=normal;
 float t=uTiempo+aAnda.y, f=uTiempo*aAnda.x+aAnda.y;
 float gait=aAnda.z;
 if(aMat.w< -1.5&&aMat.w> -2.5) q.y=mix(aBase.y,q.y,smoothstep(.012,.11,abs(mod(t,4.07)-.29)));
 float side=sign(aPaso.x),foot=side*sin(f),air=max(0.,side*cos(f));
 bool arm=aPaso.y>1.2,seat=aAnda.w<.5,reading=seat&&aAnda.w>.12;
 float knee=aBase.y;
 if(arm)knee+=gait*(.17-.15*foot+.78*smoothstep(7.4,10.,aAnda.x))+.08*sin(t*1.8);
 else knee+=gait*aPaso.z*(.04+.80*air*air);
 float swing=aBase.x+aPaso.x*sin(f)*gait;
 if(arm)swing+=.04*sin(t*2.)-.10;
 if(aPaso.w>0.){
   mat2 r=twist(arm?knee:-knee);vec2 pivot=vec2(0.,aPaso.w);
   q.xy=r*(q.xy-pivot)+pivot;nn.xy=r*nn.xy;
 }
 if(aPaso.y>0.){
  mat2 r=twist(swing);vec2 pivot=vec2(0.,aPaso.y);
  q.xy=r*(q.xy-pivot)+pivot;nn.xy=r*nn.xy;
 }
 float chest=seat?.79:1.15;
 if(seat&&aAnda.w>=0.&&q.x>.11&&q.y>.62&&q.y<1.04&&aPaso.y==0.){
   vec2 pivot=vec2(.12,.77);
   float gesture=(.23*sin(t*2.2+sign(q.z))+.08*cos(t*.79)-.41)*smoothstep(.11,.2,q.x);
   if(reading)gesture=(.27+.038*sin(t*1.8))*smoothstep(.11,.2,q.x);
   mat2 r=twist(gesture);q.xy=r*(q.xy-pivot)+pivot;nn.xy=r*nn.xy;
 }
 float head=smoothstep(chest+.31,chest+.37,q.y);
 float glancing=head*(.18*sin(t*1.3)+.13*sin(t*.71));
 bool ribbon=aMat.w< -2.5;
 if(ribbon){
   float gust=smoothstep(1.33,2.07,position.y);
   q.x+=gust*(.069*sin(t*1.7)-.14*gait);
   q.z+=gust*.087*cos(t*1.38);q.y-=gust*(.029+.024*sin(t*1.13));
   glancing=0.;head=0.;
 }
 if(reading)glancing*=.33;
 if(head>0.){
   vec2 pivot=vec2(.0,chest+.339);
   mat2 nod=twist(head*((reading?-.32:0.)+.041*sin(t*2.3)+.024*cos(t*.7)));
   q.xy=nod*(q.xy-pivot)+pivot;nn.xy=nod*nn.xy;
 }
 float shoulder=smoothstep(chest-.29,chest+.21,q.y);
 mat2 turn=twist(glancing+.082*sin(f)*gait*shoulder);
 q.xz=turn*q.xz;nn.xz=turn*nn.xz;
 q.y+=shoulder*.005*sin(t*2.4);
 q.y+=gait*(.025*cos(2.*f)-.023);
 q.z+=shoulder*.018*sin(f)*gait;
 if(aAnda.w<0.&&aPaso.y>.01&&aPaso.y<.6){
  mat2 kick=twist(.05+.12*sin(uTiempo*2.32+1.13));
  q.xy=kick*(q.xy-vec2(0.,.52))+vec2(0.,.52);
  nn.xy=kick*nn.xy;
 }
 if(aMat.y>1.5){
  // Rest-space fabric shading prevents swimming while someone turns.
  vC.rgb*=.945+.041*sin(position.y*101.+position.z*13.)+.022*cos(231.*position.z+sin(position.y*29.));
  if(position.y<.87&&aPaso.y==0.&&aMat.y>1.5)q.x+=.019*sin(f)*gait*(.87-position.y);
 }
 W=(M*vec4(q,1.)).xyz;n=normalize(mat3(M)*nn);
 `});
}

