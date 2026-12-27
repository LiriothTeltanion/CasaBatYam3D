// A sliding patch of real blades.
// The patch follows a camera, but each tuft belongs to a fixed world cell.
// A seed map bakes the actual terrain triangles, including low-quality LOD.
// Nothing is resampled on the CPU when the camera or the weather changes.
import {azar,material,limite,lin,Malla} from './comun.js';
import {altura} from './terreno.js';

function groundSampler(grupo) {
  const pos = grupo.getObjectByName('suelo')?.geometry.attributes.position;
  if (!pos) return altura;
  // Rows of the terrain are regular inland. Use exactly the same diagonal
  // as the index buffer to keep the roots on the lawn on sloping ground.
  let nx = 1;
  while (nx < pos.count && pos.getX(nx) > pos.getX(nx-1)) nx++;
  const nz = pos.count/nx;
  if (!Number.isInteger(nz) || nz < 2) return altura;
  let i = 0, j = 0;
  return (x,z) => {
    while (i > 0 && x < pos.getX(i)) --i;
    while (i < nx-2 && x > pos.getX(i+1)) ++i;
    while (j > 0 && z < pos.getZ(j*nx)) --j;
    while (j < nz-2 && z > pos.getZ((j+1)*nx)) ++j;
    const k = i+j*nx;
    const a = (x-pos.getX(k))/(pos.getX(k+1)-pos.getX(k));
    const b = (z-pos.getZ(k))/(pos.getZ(k+nx)-pos.getZ(k));
    const p = pos.getY(k+1), q = pos.getY(k+nx);
    return a+b < 1 ? (1-a-b)*pos.getY(k)+a*p+b*q :
      (a+b-1)*pos.getY(k+nx+1)+(1-b)*p+(1-a)*q;
  };
}

// Two world-locked fields and a perennial
// border. The same map drives both fields, so roots never slide on a slope.
// Seats include the turning clearance used by the walk, plus the timber row.
const walk = x => 46 + 7*Math.sin(x*.085);
const seats=[[-8,43,.3],[-21,40,-2],[9,49,3],[14,53,.2],[18,60,-1.6],[-4,36,1.4],[1,60,1.6]];
const clearances=seats.map(([x,z,angle]) => [x,z,Math.cos(angle),Math.sin(angle),1.17,.53]);
for(let x=-23;x<26;x+=8){
  if(x!==9)clearances.push([x,walk(x)-2.16,1,0,1.28,.75]);
  clearances.push([x,walk(x)+2.06,1,0,.17,.17]);
}
for(const x of [7.04,10.86,14.6]){
  for(const s of [-1,1])clearances.push([x,walk(x)+2.085*s,1,0,.136,.136]);
}

// The two shop slabs begin at z=68.31. Leave room for the stands and
// customers, then mow a wide, low verge in front of the market.
export function lawnMargin(x,z){
  let d=Math.min(27.23-Math.abs(x),z-23.19,69.59-z,Math.max(65.70-z,Math.abs(x+3.5)-8.15));
  for(let k=0;k<clearances.length;k++){
    const seat=clearances[k],dx=x-seat[0],dz=z-seat[1];
    if(Math.abs(dx)>2.6||Math.abs(dz)>2.6)continue;
    d=Math.min(d,Math.max(Math.abs(dx*seat[2]-dz*seat[3])-seat[4],
                          Math.abs(dz*seat[2]+dx*seat[3])-seat[5]));
  }
  return d;
}

// In metres, shared by turf, long leaves and all spikelets on a single culm.
// Keep the soil end fixed. A short cross-wave breaks up the long coastal gust.
const breeze=`
  float breeze(vec2 root){
    return .22+.69*sin(dot(root,vec2(.94,1.29))+uTiempo*2.27)
      +.28*sin(dot(root,vec2(-2.21,.86))+uTiempo*3.61);
  }
`;

