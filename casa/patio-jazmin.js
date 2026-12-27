// Bat Yam · Private open-air court.
// All dimensions below are finished world metres, after the bath extension.
import {gardenGate as gate,inJasmine,suiteAt} from './suites.js';

const {PI,cos,sin}=Math,H=PI/2;
const warm=[246,231,187],gold=[215,163,86],brass=[131,89,48],lit=[241,166,79],
      timber=[221,183,142],bark=[102,72,45],teal=[36,108,105],ink=[25,58,61],
      clay=[190,85,53],soil=[65,49,32],lime=[194,220,98],sage=[123,163,81],
      forest=[50,116,72],leafGreen=[81,148,64],jade=[58,142,105],rose=[234,51,113];
const tint=(c,t)=>c.map(a=>Math.max(0,Math.min(255,Math.round(t*a))));

// A rolled midrib with two tapered blades. The reverse face is separately
// wound, so the underside remains solid under the single-sided house shader.
export function leafGeometry(T){
  const p=[],uv=[],indices=[];
  for(const face of [0,1]){
    const base=p.length/3;
    for(let i=0;i<=4;i++){
      const t=i/4,r=.025+sin(PI*t)**.70;
      for(let j=-1;j<=1;j++){
        p.push(j*r,2*t-1,.24*sin(PI*t)-.21*t*t-.26*Math.abs(j)*r);
        uv.push((j+1)/2,t);
      }
      if(i===4)continue;
      for(let j=0;j<2;j++){
        const a=base+3*i+j;
        const six=[a,a+1,a+3,a+3,a+1,a+4];
        indices.push(...(face?six.reverse():six));
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function courtyard(k){
  const {box,rod,rim,pot,leaf,bud,drop,lite}=k;
  // A seeded canopy keeps the same silhouette at every hour and visit.
  let seed=2457;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  const twig=(a,b,r,color=bark)=>{
    const [x,y,z]=b.map((v,i)=>v-a[i]),len=Math.hypot(x,y,z);
    if(len<.0001)return;
    rod('paint',color,a[0]+x/2,a[1]+y/2,a[2]+z/2,r,len+.006,r,
      Math.acos(y/len),Math.atan2(x,z));
  };
  // Use one narrow blade for fine connecting stems. It stays attached
  // to the flowers on both faces without adding a full cylinder per bud.
  function stalk(start,end){
    const [dx,dy,dz]=end.map((v,i)=>v-start[i]),size=Math.hypot(dx,dy,dz);
    leaf('paint',forest,start[0]+dx/2,start[1]+dy/2,start[2]+dz/2,.005,size*.54,.004,Math.acos(dy/size),Math.atan2(dx,dz));
  }
  const spray=(x,y,z,r,n,base,lean=.8)=>{
    for(let i=0;i<n;i++){
      const a=i*2.39996+z,b=range(.2,1.55)*lean,L=r*range(.62,1.19),v=L*sin(b);
      leaf('paint',tint(base,range(.68,1.24)),x+v*sin(a),y+L*cos(b),z+v*cos(a),
        L*range(.25,.43),L,L*.62,b,a,range(-.17,.17));
    }
  };
  function bloom(x,y,z,c,r,a){
    const white=c===warm;
    for(let i=0;i<(white?5:3);i++){
      const t=i*2*PI/(white?5:3)+a;
      leaf('paint',tint(c,range(.86,1.12)),x+r*.53*cos(t)*cos(a),y+r*.53*sin(t),z-r*.53*cos(t)*sin(a),
        r*(white?.27:.49),r*.63,r*.59,.2,a,t-H);
    }
    bud('paint',white?gold:warm,x+.006*sin(a),y,z+.006*cos(a),.007,.007,.007);
  }
  // Teak bridge, glazed cobbles along the drains, raised planting pockets.
  for(let i=0;i<18;i++)box('teak',tint(timber,.94+.075*cos(i*1.78)),-3.99,-.005,-5.45-i*.117,1.218,.036,.113);
  for(const x of [-4.49,-3.73])for(let i=0;i<15;i++)
    rod('metal',brass,x,.014,-5.50-.112*i,.005,.003,.005);
  box('stone',warm,-3.493,.242,-6.42,.201,.482,1.984);
  box('paint',soil,-3.493,.493,-6.42,.18,.026,1.967);
  box('tile',teal,-3.593,.253,-6.42,.021,.446,1.982);
  box('stone',warm,-3.50,.486,-6.42,.248,.032,2.003);
  box('paint',soil,-3.492,.504,-6.42,.179,.007,1.925);
  for(let i=0;i<14;i++){
    const z=-5.50-i*.141;
    box('porc',i%2?warm:gold,-3.606,.339,z,.01,.072,.072,PI/4);
    box('paint',teal,-3.613,.339,z,.005,.038,.038,PI/4);
    spray(-3.50,.50,z,.14,lite?6:11,[sage,jade,leafGreen][i%3],1.17);
  }
  for(let i=0;i<38;i++){
    const r=range(.018,.039);
    bud('stone',tint(warm,range(.53,1)),range(-3.68,-3.63),.016,range(-7.08,-5.53),r,.014,r*1.2);
  }
  // Keep the existing bedroom window intact. Overlapping angled louvres
  // obscure the view both ways, while daylight enters over the top.
  for(const x of [-4.56,-3.43])box('walnut',timber,x,1.19,-5.465,.066,2.38,.083);
  for(let i=0;i<22;i++)box('teak',tint(timber,.91+.067*sin(i*37)),-3.995,.48+.086*i,-5.457,1.11,.109,.027,.53);
  box('oak',timber,-3.996,2.378,-5.47,1.205,.068,.105);
  box('oak',timber,-3.996,.449,-5.51,1.205,.078,.198);
  box('paint',teal,-3.996,.244,-5.462,1.128,.40,.053);
  for(let i=0;i<5;i++){
    spray(-4.48+.205*i,.612,-5.546,.096,lite?5:9,sage);
    pot('porc',i%2?teal:clay,-4.48+.205*i,.552,-5.545,.072,.128,.072);
  }
  // Narrow teak trellis with climbing jasmine. Conceal support ends in
  // the side planter. Foliage layers leave the walkway and headroom clear.
  for(let i=0;i<12;i++)box('teak',tint(timber,.88+.09*cos(i*13)),-3.428,1.52,-5.52-.166*i,.052,2.094,.049);
  for(let i=0;i<11;i++)box('teak',timber,-3.457,.544+.192*i,-6.439,.026,.031,1.91);
  for(let j=0;j<8;j++){
    const z0=-5.576-j*.24;
    let p=[-3.511,.525,z0];
    const n=lite?9:13;
    for(let i=1;i<=n;i++){
      const t=i/n,a=t*11.3+j*2.71;
      const b=[-3.508+.027*sin(6*t+j),.51+t*(1.84+.24*cos(j*2)),z0+.094*sin(a)];
      twig(p,b,.008,forest);p=b;
      spray(...p,.106,lite?4:6,[leafGreen,forest,jade,sage][j%4],1.36);
      if(i%3!==0){
        const flower=[-3.632+range(-.014,.028),p[1]+.052,p[2]];
        stalk(p,flower);bloom(...flower,warm,range(.025,.047),-H+.12*cos(a));
      }
    }
  }
  // A warm perforated lantern is the focal point from the bath.
  const lx=-3.67,lz=-5.966;
  box('metal',brass,-3.567,2.006,lz,.334,.022,.025);
  rod('metal',gold,lx,1.94,lz,.008,.147,.008);
  pot('metal',brass,lx,1.842,lz,.096,.083,.096,PI);
  rod('glow',lit,lx,1.68,lz,.075,.244,.075);
  for(let i=0;i<9;i++){
    const a=2*PI*i/9;
    rod('metal',brass,lx+.079*sin(a),1.686,lz+.079*cos(a),.004,.256,.004);
  }
  for(const y of [1.554,1.583,1.783,1.808])rod('metal',gold,lx,y,lz,.089,.012,.089);
  bud('metal',gold,lx,1.528,lz,.019,.038,.019);
  // Rear grove. A twisted dwarf citrus, pink bougainvillea, and a low
  // bank of sword ferns grow at three heights against the private fence.
  const tx=-4.137,tz=-7.288;
  pot('paint',clay,tx,.245,tz,.246,.47,.246);
  for(const y of [.324,.389,.45])rod('porc',y===.389?teal:warm,tx,y,tz,.233+.12*(y-.324),.026,.233+.12*(y-.324));
  rod('paint',soil,tx,.481,tz,.224,.016,.224);
  let p=[tx,.46,tz];
  for(let i=1;i<=7;i++){
    const b=[tx+.07*sin(i*1.24),.47+i*.158,tz+.041*cos(i*1.7)];
    twig(p,b,.045-.003*i);p=b;
    if(i<3)continue;
    for(const s of [-1,1]){
      const v=[tx+s*range(.15,.34),b[1]+range(.17,.35),tz+range(-.04,.143)];
      twig(b,v,.013);
      for(let j=0;j<3;j++){
        const w=[v[0]+range(-.092,.093),v[1]+range(.012,.24),v[2]+range(-.063,.079)];
        twig(v,w,.006);spray(...w,.13,lite?8:13,j===0?leafGreen:forest,1.27);
        if(j===1){
          const [x,y,z]=w;
          stalk(w,[x,y-.037,z+.049]);
          drop('paint',[255,194,43],x,y-.05,z+.049,.049,.064,.049);
          leaf('paint',sage,x+.023,y+.007,z+.054,.016,.043,.023,0,.3,-1.08);
        }
      }
    }
  }
  for(let i=0;i<6;i++)spray(-4.49+i*.165,.033,-7.093,.167,lite?6:14,i%2?jade:lime);
  for(let i=0;i<13;i++){
    const z=-7.38+i*.145,x=i<6?-4.49:-3.50;
    box('teak',timber,x,2.364,z,.048,.043,.17);
    const n=lite?3:6;
    const length=.18+.63*(.5+.5*sin(i*2.628));
    let prev=[x,2.383,z];
    for(let j=0;j<n;j++){
      const b=[x+.049*cos(i+j),2.36-length*j/n,z+.047*sin(j)];
      twig(prev,b,.006,forest);prev=b;
      spray(...b,.079,lite?3:4,forest,1.47);
      const flower=[b[0]+(i<6?.10:-.104),b[1],b[2]+.045];
      stalk(b,flower);bloom(...flower,rose,.056,i<6?1.21:-1.25);
    }
  }
  // A shallow brass-edged urn and cascading foliage on the blank rear
  // return. Keep the last 20 cm above the floor entirely behind the bed.
  const px=-4.48,pz=-6.974;
  box('walnut',timber,px,.946,pz,.231,.038,.444);
  box('metal',gold,px+.114,.946,pz,.007,.023,.434);
  pot('porc',teal,px,1.084,pz,.124,.24,.124);
  rod('metal',gold,px,1.187,pz,.125,.017,.125);
  spray(px,1.194,pz,.158,lite?11:22,sage);
  for(let j=0;j<4;j++){
    const a=[px+.107,1.21,pz+(j-1.5)*.054];
    for(let i=0;i<9-j;i++){
      const b=[a[0]+.006,a[1]-.069,a[2]+.017*cos(i*3.14)];
      stalk(a,b);
      leaf('paint',i%2?leafGreen:lime,b[0],b[1],b[2]+(i%2?.018:-.018),.039,.066,.017,.27,H,i%2?2.45:-2.45);
      a.splice(0,3,...b);
    }
  }
  for(let i=0;i<7;i++){
    const x=-4.465+.14*i;
    spray(x,.207,-7.342,.305,lite?7:12,i%2?leafGreen:jade);
  }
  // Creeping stems wrap the fence and carry star-shaped ivory flowers.
  for(let j=0;j<3;j++){
    let a=[-4.452+j*.4,.332,-7.465];
    for(let i=0;i<12;i++){
      const b=[-4.452+j*.4+.079*cos(i*1.95+j),.47+i*.127,-7.465];
      twig(a,b,.006,forest);a=b;
      spray(...b,.094,lite?3:5,i%2?sage:leafGreen,1.18);
      if(i%3===0){const f=[b[0],b[1]+.022,b[2]+.076];stalk(b,f);bloom(...f,warm,.051,.23)}
    }
  }
  for(let j=0;j<4;j++){
    const x=-4.48+j*.268;
    const h=.52+.15*sin(j*27);
    box('walnut',timber,x,2.406,-5.597,.03,.043,.294);
    rod('metal',brass,x,2.405-h/2,-5.667,.004,h,.004);
    pot('porc',j%2?clay:teal,x,2.405-h,-5.667,.093,.156,.093);
    rim('metal',gold,x,2.463-h,-5.667,.095,.095,.086,H);
    spray(x,2.487-h,-5.667,.104,lite?7:14,j%2?leafGreen:jade);
    twig([x,2.473-h,-5.667],[x,2.473-h,-5.767],.004,forest);
    for(let i=0;i<7;i++){
      const y=2.473-h-i*.065;
      twig([x,y,-5.767],[x,y-.065,-5.767],.004,forest);
      leaf('paint',i%2?lime:sage,x+(i%2?.03:-.03),y-.035,-5.78,.032,.068,.029,.07,.01,i%2?2.52:-2.52);
    }
  }
}

export function buildJasmine(E,tools,court){
  // Separate culling volume for the foliage. The whole mass can drop
  // out of the frustum when looking away, even if the rear fence is visible.
  // Train stray leafy tips along the masonry, away from both washrooms
  // and the head-height camera corridor. No geometry crosses a party wall.
  const garden=tools.batch(tools.inside,p=>{
    p.x=Math.min(-3.388,Math.max(-4.594,p.x));
    p.z=Math.min(-5.407,Math.max(-7.536,p.z));
    if(p.y>1.24&&p.y<1.86&&p.z< -6.79)p.z=Math.min(-6.975,p.z);
  });
  courtyard(garden);garden.join('Jasmine · bougainvillea and lemon tree');
  const {x,z,half}=gate,{T}=E;
  const panel=tools.batch(),{box,rod,rim,leaf}=panel;
  // The only moving batch is an opaque pocket leaf with a brass citrus
  // medallion. Handholds are recessed so they travel inside the wall.
  for(const s of [-1,1]){
    const a=z+s*(half+.019);
    court.box('walnut',timber,x-.014,1.095,a,.217,2.19,.039);
    court.box('metal',gold,x-.124,1.082,a,.009,2.152,.012);
    court.box('metal',gold,x+.096,1.082,a,.009,2.152,.012);
  }
  court.box('walnut',timber,x-.014,2.15,z,.22,.074,.984);
  court.box('glow',lit,x-.095,2.108,z,.019,.009,.851);
  court.box('marble',warm,x-.013,.011,z,.234,.015,.907);
  court.box('metal',gold,x,.022,z,.023,.009,.901);
  box('paint',ink,x,1.07,z,.036,2.107,.916);
  for(const s of [-1,1]){
    const a=x+s*.022;
    for(let i=-7;i<=7;i++)box('teak',tint(timber,.87+.083*cos(14*i)),a,1.064,z+.0575*i,.012,2.032,.054);
    for(const t of [-1,1]){
      box('paint',teal,a+s*.006,1.067,z+t*.412,.016,2.066,.059);
      box('metal',gold,a+s*.016,1.066,z+t*.386,.009,2.066,.008);
      box('paint',teal,a+s*.006,1.067+t*.991,z,.016,.082,.811);
    }
    rod('metal',gold,a+s*.014,1.509,z,.189,.017,.189,0,0,H);
    rod('paint',teal,a+s*.022,1.509,z,.178,.017,.178,0,0,H);
    rim('metal',gold,a+s*.03,1.509,z,.151,.151,.09,0,H);
    rod('paint',gold,a+s*.032,1.475,z,.063,.012,.059,0,0,H);
    for(const t of [-1,1])leaf('paint',warm,a+s*.041,1.562,z+.046*t,.023,.058,.028,0,H,t*1.12);
    box('metal',gold,a+s*.014,1.022,z+.331,.009,.285,.06);
    box('paint',ink,a+s*.020,1.022,z+.331,.005,.243,.034);
  }
  const door=panel.join('Jasmine court · teak slider');
  const pointer=new T.Vector2(),ray=new T.Raycaster(),hit=new T.Vector3();
  const proxy=new T.Box3().setFromCenterAndSize(new T.Vector3(x,1.08,z),new T.Vector3(.125,2.106,.900));
  let amount=0,target=0,enteredFrom=0;
  const inOpening=p=>Math.abs(p.x-x)<.265&&Math.abs(p.z-z)<half+.038;
  function open(){target=1;enteredFrom=Math.sign(E.camera.position.x-x)}
  function pick(canvas,px,py){
    const p=E.camera.position;
    if(E.estado.corte<8||p.y>2.62||(!inJasmine(p.x,p.z)&&suiteAt(p.x,p.z)?.id!=='bathGarden'))return null;
    const bounds=canvas.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return null;
    pointer.set(0,0);
    if(Number.isFinite(px)&&Number.isFinite(py))pointer.set((px-bounds.left)*2/bounds.width-1,1-(py-bounds.top)*2/bounds.height);
    if(Math.abs(pointer.x)>1||Math.abs(pointer.y)>1)return null;
    E.camera.updateMatrixWorld();ray.setFromCamera(pointer,E.camera);
    if(!ray.ray.intersectBox(proxy,hit)||hit.distanceTo(p)>2.65)return null;
    return target?'Close the court door':'Open the court door';
  }
  return {
    pick,
    approach(pos){
      if(!target&&Math.abs(pos.x-x)<1.12&&Math.abs(pos.z-z)<.78&&
        (inJasmine(pos.x,pos.z)||suiteAt(pos.x,pos.z)?.id==='bathGarden'))open();
    },
    get amount(){return amount},
    hint(canvas){
      const v=new T.Vector3(x,1.05,z+.28).project(E.camera),b=canvas.getBoundingClientRect();
      if(v.z< -1||v.z>1)return null;
      const px=b.left+(1+v.x)*b.width*.5,py=b.top+(1-v.y)*b.height*.5;
      const texto=pick(canvas,px,py);return texto?{x:px,y:py,texto}:null;
    },
    toggle(pos){
      if(!target){open();return 'Jasmine court · Door open'}
      if(inOpening(pos))return 'Take a step so the door can close';
      target=0;return 'Jasmine court · Door closed';
    },
    blocks:(px,pz)=>Math.abs(px-x)<.188&&Math.abs(pz-z)<half+.05&&amount<.97,
    update(pos,dt,quiet){
      // Close after a crossing, never on the occupant. Also restore privacy
      // after leaving the room or selecting an unrelated map destination.
      if(target&&(!pos||(!inOpening(pos)&&(
        (enteredFrom&&Math.sign(pos.x-x)!==enteredFrom)||
        (!inJasmine(pos.x,pos.z)&&suiteAt(pos.x,pos.z)?.id!=='bathGarden')
      ))))target=0;
      if(amount===target)return false;
      amount=quiet?target:amount+Math.sign(target-amount)*Math.min(Math.abs(target-amount),dt*3.39);
      door.position.z=-.932*amount*amount*(3-2*amount);
      if(amount===target)E.renderer.shadowMap.needsUpdate=true;
      return true;
    }
  };
}
