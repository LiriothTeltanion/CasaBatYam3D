// These meshes use the upper floor's material table, shadows and cutaway.
// Every coordinate is in metres.
import * as T from '../vendor/three.module.js';
import {floorY as Y} from './planta.js';
const {PI,sin,cos}=Math,H=PI/2;
const oak=[235,215,180],mahogany=[207,162,124],dark=[27,32,37],graphite=[49,57,68],
  gold=[232,171,87],brass=[201,129,56],nickel=[180,187,198],white=[249,243,221],
  navy=[28,63,76],cyan=[32,153,161],copper=[181,72,44],cream=[241,221,188],
  red=[207,60,46],olive=[78,127,97],blue=[52,91,139],peach=[254,160,102];
const channel=[cyan,copper,gold,olive,blue,white];
const scale=(color,m)=>color.map(x=>Math.min(255,x*m));
const offset=p=>{p.y+=Y};
export const pads=[
  ['Kick',-5.49,.33,-2.78,.445,.56,.57],
  ['Snare',-5.86,.714,-2.39,.356,.198,.361],
  ['High tom',-5.545,.928,-2.583,.31,.265,.307],
  ['Low tom',-5.55,.899,-2.963,.33,.279,.341],
  ['Floor tom',-5.929,.577,-3.388,.428,.41,.422],
  ['Hi-hat',-5.989,1.022,-2.103,.378,.108,.375],
  ['Crash',-5.349,1.349,-2.198,.448,.116,.444],
  ['Ride',-5.434,1.265,-3.439,.533,.117,.53],
  ['Splash',-5.606,1.326,-2.874,.256,.077,.256]
];
export const pantryItems=[
  ['Rice and grains','Brown rice, oats, couscous and quinoa',6],
  ['Pulses','Lentils, chickpeas and dried beans',6],
  ['Preserves','Tomatoes, olives and sweetcorn',8],
  ['Pasta and flour','Short pasta, spaghetti and flour',5],
  ['Oil and spices','Oil, vinegar, pepper and paprika',6],
  ['Utensils','Ladle, spatula, spoon, whisk and two boards',6]
];
function line(k,c,r,a,b,type='metal'){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z);
  if(d<.00001)return;
  k.rod(type,c,a[0]+x/2,a[1]+y/2,a[2]+z/2,r,d+.0008,r,Math.acos(y/d),Math.atan2(x,z));
}
function cable(k,pts,c=dark,r=.004){
  // Round each bend, retaining the plug and cable gland positions.
  let a=pts[0];
  const to=b=>{line(k,c,r,a,b,'paint');a=b};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let j=1;j<pts.length-1;j++){
    const b=pts[j],u=mix(b,pts[j-1],.34),v=mix(b,pts[j+1],.34);
    to(u);
    for(let i=1,n=k.lite?2:5;i<=n;i++){
      const t=i/n;
      to(mix(mix(u,b,t),mix(b,v,t),t));
    }
  }
  to(pts.at(-1));
}
function tripod(k,x,z,top,spread=.223){
  const {rod,bud}=k;
  rod('metal',nickel,x,.11+top*.47,z,.011,top*.94-.18,.011);
  rod('metal',nickel,x,top*.79,z,.008,top*.42,.008);
  for(const y of [.19,.24,top*.77,top-.026]){
    rod('metal',graphite,x,y,z,.0155,.026,.0155);
    rod('metal',nickel,x,y+.014,z,.016,.004,.016);
    if(!k.lite)line(k,nickel,.003,[x,y,z],[x+.028,y,z]);
  }
  for(let i=0;i<3;i++){
    const a=.47+2*PI*i/3,dx=spread*sin(a),dz=spread*cos(a);
    line(k,nickel,.009,[x,.242,z],[x+dx,.048,z+dz]);
    line(k,nickel,.005,[x,.155,z],[x+dx*.72,.101,z+dz*.72]);
    bud('paint',dark,x+dx,.043,z+dz,.022,.018,.022);
  }
}
function sockets(k,x,y,z){
  const {box,rod}=k;
  box('metal',graphite,x,y,z,.056,.198,.292);
  box('metal',dark,x+.031,y,z,.01,.174,.27);
  for(const sign of [-1,1])for(const s of [-1,1])
    rod('metal',nickel,x+.039,y+sign*.081,z+s*.129,.004,.005,.004,0,0,H);
  for(let i=0;i<6;i++){
    const zz=z+(i-2.5)*.041;
    box('paint',channel[i],x+.038,y+.05,zz,.004,.012,.031);
    rod('metal',nickel,x+.04,y+.012,zz,.016,.011,.016,0,0,H);
    rod('paint',dark,x+.047,y+.012,zz,.012,.008,.012,0,0,H);
    for(let j=0;j<3;j++)rod('metal',gold,x+.052,y+.012+.006*cos(j*PI*2/3),zz+.006*sin(j*PI*2/3),.0016,.006,.0016,0,0,H);
    rod('metal',gold,x+.04,y-.046,zz,.011,.009,.011,0,0,H);
    rod('paint',dark,x+.045,y-.046,zz,.006,.004,.006,0,0,H);
    if(i%2===0){
      rod('metal',graphite,x+.068,y-.046,zz,.009,.047,.009,0,0,H);
      rod('paint',channel[i],x+.084,y-.046,zz,.009,.014,.009,0,0,H);
      cable(k,[[x+.09,y-.046,zz],[x+.116,y-.067,zz],[x+.129,y-.116,zz],[x+.124,y-.256,zz],[x+.095,y-.343,zz],[x+.046,y-.395,z+(i-2)*.006],[x+.013,y-.43,z+(i-2)*.006]],dark,.003);
    }
  }
  box('metal',graphite,x-.008,y-.449,z,.069,.067,.106);
  box('metal',nickel,x+.028,y-.445,z,.005,.026,.079);
  for(const s of [-1,1])rod('paint',dark,x+.033,y-.445,z+s*.031,.003,.004,.003,0,0,H);
}