export function pradera(ctx,clearance) {
  const {T,U,grupo,poner,tirar,calidad}=ctx;
  // density, detailed radius in cells, blades, second radius in half-density
  // cells and blades. Circular footprints give the distant tier its budget.
  const [density,radius,blades,outer,shoots] = {
    baja:[4,16,5,17,3], media:[6,29,9,31,4],
    alta:[8,42,14,48,6], ultra:[10,55,18,66,7]
  }[calidad];
  const low=calidad==='baja', width=56*density,rows=48*density;
  const data=new Uint8Array(width*rows*4),rand=azar(2514);
  const ground=groundSampler(grupo);
  let roots=0;
  for(let j=0;j<rows;j++)for(let i=0;i<width;i++){
    const k=4*(j*width+i), dx=rand(),dz=rand();
    const x=(i+dx)/density-28,z=(j+dz)/density+22;
    const edge=Math.min(clearance(x,z),lawnMargin(x,z));
    if(edge<.167)continue;
    // Large, interlocking swathes of young and sun-cured blades. Leave the
    // more heavily walked approaches short enough to see the animals' feet.
    const moisture=.5+.22*Math.sin(1.69*x+.61*z+Math.cos(2*z))+
      .17*Math.cos(z*2.29-x*.67)+.11*Math.sin(z*5.3+x*4.9);
    const mow=z>60&&Math.abs(x+3.5)<9 ? .68 : 1;
    const length=(.55+.31*moisture+.14*rand())*(.68+.32*limite(edge*1.45))*mow;
    data[k]=Math.round(255*dx);data[k+1]=Math.round(255*dz);
    data[k+2]=Math.round(255*limite((ground(x,z)+.54)/.72));
    data[k+3]=Math.round(255*length);
    roots++;
  }
  const cover=new T.DataTexture(data,width,rows,T.RGBAFormat,T.UnsignedByteType);
  cover.name='Meadow · roots and slope';cover.needsUpdate=true;tirar.push(cover);
  function layer(far,r,count){
    const step=far?2:1,offsets=[],rowEnds=[];
    // Store rows front to back. Turning the disc by exact quarter turns
    // permutes the same cells without uploading or re-seeding any geometry.
    for(let j=r;j>=-r;j--){
      for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r)offsets.push(i,j);
      if(j<=0)rowEnds[-j]=offsets.length/2;
    }
    const n=offsets.length/2,reach=(r-1.5)*step/density;
    const xyz=[],normals=[],uv=[],idx=[];
    for(let b=0;b<count;b++){
      const angle=b*2.4+rand()*.62,dx=Math.cos(angle),dz=Math.sin(angle);
      const curved=!far&&!low&&b%4===0;
      const h=rand.entre(.147,.242)*(curved?1.12:far?.84:.94);
      const spread=rand.entre(.032,.073),base=rand.entre(.004,.041);
      const w=rand.entre(.0048,.0084)*(far?1.39:low?1.23:1);
      const start=xyz.length/3,sun=rand();
      const add=(t,side)=>{
        const lateral=w*side*(1-.55*t),f=base+spread*t*t;
        xyz.push(dx*f-dz*lateral,h*t*(1.25-.37*t),dz*f+dx*lateral);
        normals.push(dx*(.72-.53*t)-dz*side*.27,.64+.34*t,dz*(.72-.53*t)+dx*side*.27);
        uv.push(t,sun);
      };
      add(0,-1);add(0,1);
      if(curved){
        add(.56,-1);add(.56,1);add(1,0);
        idx.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4);
      }else{add(1,0);idx.push(start,start+1,start+2)}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    geo.setAttribute('aCell',new T.InstancedBufferAttribute(new Int16Array(offsets),2));
    const facing=new T.Vector2(0,1);
    const mat=material(T,U,{nombre:'Bat Yam meadow',lado:T.DoubleSide,luces:false,
      uniformes:{uGrassSeed:{value:cover},uGrassFacing:{value:facing}},
      decl:'varying vec3 vGrass;',
      declV:'uniform highp sampler2D uGrassSeed;uniform vec2 uGrassFacing;attribute vec2 aCell;'+breeze,
      antes:`
        M=modelMatrix;
        const float density=${density}.0;
        const vec2 corner=vec2(-28.,22.);
        vec2 cell=aCell.x*vec2(uGrassFacing.y,-uGrassFacing.x)+aCell.y*uGrassFacing;
        ivec2 grid=ivec2(floor((cameraPosition.xz-corner)*(density/${step}.0))+cell)*${step};
        ivec2 size=textureSize(uGrassSeed,0);
        vec4 seed=texelFetch(uGrassSeed,clamp(grid,ivec2(0),size-1),0);
        vec2 root=corner+(vec2(grid)+seed.xy)/density;
        float dist=length(cameraPosition.xz-root);
        float hash=fract(dot(seed.xy,vec2(17.13,21.47)));
        float reach=${reach.toFixed(3)}*(.86+.14*hash);
        float fade=1.-smoothstep(.63*reach,reach,dist);
        if(seed.w<.01||any(lessThan(grid,ivec2(0)))||any(greaterThanEqual(grid,size))||fade<.006){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        float variation=fract(uv.y*seed.x*9.24+seed.y*6.42);
        float phase=6.283*hash+.71*variation+${far?'2.44':'0.'};
        mat2 turn=mat2(cos(phase),sin(phase),-sin(phase),cos(phase));
        n.xz=turn*n.xz;
        float blade=uv.x,len=seed.a*fade;
        p.xz=root+turn*p.xz*(.79+.33*variation)*fade;
        p.y=seed.b*.72-.55+p.y*len*(.79+.40*variation);
        p.xz+=uViento.xy*(.007+.058*uViento.z)*breeze(root)*blade*blade*len;
        float dry=clamp(.49*(1.-seed.a)+.21*uv.y+.105*hash+.15*variation,0.,1.);
        vGrass=vec3(blade,dry,variation);
      `,
      cuerpo:`
        float t=vGrass.x;
        vec3 alb=mix(vec3(.024,.158,.057),vec3(.34,.407,.073),vGrass.y);
        alb*=mix(.26,1.49,t)*(.79+.40*vGrass.z);
        alb+=vec3(.071,.133,.027)*t*t;
        float shade=sombraLejana(vP,vec3(0.,1.,0.));
        float forward=pow(max(dot(-V,uSolDir),0.),3.);
        float sun=.33+.49*max(0.,dot(N,uSolDir))+.48*t*forward;
        vec3 lit=uSolCol*shade*sun+ambiente(N)*(.79+.43*t)+luzFarolas(vP,N,.5);
        col=alb*lit/PI*(1.-.19*uHumedad);
      `});
    const mesh=new T.InstancedMesh(geo,mat,n);
    mesh.name=far?'Meadow · middle distance':'Meadow';mesh.receiveShadow=true;
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,46),37);
    mesh.onBeforeRender=(_r,_s,camera)=>{
      const e=camera.matrixWorld.elements;
      mesh.count=0;
      if(Math.abs(e[12])>=28+reach||e[14]<=22-reach||e[14]>=70+reach||e[13]>=28)return;
      const p=camera.projectionMatrix.elements;
      mesh.count=n;
      if(!camera.isPerspectiveCamera||p[8]||p[9])return;
      // A cone containing the diagonal field of view bounds how far a
      // visible tip could be behind the chosen cardinal direction. Retain
      // extra rows for cell jitter, blade splay and the full wind excursion.
      if(Math.abs(e[8])>Math.abs(e[10]))facing.set(-Math.sign(e[8]),0);
      else facing.set(0,e[10]>0?-1:1);
      const dot=Math.min(1,Math.max(Math.abs(e[8]),Math.abs(e[10])));
      const diagonal=Math.hypot(1/p[0],1/p[5]);
      const rear=Math.max(0,(Math.sqrt(1-dot*dot)*diagonal-dot)/Math.hypot(1,diagonal));
      const depth=rear*Math.hypot(reach+.26,Math.abs(e[13])+.72)+.26;
      mesh.count=rowEnds[Math.min(r,1+Math.ceil(depth*density/step))];
    };
    poner(mesh);tirar.push(mesh,mat);
    return {reach,limit:n*count};
  }
  const turf=layer(false,radius,blades),underlay=layer(true,outer,shoots);
  const border=plumes(ctx,ground,clearance);
  return ()=>({raices:roots,briznasPorMetro:density*density*(blades+shoots/4),
    limite:turf.limit+underlay.limit,radio:underlay.reach,radioDetalle:turf.reach,...border});
}

