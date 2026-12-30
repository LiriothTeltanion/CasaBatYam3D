// Coastal terrace, bougainvillea and joinery, built in metres, Y up.
// Positions follow the house coordinate system, without modifying any walk surface.
// skip: names of the batches that the house itself already brings with baked light (terrace furniture, joinery).
export function coastalDetails(T, scene, U, quality, skip = new Set()) {
  const lite = quality === 'baja', fine = quality === 'ultra', high = !lite;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  let seed = 2311;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const jitter = s => (rand()-.5)*2*s;
  const color = (hex,s=1) => new T.Color(hex).multiplyScalar(s);
  const group = new T.Group(); group.name='Mediterranean details';scene.add(group);
  const batches = new Map(), temp = new T.Object3D(), vector = V(0,0,0);
  const cube = new T.BoxGeometry(), rod = new T.CylinderGeometry(1,1,1,lite?4:7);
  const bulb = new T.SphereGeometry(1,8,5), globe = lite?bulb:new T.SphereGeometry(1,28,18);
  const up=V(0,1,0);
  // A rounded edge profile catches window light on the cushion piping.
  const cushion=lite?cube:new T.BoxGeometry(1,1,1,5,5,5);
  if(high){
    const a=cushion.attributes.position;
    for(let i=0;i<a.count;i++){
      const p=V(0,0,0).fromBufferAttribute(a,i);
      const q=V(0,0,0).copy(p).clampScalar(-.35,.35);
      const k=p.clone().sub(q).normalize().multiplyScalar(.15).add(q);
      const fold=.012*sin(k.x*29)*sin(k.z*34);
      a.setXYZ(i,k.x,k.y*(1.04+fold),k.z);
    }
  }
  // A single vertex-coloured batch per finish and zone. No per-petal objects in the scene.
  function batch(zone,finish='solid') {
    const key=zone+'-'+finish;
    if(!batches.has(key))batches.set(key,{key,zone,finish,p:[],c:[],idx:[]});
    return batches.get(key);
  }
  function vertex(b,p,c){b.p.push(p.x,p.y,p.z);b.c.push(c.r,c.g,c.b)}
  function piece(b,g,c,x,y,z,w,h,d,rotation){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(rotation?.isQuaternion)temp.quaternion.copy(rotation);else temp.rotation.set(...(rotation||[0,0,0]));
    temp.updateMatrix();
    const a=g.attributes.position,offset=b.p.length/3;
    for(let i=0;i<a.count;i++)vertex(b,vector.fromBufferAttribute(a,i).applyMatrix4(temp.matrix),c);
    for(let i=0;i<g.index.count;i++)b.idx.push(offset+g.index.getX(i));
  }
  function box(b,c,x,y,z,w,h,d,r){
    const textile=b===roof&&(c===cream||c===teal||c.r>.46&&c.g<.14)&&y>3.23;
    piece(b,textile?cushion:cube,c,x,y,z,w,h,d,r);
  }
  function stem(b,c,a,d,r){
    const v=d.clone().sub(a),l=v.length(),p=d.clone().lerp(a,.5);
    piece(b,rod,c,p.x,p.y,p.z,r,l,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function fabric(b,nu,nv,at,c){
    const start=b.p.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      vertex(b,at(i/nu,j/nv),c(i/nu,j/nv));
      if(i&&j){let v=start+j*(nu+1)+i;b.idx.push(v-nu-2,v-1,v,v-nu-2,v,v-nu-1)}
    }
  }
  const roof=batch('roof'), canvas=batch('roof','fabric'), edge=batch('roof','lamps');
  const teak=color(0xa7673c), dark=color(0x43342b), cream=color(0xffedce), teal=color(0x147474), light=color(0xffbc72,3.3);
  // A reversible timber deck above the garage. Keep the solar installation and the sea sightline free.
  box(roof,dark,6.82,2.86,.46,3.26,.115,7.4);
  let count=lite?13:44;
  for(let i=0;i<count;i++)box(roof,color(0xb67850,.77+rand()*.3),6.82,2.93,-3.18+7.28*(i+.5)/count,3.25,.055,7.28/count-.008);
  for(const x of [5.23,8.41]){
    for(let n=0;n<7;n++)box(roof,dark,x,3.49,-3.12+n*1.2,.037,1.08,.037);
    for(const y of [4.03,3.33,3.64])box(roof,y>4?teak:dark,x,y,.48,.045,y>4?.055:.012,7.26);
  }
  for(const z of [-3.12,4.08])for(const y of [4.03,3.33,3.64])box(roof,y>4?teak:dark,6.82,y,z,3.23,y>4?.055:.012,.045);
  // Ventilated, scalloped canvas roof: four differently tensioned corners and rolled seams.
  const sail=(u,v)=>V(5.29+3.06*u+.23*sin(v*Math.PI)*(1-2*u),5.57-.50*u-.19*v+.52*u*v-.36*sin(Math.PI*u)*sin(Math.PI*v)+.012*sin(18*Math.PI*u),-2.76+3.46*v+.22*sin(Math.PI*u)*(1-2*v));
  for(const u of [0,1])for(const v of [0,1]){
    const a=sail(u,v);box(roof,teak,a.x,(a.y+2.99)/2,a.z,.092,a.y-2.85,.092);
    box(roof,dark,a.x,a.y+.065,a.z,.098,.05,.098);
  }
  fabric(canvas,lite?7:36,lite?6:20,sail,(u,v)=>color(0xffedcb,.93+.06*cos(u*TAU*9)));
  if(high)for(const f of [t=>sail(t,0),t=>sail(t,1),t=>sail(0,t),t=>sail(1,t)])
    for(let i=0;i<12;i++)stem(roof,teak,f(i/12),f((i+1)/12),.014);
  // Cushioned banquette and coffee table. Simple silhouettes remain on touch devices.
  for(const x of [5.78,7.84]){
    box(roof,teak,x,3.14,-.98,.75,.34,2.44);
    for(let i=0;i<3;i++)box(roof,cream,x,3.39,-1.78+i*.80,.75,.16,.78);
    box(roof,cream,x+(x<6?-.32:.32),3.55,-.98,.15,.56,2.40);
    for(let i=0;i<2;i++)box(roof,i?teal:color(0xc15a38),x+(x<6?-.145:.145),3.62,-1.94+i*1.86,.18,.34,.40,[0,0,x<6?.28:-.28]);
    if(skip.has('roof-solid'))box(edge,light,x+(x<6?.352:-.352),3.196,-.98,.010,.012,2.26);      // slim strip under the front rail of the open bench
    else box(edge,light,x,3.12,-.98,.76,.022,2.45);
  }
  box(roof,dark,6.82,3.18,-1,.52,.38,.94);box(roof,cream,6.82,3.4,-1,.72,.06,1.12);
  if(high){
    // Long slatted chaise frames with adjustable backs and folded sea-green towels.
    for(const x of [5.98,7.60]){
      for(const dx of [-.29,.29])for(const dz of [-.7,.7])box(roof,dark,x+dx,3.07,2.36+dz,.065,.235,.065);
      box(roof,teak,x,3.2,2.36,.73,.09,1.98);
      box(roof,cream,x,3.31,2,.69,.135,1.3);
      box(roof,cream,x,3.5,2.96,.69,.14,.72,[-.57,0,0]);
      box(roof,teal,x,3.389,1.63,.69,.025,.31);
      box(roof,teal,x,3.688,3.03,.46,.095,.19,[-.57,0,0]);
    }
  }
  {
    // Brass pendant lanterns, a carafe, glasses, a fruit bowl and a woven mat under the low table.
    box(roof,color(0x485f59),6.82,2.964,-1,1.54,.012,2.8);
    for(const z of [-2.28,-2.23,.23,.28])box(roof,color(0xcbb79c),6.82,2.973,z,1.54,.005,.022);
    for(const x of [6.24,7.39]){
      const y=sail((x-5.29)/3.06,.42).y;
      stem(roof,dark,V(x,y+.04,-1.30),V(x,4.72,-1.30),.008);
      for(let j=0;j<14;j++){
        const a=TAU*j/14;
        stem(roof,teak,V(x+.042*cos(a),4.73,-1.30+.042*sin(a)),V(x+.149*cos(a),4.50,-1.30+.149*sin(a)),.008);
      }
      piece(edge,globe,light,x,4.58,-1.30,.073,.111,.073);
    }
    piece(roof,bulb,color(0x2b5862),6.8,3.46,-.78,.14,.05,.14);
    for(let k=0;k<6;k++)piece(roof,bulb,color(k%2?0xf7ac19:0xf5c532),6.80+.079*cos(TAU*k/6),3.508,-.78+.079*sin(TAU*k/6),.045,.04,.045);
    for(const dx of [-.135,.135]){
      piece(roof,rod,color(0xffe9ce),6.82+dx,3.495,-1.25,.055,.125,.055);
      piece(roof,rod,dark,6.82+dx,3.558,-1.25,.045,.002,.045);
      piece(roof,rod,color(0xbd8147),6.82+dx,3.434,-1.25,.08,.01,.08);
    }
    piece(roof,bulb,teal,6.99,3.517,-.97,.083,.092,.083);
    piece(roof,rod,teal,6.99,3.626,-.97,.04,.12,.04);
    for(let j=0;j<8;j++)stem(roof,woodTone(),V(6.99,3.66,-.97),V(6.99+jitter(.09),3.89+jitter(.07),-.97+jitter(.07)),.003);
    function woodTone(){return color(0x718743)}
  }
  // A localised green canopy: stems grow from two pots, climb the posts and trail down the beam.
  const garden=batch('garden'), leaves=batch('garden','fabric'), lamps=batch('garden','lamps');
  const wood=color(0x77482e), greens=[0x4c7631,0x80973a,0x356835,0x446d35,0x708d4c];
  const petals=[0xef1870,0xf73780,0xeb4372,0xbf1655,0xfd78a1];
  function leaf(b,p,w,h,a,tilt,tint){
    const n=b.p.length/3;
    const x=cos(a),z=sin(a), tip=V(x*h,tilt*h,z*h);
    // Each blade is a ruled, folded surface. The central rib and the
    // tapered bract curl independently while the stem position stays fixed.
    if ((fine || quality==='alta') && b===leaves) {
      const petal = tint.r > tint.g*1.35;
      const steps=fine?6:4, twist=sin(p.y*51+p.x*23);
      const normal=V(-x*tilt,1,-z*tilt).normalize();
      const across=V(-z,0,x);
      const scale=petal?1.44:1.06;
      const blade = tint.clone().multiplyScalar(petal?1.43:.84);
      for(let i=0;i<=steps;i++){
        const t=i/steps, bell=sin(t*Math.PI);
        const width=w*scale*(.012+Math.pow(Math.max(0,bell),petal?.68:.87)*(1.21-.36*t));
        const axial=p.clone().addScaledVector(tip,t*scale).addScaledVector(normal,w*(.4*bell+(petal?.68:-.38)*t*t));
        for(let j=-1;j<=1;j++){
          const v=axial.clone().addScaledVector(across,j*width).addScaledVector(normal,
            width*(.31*twist*(t-.3)*j + (petal?.5:-.48)*Math.abs(j)));
          const light=(.48+.62*t+.16*bell)*(j===0?1.18:.88+.12*twist*j);
          vertex(b,v,blade.clone().multiplyScalar(light));
          if(j===1||i===steps)continue;
          const a0=n+3*i+j+1;
          b.idx.push(a0,a0+1,a0+3,a0+3,a0+1,a0+4);
        }
      }
      return;
    }
    const mid=p.clone().addScaledVector(tip,.46),side=V(-z*w,-w*.38,x*w);
    if(high){
      // Two curved sides meet at a central ridge. The underside is darker near the stem.
      const ridge=mid.clone().add(V(0,w*.17,0));
      vertex(b,ridge,tint.clone().multiplyScalar(.90));
      const rim=[[0,0],[.26,.73],[.60,.95],[1,0],[.60,-.95],[.26,-.73]];
      for(const [f,s] of rim){
        const q=p.clone().addScaledVector(tip,f).add(V(-z*w*s,-w*.48*Math.abs(s),x*w*s));
        vertex(b,q,tint.clone().multiplyScalar(.41+.58*f));
      }
      for(let j=0;j<6;j++)b.idx.push(n,n+j+1,n+(j+1)%6+1);
      return;
    }
    vertex(b,p,tint.clone().multiplyScalar(.65));vertex(b,mid.clone().add(side),tint);
    vertex(b,p.clone().add(tip),tint.clone().multiplyScalar(1.34));vertex(b,mid.clone().add(V(z*w,-w*.5,-x*w)),tint);
    b.idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  function spray(b,x,y,z,r,bloom=true){
    const n=lite?23:fine?78:27;
    for(let j=0;j<n;j++){
      const u=rand()*TAU,rr=r*Math.sqrt(rand()),p=V(x+rr*cos(u),y+jitter(r*.52),z+rr*sin(u));
      const c=color(greens[j%greens.length],.74+rand()*.68);
      leaf(b,p,.036,.077+rand()*.054,u,jitter(.85),c);
      if(bloom&&rand()<.28){
        p.y+=r*.26;const a=rand()*TAU;
        for(let k=0;k<(lite?1:3);k++)leaf(b,p,.029,.049,a+k*2.1,rand()*.95,color(petals[(j+k)%5],1.3));
      }
    }
  }
  for(const x of [5.53,8.08]){
    box(roof,color(0xb85032),x,3.17,3.82,.46,.42,.45);
    spray(canvas,x,3.53,3.82,.28,false);
    if(high)for(let j=0;j<18;j++)leaf(canvas,V(x,3.35,3.82),.045,.32,rand()*TAU,.25+rand()*1.72,color(greens[j%5]));
  }
  for(const s of [-1,1]){
    const x=s<0?-3.38:1.60,offset=s<0?-.13:.13;
    box(garden,color(0xc26542),x+offset,.18,7.08,.31,.41,.31);
    let p=V(x+offset,.33,7.08);
    for(let i=1;i<=9;i++){
      const q=V(x+offset*.68+sin(i*1.9)*.08,.34+i*.27,7.09+.04*cos(i*1.6));
      stem(garden,wood,p,q,.021);
      spray(leaves,q.x,q.y,q.z,.14+i*.009,i>2);p=q;
    }
    for(let i=0;i<(s<0?17:11);i++){
      const q=V(x-s*i*.146,2.83+sin(i)*.07,6.98-.083*i*.48+.17*sin(i*.61));
      stem(garden,wood,p,q,.015);
      spray(leaves,q.x,q.y,q.z,.24+.07*sin(i*.82));p=q;
      if(i%3===0)spray(leaves,q.x,2.57-jitter(.15),7.14,.18);
      if(high&&i<8)spray(leaves,q.x,2.88,6.32+jitter(.23),.27);
    }
  }
  {
    // The festoon wire has a natural catenary between the pergola columns.
    const at=t=>V(-3.38+4.98*t,2.55-.225*sin(t*Math.PI),7.11);
    for(let i=0;i<24;i++){
      stem(garden,dark,at(i/24),at((i+1)/24),.006);
      if(i%2){const p=at(i/24);box(garden,dark,p.x,p.y-.046,p.z,.029,.085,.029);piece(lamps,bulb,light,p.x,p.y-.10,p.z,.033,.044,.033)}
    }
  }
  if (fine || quality==='alta') {
    // Preserve the layout and random stream of the old garden. The hanging
    // clusters use their own sequence, with lighter flowers at the shoot tips.
    let shoot=730;
    const next=()=>((shoot=Math.imul(1664525,shoot)+1013904223>>>0)/4294967296);
    const bracts=[0xff356a,0xdf134b,0xff668f,0xffafaf,0xff7049];
    const pollen=color(0xffde8c,1.8);
    for(let i=0;i<24;i++){
      const x=-3.37+i*.211, z=6.92+.12*cos(i);
      const length=.29+next()*.32+.27*(.5+.5*cos(i*1.8));
      let start=V(x,2.80,z);
      const steps=fine?10:7;
      for(let j=1;j<=steps;j++){
        const t=j/steps, a=i*2.32+j*2.39;
        const p=V(x+.092*sin(6*t+i),2.8-t*length,z+.17*t+.08*sin(a)*t);
        stem(garden,wood,start,p,.007-.003*t);start=p;
        for(let k=0;k<3;k++)leaf(leaves,p,.037,.114,a+k*2.1,-.31+next()*.65,color(greens[(i+k+j)%5],1.05));
        if(j<3||next()<.16)continue;
        for(let k=0;k<(fine?3:2);k++){
          const angle=a+2.1*k;
          const q=p.clone().add(V(.075*cos(angle),.05*next(),.075*sin(angle)));
          stem(garden,color(0x826536),p,q,.0028);
          const tone=bracts[Math.floor(next()*bracts.length)];
          for(let f=0;f<3;f++)leaf(leaves,q,.025,.05,angle+2.094*f,.25+next()*.8,color(tone,.92+.53*t));
          piece(leaves,bulb,pollen,q.x,q.y+.024,q.z,.007,.012,.007);
        }
      }
    }
    // Wall-mounted herb boxes sit just below the upper sills, clear of
    // the pivot screens. Use the same batches and the independent seed.
    for(const [x,y,w] of [[-5.15,3.23,3.12],[-.65,3.15,3.22]]){
      const ceramic=color(0xa65030), lip=color(0xda9160), earth=color(0x47362c);
      box(garden,ceramic,x,y,4.943,w,.19,.339);
      box(garden,lip,x,y+.087,4.943,w+.032,.046,.363);
      box(garden,earth,x,y+.111,4.943,w-.05,.012,.297);
      for(const offset of [-.41,-.14,.14,.41]){
        box(garden,dark,x+w*offset,y-.105,4.94,.029,.03,.39);
        box(garden,dark,x+w*offset,y,5.131,.029,.238,.019);
      }
      for(let k=0;k<32;k++){
        const ox=x+w*((k+.5)/32-.5), root=V(ox,y+.11,4.96);
        const top=V(ox+.026*sin(k*2),y+.19+next()*.125,4.99+next()*.095);
        stem(garden,color(0x52632b),root,top,.005);
        for(let j=0;j<9;j++){
          const a=2.4*j+k*.81;
          const p=root.clone().lerp(top,(j+1)/9);
          leaf(leaves,p,.033,.135,a,-.47+next()*1.4,color(greens[(k+j)%5],1.38));
        }
        if(k%3===1){
          const bud=top.clone().add(V(.03,.051,.021));
          stem(garden,wood,top,bud,.003);
          for(let j=0;j<6;j++)leaf(leaves,bud,.019,.037,j*TAU/6,.28,color(k%2?0xf94e38:0xffdfa9));
          piece(leaves,bulb,pollen,bud.x,bud.y+.01,bud.z,.013,.012,.013);
        }
      }
    }
    // A pair of bell-shaped copper pendants. Rings and the alternating
    // oblique ribs are geometry, so each casts its own shadow on the deck.
    const copper=color(0xc47737), aged=color(0x694327);
    for(const x of [-2.51,.66]){
      const z=6.12, top=2.48;
      stem(garden,aged,V(x,2.73,z),V(x,top,z),.009);
      const profile=t=>.043+.118*Math.sin(t*1.87)**.91;
      const rim=(t,a)=>V(x+profile(t)*cos(a),top-.252*t,z+profile(t)*sin(a));
      for(const t of [0,.24,.75,1])for(let j=0;j<36;j++)
        stem(garden,copper,rim(t,j*TAU/36),rim(t,(j+1)*TAU/36),.005);
      for(let j=0;j<24;j++)for(let k=0;k<7;k++){
        const pt=t=>rim(t,j*TAU/24+(j%2?-.42:.42)*t);
        stem(garden,j%2?aged:copper,pt(k/7),pt((k+1)/7),.0036);
      }
      piece(lamps,globe,light,x,top-.13,z,.067,.094,.067);
    }
  }
  box(edge,light,6.86,3.065,4.435,3.49,.025,.03);
  box(lamps,light,-5.2,-.11,5.083,2.96,.017,.02);
  {
    const room=batch('room'), glow=batch('room','lamps');
    // Linen floor lamp enclosed by individual bent-cane ribs and two brass rings.
    if(high)for(let i=0;i<40;i++){
      const point=(j,y,r)=>V(-2.85+cos(TAU*j/40)*r,y,1.57+sin(TAU*j/40)*r);
      const a=point(i,1.227,.223),b=point(i,1.512,.195),m=point(i,1.358,.243);
      stem(room,teak,a,m,.0042);stem(room,teak,m,b,.0042);
      stem(room,dark,a,point(i+1,1.227,.223),.0045);stem(room,dark,b,point(i+1,1.512,.195),.0045);
    }
    // Floating bookcase lights and a light-washed cornice over the timber TV wall.
    for(const y of [.50,.88,1.24,1.58,1.88,2.14])box(glow,light,-2.35,y-.022,-.972,1.89,.007,.012);
    box(room,teak,-5.65,2.535,-1.18,2.36,.067,.19);box(glow,light,-5.65,2.495,-1.14,2.31,.012,.035);
  }
  const accents=[];
  for(const b of batches.values()){
    if(!b.idx.length||skip.has(b.key))continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.idx);
    g.computeVertexNormals();g.computeBoundingSphere();
    const glow=b.finish==='lamps';
    const m=glow?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:b.finish==='fabric'?T.DoubleSide:T.FrontSide,envMapIntensity:b.zone==='room'?.15:.56});
    if(glow){
      accents.push(m);
      // Opal glass: the filament burns at the heart and the rim falls to amber.
      if(b.zone!=='room'){
        m.customProgramCacheKey=()=>'opal';
        m.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 vOn,vOv;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vOn=normalMatrix*normal;vOv=-mvPosition.xyz;');
          shader.fragmentShader='varying vec3 vOn,vOv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','float heart=pow(clamp(dot(normalize(vOn),normalize(vOv)),0.,1.),1.6);outgoingLight*=mix(vec3(.34,.13,.030),vec3(.92,.60,.27),heart);\n#include <opaque_fragment>');
        };
      }
    }
    else {
      m.customProgramCacheKey=()=> 'coastal-'+b.zone;
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vCoastalPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCoastalPos=position;');
        const grain=b.zone==='roof'? `
          vec3 p=vCoastalPos; vec2 uv=p.xz;
          float stripe=sin(uv.y*413.+4.*sin(p.x*5.)+3.*sin(p.z*21.));
          float grain=fract(sin(dot(floor(uv*vec2(100.,750.)),vec2(19.4,12.6)))*21736.);
          float detailWeight=1.-smoothstep(2.,7.,distance(cameraPosition,p));
          float ao=0.;
          if (p.y < 2.97) {
            vec2 d=max(abs(vec2(abs(p.x-6.82)-1.03,p.z+.98))-vec2(.34,1.16),vec2(0.));
            ao=.63*exp(-10.*length(d));
            ao+=.48*exp(-8.*length(max(abs(vec2(abs(p.x-6.82)-.81,p.z-2.3))-vec2(.29,.9),vec2(0.))));
            ao+=.45*exp(-8.*length(max(abs(vec2(p.x-6.82,p.z+1.))-vec2(.33,.55),vec2(0.))));
          }
          outgoingLight *= (1.-ao)*(.91+detailWeight*(.054*stripe+.14*(grain-.5)));
          outgoingLight += diffuseColor.rgb*vec3(.28,.121,.043)*uCoastLight*exp(-2.*abs(p.z+1.3)-2.*abs(p.y-4.7));
        `:'';

        shader.uniforms.uCoastLight=U.uLamp;shader.uniforms.uSkyFill=U.uCielo;
        shader.fragmentShader='varying vec3 vCoastalPos;uniform float uCoastLight;uniform vec3 uSkyFill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight += diffuseColor.rgb * (vec3(.092,.053,.026)*uCoastLight + .64*uSkyFill);\n'+grain+'\n#include <opaque_fragment>');
      };
    }
    const mesh=new T.Mesh(g,m);mesh.name=b.key;mesh.castShadow=!glow;mesh.receiveShadow=!glow;group.add(mesh);
  }
  for(const g of new Set([cube,rod,bulb,globe,cushion]))g.dispose();
  return {cut:h=>{group.visible=h>8},light:()=>{for(const m of accents)m.color.setScalar(U.uLamp.value)}};
}