// The wall band sits above the existing bench. Nothing
// projects beyond its collision footprint, including the brackets and cables.
const bassX=-5.668,bassY=1.059;
function bassCarving(parent,lite){
  // Carve one asymmetric solid-body contour, head and lower pickguard with
  // the same material attributes as the merged room, including cutaways.
  const body=new T.Shape();
  body.moveTo(0,0);
  body.bezierCurveTo(.125,.002,.194,.071,.162,.177);
  body.bezierCurveTo(.142,.239,.103,.271,.128,.36);
  body.bezierCurveTo(.149,.429,.136,.527,.115,.537);
  body.bezierCurveTo(.084,.55,.095,.413,.055,.398);
  body.bezierCurveTo(.024,.385,.021,.425,-.022,.395);
  body.bezierCurveTo(-.046,.349,-.097,.336,-.105,.403);
  body.bezierCurveTo(-.112,.459,-.148,.441,-.147,.386);
  body.bezierCurveTo(-.145,.309,-.083,.303,-.138,.224);
  body.bezierCurveTo(-.23,.089,-.123,-.003,0,0);body.closePath();
  const head=new T.Shape();
  head.moveTo(-.022,.944);head.lineTo(.022,.944);
  head.bezierCurveTo(.028,.983,.044,.977,.045,1.025);
  head.lineTo(.048,1.106);head.bezierCurveTo(.051,1.153,.023,1.191,-.023,1.169);
  head.bezierCurveTo(-.081,1.135,-.01,1.112,-.022,.944);head.closePath();
  const guard=new T.Shape();
  guard.moveTo(.034,.16);guard.bezierCurveTo(.074,.18,.062,.237,.087,.317);
  guard.bezierCurveTo(.103,.36,.092,.386,.051,.366);guard.lineTo(-.024,.352);
  guard.bezierCurveTo(-.044,.281,-.084,.22,-.107,.168);
  guard.bezierCurveTo(-.116,.112,-.068,.113,-.049,.142);
  guard.lineTo(.034,.16);guard.closePath();
  const pos=[],norm=[],tint=[],uv=[];
  for(const [outline,z,depth,bevel,color] of [
    [body,-.761,.035,.005,[36,154,151]],[head,-.763,.018,.003,[248,184,113]],[guard,-.769,.002,.001,[247,232,200]]
  ]){
    const g=new T.ExtrudeGeometry(outline,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:lite?1:3,curveSegments:lite?6:11});
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),shade=outline===body?.53+.52*Math.max(0,1-((x/.175)**2+((y-.204)/.38)**2)):1;
      pos.push(x+bassX,Y+bassY+y,z+p.getZ(i));uv.push(x,y);
      norm.push(n.getX(i),n.getY(i),n.getZ(i),24/127);
      tint.push(...scale(color,shade),232);
    }
    g.dispose();
  }
  const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(norm,4);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',attr);geo.setAttribute('nm',attr);
  geo.setAttribute('tuv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('tin',new T.Uint8BufferAttribute(tint,4,true));
  geo.setAttribute('luv',new T.BufferAttribute(new Uint16Array(uv.length),2,true));
  const mesh=new T.Mesh(geo,parent.material);
  mesh.name='Sea · four-string bass';mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
}
function bassHardware(k){
  const {box,rod,bud}=k,X=bassX,B=bassY,nut=.947,scaleLength=.864;
  // Wall cradle with neoprene forks either side of the nut.
  box('walnut',mahogany,X,B+.957,-.653,.147,.161,.055);
  box('metal',graphite,X,B+.957,-.686,.091,.094,.023);
  for(const s of [-1,1]){
    rod('metal',nickel,X+.036*s,B+.926,-.748,.009,.132,.009,H);
    bud('paint',dark,X+.036*s,B+.927,-.81,.015,.023,.014);
    rod('paint',dark,X+.045*s,B+.152,-.672,.015,.108,.015,H);
  }
  box('oak',oak,X,B+.667,-.751,.048,.585,.03);
  box('walnut',mahogany,X,B+.634,-.769,.055,.627,.009);
  box('paint',[67,46,41],X,B+.634,-.774,.052,.627,.004);
  box('paint',white,X,B+nut,-.777,.052,.006,.007);
  const fret=i=>scaleLength*(2**(-i/12)-1)+nut;
  for(let i=1;i<=22;i++){
    const y=fret(i);
    box('metal',nickel,X,B+y,-.777,.053,.0019,.003);
    if([3,5,7,9,12,15,17,19,21].includes(i))for(const n of (i===12?[-1,1]:[0]))
      rod('porc',cream,X+n*.011,B+.5*(y+fret(i-1)),-.776,.004,.003,.004,H);
  }
  for(const [x,y] of [[.049,.339],[.022,.176],[-.063,.219],[-.098,.148]])
    rod('metal',nickel,X+x,B+y,-.773,.003,.005,.003,H);
  box('metal',graphite,X,B+.083,-.773,.086,.041,.014);
  box('metal',gold,X,B+.069,-.781,.083,.012,.007);
  for(const y of [.169,.257])box('paint',dark,X,B+y,-.773,.088,.026,.011);
  for(let i=0;i<4;i++){
    const u=i-1.5,a=X+.018*u,b=X+.011*u,p=B+.995+i*.04,r=.0014-.0002*i;
    box('metal',nickel,a,B+.083,-.781,.013,.018,.008);
    for(const d of [-1,1])for(const h of [.169,.257])
      rod('metal',nickel,a+.003*d,B+h,-.779,.0024,.003,.0024,H);
    rod('metal',gold,X+.02,p,-.769,.009,.022,.009,H);
    line(k,nickel,.004,[X+.02,p,-.749],[X+.063,p,-.749]);
    bud('metal',nickel,X+.072,p,-.749,.012,.014,.005);
    line(k,nickel,r,[a,B+.083,-.784],[b,B+nut,-.781]);
    line(k,nickel,r,[b,B+nut,-.781],[X+.02,p,-.779]);
  }
  for(const [x,y] of [[-.108,.153],[-.089,.109],[-.066,.064]]){
    rod('metal',gold,X+x,B+y,-.782,.014,.024,.014,H);
    rod('paint',dark,X+x,B+y,-.795,.011,.004,.011,H);
    box('paint',white,X+x,B+y+.007,-.798,.002,.006,.001);
  }
  for(let i=-2;i<=2;i++)box('paint',navy,X-.014+.006*i,B+1.129,-.768,.003,.009+.017*Math.abs(cos(i*.91)),.002);
  rod('metal',gold,X,B-.009,-.745,.007,.014,.007);
}
function synthRack(k){
  const {box,rod,rim,bud}=k,X=-4.838;
  // Tilted storage cradle. The local v axis runs from the keyboard to the
  // controls. Local h points out of the face, towards the player.
  const tilt=.949,C=cos(tilt),S=sin(tilt);
  const point=(x,v,h)=>[X+x,1.612+v*S+h*C,-.805+v*C-h*S];
  const slab=(mat,c,x,v,h,w,d,t)=>box(mat,c,...point(x,v,h),w,t,d,-tilt);
  const knob=(c,x,v,h,r,t)=>rod('metal',c,...point(x,v,h),r,t,r,-tilt);
  for(const s of [-1,1]){
    const x=X+s*.242;
    box('metal',graphite,x,1.6,-.661,.029,.315,.074);
    line(k,graphite,.012,[x,1.667,-.68],point(s*.242,-.134,-.029));
    line(k,nickel,.009,[x,1.481,-.675],point(s*.242,-.134,-.029));
    slab('metal',graphite,s*.242,-.141,0,.031,.016,.078);
    slab('paint',dark,s*.242,-.143,.037,.033,.022,.016);
  }
  slab('metal',graphite,0,0,0,.644,.264,.051);
  slab('paint',dark,0,.063,.027,.627,.128,.009);
  for(const s of [-1,1])slab('walnut',mahogany,.323*s,0,.012,.025,.264,.077);
  for(let j=0;j<22;j++){
    const x=.202-j*.02355;
    slab('paint',white,x,-.069,.035,.0212,.108,.021);
    slab('metal',nickel,x,-.122,.032,.021,.002,.01);
    if(j<21&&![2,6].includes(j%7))slab('paint',[13,17,22],x-.0118,-.046,.051,.014,.068,.022);
  }
  for(const x of [.249,.281]){
    slab('paint',dark,x,-.072,.034,.028,.072,.018);
    slab('metal',nickel,x,-.072,.045,.013,.046,.017);
  }
  for(let j=0;j<16;j++)slab('paint',j%4?nickel:copper,.118-j*.027,.013,.043,.021,.015,.01);
  for(const i of [-1,1])for(let n=0;n<6;n++){
    const x=i*(.091+.037*n),v=.089;
    knob(n===5?gold:nickel,x,v,.044,.013,.024);
    slab('paint',dark,x,v+.006,.057,.003,.01,.003);
    slab('paint',nickel,x,.113,.034,.021,.002,.004);
    slab('paint',n===4?cyan:cream,x,.048,.036,.022,.012,.007);
  }
  slab('paint',navy,0,.081,.033,.123,.048,.005);
  for(let i=-8;i<9;i++)slab('glow',[63,205,207],.006*i,.081,.037,.003,.005+.024*Math.abs(cos(i*.632)),.002);
  for(const s of [-1,1]){
    // Nearfield monitors, bolted to little L-shaped wall plates.
    const x=X+s*.479;
    box('metal',graphite,x,1.574,-.688,.075,.11,.121);
    box('walnut',mahogany,x,1.612,-.783,.188,.298,.186);
    box('paint',graphite,x,1.612,-.888,.177,.284,.025);
    for(const [v,r] of [[1.561,.071],[1.694,.036]]){
      rod('metal',dark,x,v,-.908,r,.016,r,H);
      rim('metal',brass,x,v,-.918,r,r,.044);
      rod('paint',v<1.6?cream:nickel,x,v,-.92,.784*r,.008,.784*r,H);
      bud('paint',dark,x,v,-.928,r*.389,r*.389,r*.15);
    }
    rod('glow',cyan,x+.066,1.735,-.903,.004,.006,.004,H);
    cable(k,[[x,1.492,-.725],[x,1.407,-.71],[x-s*.111,1.39,-.676],[x-s*.134,1.492,-.682],[X+s*.301,1.657,-.71]]);
  }
}


