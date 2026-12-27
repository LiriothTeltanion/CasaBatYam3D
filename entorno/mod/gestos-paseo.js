// Sculpted details in the existing Figura stream. Every
// vertex inherits its local rest transform, instance tint and joint data.
import {lin} from './comun.js';
const skin=[.68,0,.04,-1],soft=[.84,0,0,-1],eye=[.24,0,.12,-2];
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
function oval(f,x,y,z,w,h,d,c,m=skin,n=9){
 const levels=n>9?[-.99,-.82,-.45,0,.45,.82,.99]:[-.97,-.59,0,.59,.97];
 f.torno(levels.map(l=>{const k=Math.sqrt(1-l*l);return [x,y+h*l,z,w*k,d*k]}),n,c,m);
}
export function portrait(f,p,h,detail,long,hat){
 const before=f.nv,n=detail?22:12;
 // Jaw, cheek and forehead are separate cross-sections. Cheek colour
 // belongs to the skin itself, avoiding a second shell and z-fighting.
 f.torno([[.035,1.511,0,.027,.025],[.026,1.523,0,.057,.045],
  [.021,1.548,0,.076,.062],[.017,1.58,0,.09,.075],
  [.014,1.604,0,.095,.082],[.013,1.631,0,.096,.083],
  [.009,1.671,0,.095,.081],[.004,1.705,0,.083,.073],
  [0,1.731,0,.064,.058],[0,1.749,0,.027,.027]],n,p,skin);
 const cheek=mix(p,lin('#dc6453'),.33),lip=mix(p,lin('#792d30'),.80);
 for(let i=before;i<f.nv;i++){
   const z=Math.abs(f.p[i*3+2]),row=Math.floor((i-before)/(n+1));
   if(row!==3&&row!==4)continue;
   const amount=Math.max(0,1-Math.abs(z-.053)/.031);
   for(let a=0;a<3;a++)f.c[i*4+a]=mix(p,cheek,amount)[a];
 }
 const ink=lin('#33202b'),glint=lin('#fff9e7');
 const brow=mix(h,ink,.53),nose=mix(p,lin('#ed9c74'),.17);
 const tube=(pts,r,col)=>f.tubo(pts,r,detail?6:4,col,{m:soft,cierra:true});
 const eyeY=f.fija(0.104,1.631,0)[1];
 for(const s of [-1,1]){
   oval(f,.005,1.604,.080*s,.016,.025,.012,p,skin,detail?10:6);
   if(detail)oval(f,.011,1.603,.089*s,.009,.014,.004,cheek,skin,7);
   // The eye material marks only irises and catchlights. Its rest centre
   // is available for blinking even when the actor sits or leans forward.
   f.parte([0,0,0,0],[0,eyeY]);
   const z=.035*s;
   oval(f,.101,1.631,z,.007,.0118,.010,ink,eye,detail?12:7);
   oval(f,.1078,1.635,z-.002,.0022,.0031,.003,glint,eye,6);
   f.parte([0,0,0,0]);
   tube([[.089,1.653,.053*s],[.097,1.658,.043*s],[.102,1.659,.032*s],[.106,1.656,.019*s]],[.0014,.0033,.0036,.0018],brow);
   if(detail&&long)for(const [u,v] of [[.047,1.605],[.055,1.60],[.059,1.609]]){
     const x=.014+.095*Math.sqrt(1-(u/.082)**2);
     oval(f,x,v,s*u,.0012,.00145,.0013,mix(p,brow,.36),skin,5);
   }
 }
 f.torno([[.105,1.593,0,.006,.008],[.112,1.598,0,.011,.013],[.114,1.604,0,.012,.012],
  [.111,1.612,0,.01,.009],[.105,1.634,0,.005,.006]],detail?12:7,nose,skin);
 const smile=[];
 for(let i=-4;i<=4;i++){
   const u=i/4;
   smile.push([.1075-.004*u*u,1.570+.007*u*u,u*.023]);
 }
 tube(smile,[.001,.002,.0023,.0026,.0027,.0026,.0023,.002,.001],lip);
 if(!hat){
   // A continuous cap sits under the swept fringe, so the forehead
   // retains a soft hairline even in the strongly lit profile view.
   f.torno([[.006,1.684,0,.094,.082],[.0,1.703,0,.101,.089],
     [-.003,1.732,0,.088,.078],[-.004,1.754,0,.061,.056],
     [-.009,1.767,0,.029,.026],[-.01,1.769,0,.01,.01]],n,h,soft);
   if(detail){
     for(let j=0;j<5;j++){
       const w=.055-j*.018;
       const tint=h.map(c=>c*(.85+j*.065));
       f.tubo([[.034,1.742,w-.04],[.078,1.722,w-.023],
         [.092,1.707,w],[.086,1.689,w+.021],[.079,1.684,w+.027]],
         [.013,.017,.014,.008,.0004],8,tint,{m:soft});
     }
   }
 }
}