// Coastal grasses in broken drifts. Each tuft shares a small, opaque mesh.
// Slender stems end in paired oat-like spikelets. Wind displacement depends
// on the height above this particular root, including on inclined ground.
function plumes({T,U,poner,tirar,calidad},ground,clearance){
  const [leaves,stems,interval,groups]={
    baja:[11,2,1.2,20],media:[16,3,.94,28],alta:[26,4,.66,40],ultra:[34,5,.56,54]
  }[calidad];
  const low=calidad==='baja',rand=azar(3147),g=new Malla();
  const {sin,cos,PI}=Math,TAU=PI*2;
  const tones=[0x83a34b,0x78a559,0xa8b853,0x62893f,0x4e8748,0x4e8f63,0xb4bc68];
  function ribbon(angle,stem){
    const dx=cos(angle),dz=sin(angle),h=stem?rand.entre(.43,.61):rand.entre(.19,.43);
    const base=rand.entre(.008,.06),arc=stem?rand.entre(.058,.151):rand.entre(.076,.273);
    const w=stem?.0034:rand.entre(.008,.016),bend=stem?.11:rand.entre(.42,.94);
    const color=lin(stem?0xb2b866:rand.de(tones)),rows=low?2:stem?3:4;
    const at=t=>[dx*(base+arc*t*t),h*t*(1+bend*(1-t)),dz*(base+arc*t*t)];
    for(let j=0;j<=rows;j++){
      const t=j/rows,s=1-t*t* (stem?.54:1),[x,y,z]=at(t);
      const i=g.nv,light=.29+.84*t;
      for(const k of [-1,1]){
        const width=k*w*s;
        g.v(x-dz*width,y,z+dx*width,dx*(.85-t)-dz*k*.49,.58+.38*t,dz*(.85-t)+dx*k*.49,
          color.map(c=>c*light),k*s,t);
        if(!stem&&j===rows)break;
      }
      if(j>0){
        if(j===rows&&!stem)g.t(i-2,i-1,i);
        else g.q(i-2,i-1,i+1,i);
      }
    }
    if(!stem)return;
    const pieces=low?5:10;
    for(let j=0;j<pieces;j++){
      const t=j/pieces,f=angle+j*2.4,p=cos(f),q=sin(f);
      const [x,y,z]=at(.82+.18*t),r=(1-.54*t)*.021,k=g.nv;
      const tint=lin(rand.de([0xe0c58c,0xf2d798,0xece1b6,0xc8bf82]));
      const petal=(a,u,v)=>g.v(x+(p*r+dx*.015)*a-q*u,y+.034*a,z+(q*r+dz*.015)*a+p*u,
        p,.62,q,tint.map(c=>c*v),u*100,1.3);
      petal(0,0,.57);petal(.52,-.007,1);petal(.55,.007,1);petal(1,0,1.25);
      g.q(k,k+1,k+3,k+2);
    }
  }
  for(let j=0;j<leaves;j++)ribbon(j*2.4+rand()*.28,false);
  for(let j=0;j<stems;j++)ribbon(j*2.4+rand()*.57,true);
  const patches=[];
  const sow=(x,z,s)=>{
    if(z>59.7&&Math.abs(x+3.5)<9.2)return;
    // Bird's feeding spot beside the pergola and feet of the lamp posts.
    if(Math.hypot(x-6.5,z-52.1)<.43)return;
    if(Math.min(clearance(x,z),lawnMargin(x,z))<.48*s+.07)return;
    if(patches.some(p=>(x-p.x)**2+(z-p.z)**2<.047))return;
    patches.push({x,z,s});
  };
  // Staggered front edge, not a continuous hedge. S-curves expose the lawn
  // beneath the old flower beds, in particular alongside the two benches.
  for(const side of [1,-1])for(let x=-25;x<26;x+=interval){
    const d=2.24+.19*sin(x*2.27+side)+.33*rand();
    if(sin(x*1.45+.7*side)<-.65&&rand()<.59)continue;
    sow(x,walk(x)+side*d,rand.entre(.61,1.02));
    sow(x+.18,walk(x+.18)+side*(d+rand.entre(.54,1.5)),rand.entre(.67,1.09));
  }
  // Foreground glints, followed by islands around the fountain and under
  // the olive trees. Decouple their layout from the quality of the geometry.
  const islands=[[4.5,51.1],[5.62,51.68],[6.18,52.74],[6.39,53.49],[4.7,54.88],
    [8.74,55.89],[7.99,59.54],[9.9,57.5],[12.31,62.35],[2.35,47.7],[5.54,46.71],
    [-14,26.21],[-7.22,31.82],[-20.96,30.43],[11,60.01],[19.65,56.2]];
  const field=azar(656);
  for(let i=0;i<groups;i++)islands.push([field.entre(-25,25),field.entre(24.4,67.5)]);
  for(const [x,z] of islands){
    for(let k=0;k<(low?3:6);k++){
      const t=k*2.4+.2*x,r=.27*Math.sqrt(k);
      sow(x+r*cos(t)*1.42,z+r*sin(t),rand.entre(.57,1.13));
    }
  }
  const mat=material(T,U,{nombre:'Grasses · ears in the wind',lado:T.DoubleSide,luces:false,
    decl:'varying vec3 vTint; varying vec2 vLeaf;',
    declV:'attribute vec4 aColor;'+breeze,
    antes:`
      vLeaf=uv;
      float variation=fract(dot(instanceMatrix[3].xz,vec2(8.29,31.73)));
      vTint=aColor.rgb*aColor.rgb*mix(vec3(.78,.94,.96),vec3(1.16,1.04,.88),variation);
    `,
    mover:`
      vec3 root=instanceMatrix[3].xyz;
      float f=clamp((W.y-root.y)*1.77,0.,1.);
      float bend=breeze(root.xz)*(.019+.104*uViento.z)*f*f;
      W.xz+=uViento.xy*bend;
      W.y-=bend*bend;
    `,
    cuerpo:`
      float grain=step(1.1,vLeaf.y),t=min(1.,vLeaf.y);
      float ridge=1.-smoothstep(.01,.12,abs(vLeaf.x));
      float aa=1.-smoothstep(.24,1.,fwidth(vLeaf.x));
      float vein=.043*cos(vLeaf.x*21.+t*2.)+.16*ridge;
      vec3 alb=vTint*(1.+vein*aa)*(1.-.14*uHumedad);
      float shade=sombraLejana(vP,vec3(0.,1.,0.));
      float trans=pow(max(0.,dot(-V,uSolDir)),3.)*(.33+.33*grain);
      float sun=.33+.57*max(0.,dot(N,uSolDir))+trans;
      vec3 lit=uSolCol*shade*sun+ambiente(N)*(.87+.36*t)+luzFarolas(vP,N,.5);
      col=alb*lit/PI;
    `});
  const m=new T.InstancedMesh(g.geometria(T),mat,patches.length),o=new T.Object3D();
  m.name='Meadow · coastal grasses';m.receiveShadow=true;
  patches.forEach(({x,z,s},i)=>{
    o.position.set(x,ground(x,z)-.021,z);
    o.rotation.y=rand()*TAU;
    o.scale.set(s,s*rand.entre(.81,1.14),s);
    o.updateMatrix();m.setMatrixAt(i,o.matrix);
  });
  m.boundingSphere=new T.Sphere(new T.Vector3(0,0,46),37);
  m.onBeforeRender=(_r,_s,camera)=>{
    const e=camera.matrixWorld.elements;
    m.count=e[14]>0&&e[14]<95&&Math.abs(e[12])<50&&e[13]<28?patches.length:0;
  };
  poner(m);tirar.push(m,mat);
  return {matas:patches.length,espigas:patches.length*stems};
}