function studioKit(k){
  bassHardware(k);synthRack(k);
  const {box,rod,rim,drop,bud,lite}=k;
  // Felt clouds with oak fins, rear diffusers and corner bass traps.
  for(let j=-1;j<=1;j++){
    const z=-2.79+j*.591;
    box('walnut',mahogany,-7.172,1.885,z,.109,.852,.553);
    box('wool',j?graphite:navy,-7.093,1.886,z,.079,.816,.513);
    for(let i=-4;i<=4;i++){
      const f=.56+.388*cos(i*.891+j);
      box('teak',j?oak:mahogany,-7.047,1.885,z+i*.053,.042,.62*f+.174,.023);
    }
    box('glow',peach,-7.066,1.473,z,.027,.011,.49);
  }
  for(const z of [-2.04,-2.799,-3.558]){
    box('wool',graphite,-5.722,2.511,z,1.986,.114,.654);
    box('teak',oak,-4.729,2.513,z,.023,.094,.657);
    for(const x of [-6.445,-4.989])for(const s of [-1,1])rod('metal',dark,x,2.613,z+s*.24,.003,.14,.003);
  }
  box('wool',graphite,-5.338,1.68,-.511,2.591,1.54,.162);
  for(let j=-12;j<=12;j++){
    box('oak',oak,-5.338+j*.098,1.683,-.611,.035,1.445,.039);
  }
  // Acoustic diffuser and patch bay. The lower band is
  // completely clear of the instrument's strings and keyboard controls.
  for(const side of [-1,1]){
    box('walnut',mahogany,-5.338,1.681+side*.778,-.59,2.593,.036,.114);
    box('metal',gold,-5.338,1.681+side*.769,-.651,2.586,.007,.009);
  }
  for(let i=-12;i<=12;i++){
    const X=-5.338+i*.098;
    for(const sign of [-1,1]){
      const h=.104+.189*(.5+.5*sin(i*.893+sign*2.1));
      box('teak',i%3?oak:mahogany,X,1.681+sign*(.729-h*.5),-.64,.052,h,.023);
    }
  }
  const ax=-4.928;
  box('walnut',mahogany,ax,1.095,-.688,.936,.276,.119);
  box('metal',graphite,ax,1.095,-.751,.896,.247,.012);
  for(let j=0;j<10;j++){
    const a=ax-.383+.085*j;
    for(const y of [1.055,1.123]){
      rod('metal',nickel,a,y,-.762,.023,.018,.023,H);
      rod('paint',dark,a,y,-.774,.015,.014,.015,H);
    }
    box('paint',channel[j%6],a,1.174,-.76,.067,.017,.01);
    if(!lite)for(let i=0;i<3;i++)box('paint',nickel,a+.013*i-.013,.999,-.759,.009,.011,.009);
  }
  for(let j=0;j<3;j++){
    const a=ax-.383+.085*j,b=ax-.383+.085*(8-j);
    for(const [x,y] of [[a,1.123],[b,1.055]])rod('metal',gold,x,y,-.798,.012,.069,.012,H);
    cable(k,[[a,1.123,-.832],[a,.828-.067*j,-.877],[a+.078,.796-.067*j,-.896],[b-.059,.825-.067*j,-.88],[b,.859-.067*j,-.876],[b,1.055,-.832]],channel[j],.006);
  }
  // Broadcast cables are kept behind the kit and fed along the skirting.
  sockets(k,-7.17,1.114,-.754);
  box('walnut',mahogany,-7.20,1.089,-.754,.082,.287,.324);
  cable(k,[[-7.157,.681,-.754],[-7.146,.086,-.754],[-6.29,.048,-1.022],[-6.21,.039,-1.74],[-6.03,.04,-1.981]]);
  // Five-piece lacquer kit. Kick shell is horizontal with two ported heads.
  const X=-5.49,Z=-2.78,y=.33;
  rod('walnut',copper,X,y,Z,.288,.428,.288,0,0,H);
  for(const s of [-1,1]){
    const x=X+s*.219;
    rod('paint',s>0?graphite:white,x,y,Z,.285,.018,.285,0,0,H);
    rim('metal',gold,x+s*.009,y,Z,.288,.288,.183,0,H);
    rim('walnut',oak,x+s*.011,y,Z,.271,.271,.162,0,H);
    rim('metal',nickel,x-s*.042,y,Z,.289,.289,.082,0,H);
    for(let i=0;i<10;i++){
      const a=2*PI*i/10,zz=Z+.292*cos(a),yy=y+.292*sin(a);
      rod('metal',nickel,x-s*.053,yy,zz,.006,.144,.006,0,0,H);
      box('metal',graphite,x-s*.121,yy,zz,.043,.023,.024,a);
      box('metal',nickel,x+s*.009,yy,zz,.023,.021,.025,a);
    }
    line(k,nickel,.012,[X+.057,.251,Z+.251*s],[X+.191,.062,Z+s*.355]);
    bud('paint',dark,X+.192,.042,Z+s*.355,.025,.024,.024);
  }
  rod('paint',dark,X+.23,.237,Z-.147,.056,.009,.056,0,0,H);
  rim('metal',brass,X+.239,.237,Z-.147,.056,.056,.064,0,H);
  // A small brass wave inlay on the resonant head.
  for(let i=-5;i<=5;i++)box('metal',gold,X+.233,.391,Z+.016*i,.004,.029+.074*Math.abs(cos(i*.72)),.008);
  for(const j of [1,2,3,4]){
    const [,x,y,z,w,h]=pads[j],r=w/2;
    const c=j===1?nickel:j===4?navy:cyan;
    const shell=j===1?'metal':'walnut';
    rod(shell,c,x,y,z,r,h,r);
    for(const s of [-1,1]){
      const a=y+s*h/2;
      rod('paint',s>0?white:cream,x,a,z,r-.003,.009,r-.003);
      rim('metal',nickel,x,a+s*.003,z,r,r,.115,H);
      rim('metal',j===1?graphite:gold,x,a-s*.024,z,r+.001,r+.001,.059,H);
      if(!lite)rim('metal',dark,x,a+s*.005,z,r-.011,r-.011,.052,H);
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,xx=x+(r+.005)*sin(a),zz=z+(r+.005)*cos(a);
      rod('metal',nickel,xx,y,zz,.004,h+.012,.004);
      box('metal',nickel,xx,y,zz,.021,h*.47,.015,0,a);
      if(!lite)rod('metal',dark,xx,y+h/2+.005,zz,.007,.008,.007);
    }
    box('metal',brass,x+r+.005,y,z,.009,.039,.058);
    box('paint',dark,x+r+.011,y,z,.007,.031,.049);
    if(j===1)tripod(k,x,z,y-h/2,.146);
    if(j===4)for(let a=0;a<3;a++){
      const q=a*PI*2/3;
      line(k,nickel,.008,[x+r*sin(q),.645,z+r*cos(q)],[x+.239*sin(q),.04,z+.239*cos(q)]);
      bud('paint',dark,x+.239*sin(q),.036,z+.239*cos(q),.014,.019,.014);
    }
  }
  rod('metal',nickel,X,.699,Z,.019,.205,.019);
  line(k,nickel,.013,[X,.763,Z-.233],[X,.763,Z+.233]);
  for(const j of [5,6,7,8]){
    const [,x,y,z,w]=pads[j],r=w/2,tilt=[0,.113,-.21,-.11][j-5];
    const boom=j===8;
    if(!boom)tripod(k,x,z,y+.063,j===5?.181:.24);
    else line(k,nickel,.01,[X,.737,Z],[x,y+.049,z]);
    for(const top of (j===5?[0,-.031]:[0])){
      // A stepped bow, darkened concentric grooves and raised bell.
      for(let i=0;i<4;i++){
        const f=1-.151*i;
        rod('metal',scale(j===7?gold:[239,181,93],1-.03*i),x,y+top+.004*i,z,f*r,.008,f*r,tilt);
      }
      drop('metal',brass,x,y+top+.019,z,.048,.023,.048,tilt);
      for(const f of (lite?[.82]:[.51,.66,.69,.84,.96]))rim('metal',brass,x,y+top+.008,z,f*r,f*r,.019,H+tilt);
    }
    rod('paint',dark,x,y+.047,z,.023,.013,.023);
    rod('metal',nickel,x,y+.066,z,.005,.036,.005);
    box('metal',graphite,x,y+.08,z,.041,.01,.012,0,.42);
  }
  // Throne, kick linkage, hi-hat pedal and a pair of wood-tip sticks.
  tripod(k,-6.315,-2.796,.527,.219);
  rod('leather',dark,-6.315,.556,-2.796,.189,.096,.189);
  rim('metal',gold,-6.315,.586,-2.796,.189,.189,.111,H);
  for(const [x,z] of [[-5.863,-2.78],[-6.112,-2.10]]){
    box('metal',graphite,x,.038,z,.282,.023,.089);
    box('metal',nickel,x,.069,z,.234,.017,.074,0,0,.164);
    for(let i=-3;i<=3;i++)box('paint',dark,x+i*.025,.078+i*.0041,z,.011,.006,.063,0,0,.164);
    line(k,nickel,.005,[x+.104,.079,z],[x+.104,.204,z]);
    rod('metal',graphite,x+.104,.196,z,.022,.079,.022,H);
  }
  line(k,nickel,.005,[-5.759,.189,-2.78],[-5.746,.342,-2.78]);
  bud('wool',white,-5.738,.346,-2.78,.026,.023,.023);
  for(const side of [-1,1]){
    line(k,oak,.007,[-6.02,.823,-2.39+.07*side],[-5.702,.833,-2.39-.098*side],'oak');
    bud('oak',oak,-5.701,.834,-2.39-.098*side,.012,.008,.008);
  }
  // Paired overhead condensers with grilles, shock mounts and XLR tails.
  for(const s of [-1,1]){
    const x=-5.88,z=-2.79+s*.937,pz=z-.388*s;
    tripod(k,x,z,1.695,.153);
    line(k,graphite,.013,[x-.116,1.661,z+.11*s],[x+.233,1.858,pz]);
    bud('metal',nickel,x,1.688,z,.031,.032,.031);
    const xx=x+.225;
    rod('metal',dark,xx,1.753,pz,.025,.168,.025);
    rod('metal',nickel,xx,1.685,pz,.025,.067,.025);
    for(let i=0;i<5;i++)rim('metal',graphite,xx,1.659+.011*i,pz,.026,.026,.067,H);
    rim('metal',gold,xx,1.761,pz,.039,.039,.076,H);
    cable(k,[[xx,1.823,pz],[xx,1.899,pz],[xx-.062,1.898,pz+.017*s],[x-.031,1.656,z],[x-.034,.105,z],[x-.227,.032,z],[-6.248,.028,-1.908]]);
  }
  rod('metal',graphite,-5.01,.044,-2.91,.074,.018,.074);
  rod('metal',nickel,-5.01,.058,-2.91,.029,.027,.029);
  line(k,dark,.012,[-5.01,.059,-2.91],[-5.169,.223,-2.919]);
  rod('metal',graphite,-5.19,.239,-2.917,.027,.136,.027,0,0,H);
  rod('metal',nickel,-5.242,.239,-2.917,.028,.045,.028,0,0,H);
  cable(k,[[-5.125,.239,-2.917],[-5.067,.179,-2.937],[-5.032,.04,-3.037],[-5.12,.039,-3.491],[-6.262,.038,-3.693],[-6.251,.032,-1.866]]);
}