// Four rounded fingers and an opposing thumb. Worn on the same forearm
// channel as the hand. No extra bones, textures or draw calls per person.
export function digits(f,z,s,p,detail,reading){
 const count=detail?4:2;
 for(let j=0;j<count;j++){
  const u=(j/(count-1)-.5)*.037,tip=.746+.011*(u/.02)**2,r=detail?.0068:.012;
  if(reading){
   // Wrap the fingertips around the outer cover rather than leaving
   // them extended as they are during a stride.
   f.tubo([[.017+u,.817,z],[.019+u,.789,z-.005*s],[.02+u,.778,z-.021*s],[.018+u,.79,z-.039*s]],
     [r*1.3,r*1.2,r,r*.64],6,p,{m:skin,cierra:true});
   continue;
  }
  f.tubo([[.017+u,.817,z],[.019+u,.784,z],[.02+u,tip+.007,z-.004*s],[.019+u,tip,z-.007*s]],
    [r*1.28,r,r*.92,r*.28],detail?7:5,p,{m:skin,cierra:true});
 }
 f.tubo([[.025,.854,z],[.043,.835,z-.004*s],[.05,.813,z-.008*s],[.049,.806,z-.009*s]],
   [.014,.011,.008,.004],detail?7:5,p,{m:skin,cierra:true});
}

export function camera(f){
 const charcoal=lin('#203948'),brass=lin('#bd8643'),strap=lin('#683625'),glass=lin('#4d8591');
 for(const s of [1,-1])f.tubo([[.004,1.457,s*.083],[.082,1.387,s*.105],[.145,1.30,s*.068],[.173,1.179,s*.078]],.007,6,strap,{m:soft});
 f.caja(.16,1.153,0,.065,.105,.187,charcoal);
 f.caja(.167,1.198,0,.068,.016,.188,brass);
 f.caja(.17,1.218,0,.06,.025,.068,charcoal);
 f.caja(.163,1.212,.065,.028,.012,.023,brass);
 f.caja(.194,1.183,.066,.009,.02,.021,lin('#f4f2dc'));
 f.caja(.195,1.136,-.07,.01,.047,.022,lin('#162532'));
 for(const [a,b,r,c] of [[.19,.231,.043,charcoal],[.227,.235,.041,brass],[.235,.24,.034,glass],[.24,.242,.025,charcoal],[.242,.244,.018,glass]]){
  f.tubo([[a,1.15,0],[b,1.15,0]],r,14,c,{m:soft,cierra:true});
 }
}

// A paper spread between both seated palms. In the vertex shader the
// book and hands use the same pitch, independent of the left/right side.
export function book(f){
 const c=Math.cos(.57),d=Math.sin(.57);
 f.fija=(x,y,z)=>[.41+(x-.41)*c-(y-.83)*d,.83+(x-.41)*d+(y-.83)*c,z];
 const green=lin('#237972'),paper=lin('#fff0cb'),text=lin('#6c5142');
 for(const s of [-1,1]){
  f.caja(.41,.854,.104*s,.201,.016,.207,green);
  f.caja(.411,.87,.104*s,.188,.019,.193,paper);
  for(let i=0;i<6;i++)f.caja(.35+i*.023,.881,.104*s,.004,.0015,i===0?.093:.146,i===0?green:text);
 }
 f.caja(.392,.883,0,.229,.004,.011,lin('#c85442'));
 f.caja(.41,.843,0,.2,.007,.017,lin('#eeac53'));
 for(const side of [-1,1]){
   f.caja(.456,.843,.105*side,.009,.007,.134,lin('#eeac53'));
   f.caja(.43,.843,.105*side,.006,.007,.095,paper);
 }
 f.fija=null;
}

// The knotted ribbon is attached to the backpack. Both the string and
// the inflated body are part of the same mesh and share one wind phase.
export function balloon(f,light){
 const tag=[.38,0,.09,-3],line=lin('#efce87');
 f.tubo([[-.239,1.33,-.063],[-.26,1.59,-.12],[-.295,1.85,-.18],[-.31,2.056,-.22]],
   .005,5,line,{m:tag});
 f.torno([[-.31,2.043,-.22,.022,.022],[-.31,2.069,-.22,.008,.008],
   [-.31,2.122,-.22,.078,.078],[-.31,2.188,-.22,.127,.127],[-.31,2.26,-.22,.144,.144],
   [-.31,2.33,-.22,.124,.124],[-.31,2.384,-.22,.08,.08],[-.31,2.404,-.22,.025,.025]],light?10:16,lin('#ef575b'),tag);
 if(!light)oval(f,-.194,2.324,-.191,.009,.031,.014,lin('#ffeac2'),tag,8);
}