export const shelves=[1.64,1.281,.922,1.999,.563];
function pantry(k){
  const {box,rod,bud,rim}=k;
  box('walnut',mahogany,-3.058,1.211,3.379,.066,2.399,1.821);
  box('paint',navy,-3.1,1.23,3.379,.026,2.312,1.772);
  for(const z of [2.491,3.59,4.269]){
    box('oak',oak,-3.403,1.211,z,.657,2.38,.043);
    box('metal',gold,-3.739,1.211,z,.011,2.355,.014);
  }
  for(const y of [.076,2.36])box('walnut',mahogany,-3.405,y,3.38,.698,.096,1.857);
  for(const y of shelves){
    box('oak',oak,-3.438,y-.023,3.045,.596,.043,1.066);
    box('metal',gold,-3.736,y-.022,3.045,.009,.008,1.053);
    box('glow',peach,-3.622,y-.05,3.045,.018,.009,1.009);
  }
  box('glow',peach,-3.612,2.302,3.379,.024,.012,1.698);
  for(const z of [2.774,3.313,3.935]){
    const w=z>3.5?.623:.505;
    box('linen',z>3.5?olive:navy,-3.416,.315,z,.576,.389,w);
    box('walnut',oak,-3.707,.314,z,.042,.364,w-.008);
    box('metal',gold,-3.728,.382,z,.032,.024,.145);
    for(const d of [-1,1])box('metal',graphite,-3.735,.38,z+.058*d,.027,.019,.014);
  }
  for(const y of [.534,.866,1.238]){
    box('oak',oak,-3.409,y,3.931,.627,.039,.609);
    box('metal',gold,-3.728,y-.011,3.931,.009,.008,.607);
  }
  // Solid stiles, framed drawers, fluted oak, dark shadow gaps and
  // under-shelf rails. No join crosses the removable stock meshes.
  for(const z of [2.49,3.59,4.268]){
    for(const side of [-1,1])box('walnut',mahogany,-3.746,1.221,z+side*.016,.026,2.277,.011);
    for(const y of [.146,.493,2.278])box('metal',gold,-3.751,y,z,.018,.034,.051);
  }
  for(const z of [2.774,3.313,3.935]){
    for(let j=-5;j<=5;j++)box('oak',oak,-3.735,.253,z+.039*j,.018,.197,.017);
    box('metal',brass,-3.742,.362,z,.02,.009,.437);
  }
  for(const y of [...shelves,2.35]){
    box('walnut',mahogany,-3.742,y-.037,3.045,.028,.019,1.039);
    box('metal',gold,-3.756,y-.017,3.045,.009,.007,1.041);
  }
  for(let j=-7;j<=7;j++)box('teak',j%2?oak:mahogany,-3.138,1.43,3.932+j*.041,.038,1.773,.027);
  // Stacked porcelain, lidded pot and nested mixing bowls.
  for(let i=0;i<7;i++){
    const y=.563+i*.028;
    rod('porc',white,-3.446,y,3.938,.192,.023,.192);
    rim('paint',i%2===0?copper:navy,-3.446,y+.008,3.938,.192,.192,.057,H);
  }
  for(let i=0;i<3;i++){
    k.pot('porc',[cyan,white,olive][i],-3.472,.958+i*.065,3.82,.119,.121,.119);
    rim('porc',white,-3.472,1.017+i*.065,3.82,.121,.121,.063,H);
  }
  rod('metal',copper,-3.54,.971,4.088,.112,.151,.112);
  rod('metal',nickel,-3.54,1.049,4.088,.117,.018,.117);
  bud('paint',dark,-3.54,1.073,4.088,.026,.024,.026);
  for(const s of [-1,1])box('metal',brass,-3.54,1.013,4.088+s*.121,.05,.013,.041);
  line(k,gold,.012,[-3.633,2.156,3.604],[-3.633,2.156,4.253]);
  for(let j=0;j<4;j++){
    const z=3.72+j*.141;
    rim('metal',gold,-3.633,2.143,z,.027,.027,.039,0,H);
    rod('oak',oak,-3.633,1.982,z,.014,.297,.014);
    rod('metal',brass,-3.633,1.832,z,.016,.037,.016);
    if(j===0)bud('metal',nickel,-3.655,1.767,z,.034,.081,.052);
    if(j===1){
      box('metal',nickel,-3.633,1.754,z,.017,.124,.093);
      for(const s of [-1,0,1])box('paint',graphite,-3.644,1.747,z+s*.022,.006,.063,.009);
    }
    if(j===2)bud('oak',oak,-3.645,1.756,z,.021,.084,.045);
    if(j===3)for(const a of [0,1,2])rim('metal',nickel,-3.633,1.72,z,.046,.107,.039,0,a);
  }
  for(const s of [-1,1]){
    const z=3.938+s*.136;
    box('walnut',s>0?mahogany:oak,-3.296,1.514,z,.035,.486,.243,0,0,-.172);
    box('walnut',s>0?mahogany:oak,-3.356,1.806,z,.034,.13,.068,0,0,-.172);
  }
}
function food(k,j,i){
  const {box,rod,bud,rim}=k;
  const N=pantryItems[j][2],z=2.52+(i+.5)*1.039/N,y=shelves[j],x=-3.542;
  const c=channel[(j*3+i)%6],r=j===2?.055:.071;
  const label=(height,w=.111)=>{
    const px=x-(j===4&&i<3?.055:r),py=y+height;
    const pigment=[navy,copper,olive,blue,navy,cyan][i%6];
    box('paint',pigment,px-.002,py,z,.008,.08,w);
    for(const sign of [-1,1])box('metal',gold,px-.006,py+.034*sign,z,.004,.004,w);
    // A tiny printed sun with two grain ears stamped into the paper.
    rod('paint',cream,px-.008,py,z,.023,.006,.023,0,0,H);
    rod('paint',i%2?copper:brass,px-.012,py-.003,z,.013,.004,.013,0,0,H);
    for(const sign of [-1,1]){
      box('paint',olive,px-.015,py+.011,z+.006*sign,.004,.006,.013,sign*.53);
      if(!k.lite)for(let n=0;n<3;n++)
        box('paint',cream,px-.008,py-.012+.012*n,z+sign*w*.366,.003,.003,.01);
    }
  };
  if(j===3){
    box('linen',c,x,y+.139,z,.161,.273,.168);
    box('paint',white,x,y+.278,z,.164,.009,.166);
    box('paint',cream,x-.084,y+.173,z,.012,.126,.115);
    for(let t=-2;t<=2;t++)rod('paint',brass,x-.094,y+.167,z+t*.017,.005,.081,.005);
    box('paint',navy,x-.091,y+.087,z,.004,.016,.108);
    for(const sign of [-1,1]){
      box('metal',gold,x-.082,y+.138,z+sign*.075,.005,.263,.006);
      box('paint',cream,x-.084,y+.143+sign*.103,z,.005,.009,.135);
    }
    rod('paint',i%2?olive:copper,x-.1,y+.121,z,.029,.007,.029,0,0,H);
    for(let j=-1;j<=1;j++)box('paint',cream,x-.105,y+.121,z+j*.008,.005,.028-.009*Math.abs(j),.004,0,0,0);
  }else if(j===4&&i<3){
    rod('paint',i===0?olive:navy,x,y+.104,z,.055,.204,.055);
    bud('paint',olive,x,y+.2,z,.055,.04,.055);
    rod('paint',olive,x,y+.246,z,.022,.077,.022);
    rod('metal',gold,x,y+.282,z,.024,.037,.024);
    label(.112,.078);
  }else{
    const height=j===2?.123:j===4?.133:.227+(i%2)*.026;
    const contents=[[233,206,147],[201,164,108],white,[164,79,44],olive,brass];
    for(const d of (j===2?[0,.134]:[0])){
      rod(j===2?'paint':'porc',j===2?c:contents[(3*j+i)%6],x,y+d+height/2,z,r,height,r);
      for(const a of [.006,height-.005])rod('metal',nickel,x,y+d+a,z,r+.003,.009,r+.003);
      if(j!==2){
        rod('oak',mahogany,x,y+height+.011,z,r+.004,.021,r+.004);
        rim('metal',gold,x,y+height+.016,z,r+.004,r+.004,.045,H);
      }
      if(j===0||j===1){
        const grains=[cream,gold,brass,olive,white,copper];
        const grain=grains[(j*3+i)%6];
        rod('metal',brass,x,y+height+.032,z,.025,.018,.025);
        for(const y0 of [.023,height-.029])rod('paint',scale(grain,.71),x,y+y0,z,r+.001,.007,r+.001);
        if(!k.lite)for(let a=0;a<11;a++){
          const theta=(a-5)*.218;
          const h=y+(a%2?.046:height-.052);
          bud('paint',scale(grain,.83+.15*sin(a*7)),x-r*cos(theta),h,z+r*sin(theta),.005,.008,.006,.63*sin(a),theta);
        }
      }
      label(d+height*.51,j===2?.076:.097);
    }
  }
}
// Split the original fixed bedroom batch at construction, so switching back
// preserves the user's active seat, headboard, bench, books and all wall lights.
export function equipRooms(tools,catalog,beds,closet){
  const make=()=>tools.batch(tools.inside,offset);
  const mar=make(),store=make();
  studioKit(mar);pantry(store);
  const sea=mar.join('Sea studio · drums and acoustics'),hall=store.join('Garden pantry · ware and wood');
  bassCarving(sea,mar.lite);
  const cans=pantryItems.slice(0,5).map(([, ,n],j)=>{
    const rack=make();
    for(let i=0;i<n;i++)food(rack,j,i);
    return rack.join('Pantry · '+pantryItems[j][0]);
  });
  const bench=catalog.groups.find(g=>g.key==='roomSea-bench').meshes;
  const defaults=new URLSearchParams(location.search).get('habitaciones')!=='originales';
  function select(studio=defaults,pantry=defaults){
    sea.visible=studio;beds.visible=!studio;
    hall.visible=pantry;closet.visible=!pantry;
    for(const rack of cans)rack.visible=pantry;
    // Place the selected bench and its actual book together by the jamb.
    for(const mesh of bench){
      mesh.rotation.y=studio?H:0;
      mesh.position.set(studio?-2.175:0,0,studio?-5.241:0);
      mesh.updateMatrixWorld(true);
    }
  }
  select();
  catalog.estudio={sea,hall,select};
}
