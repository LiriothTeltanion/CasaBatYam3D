// A submerged pocket of the bay. The house renderer retains its own layers,
// exposure and clock. Its shadow and reflection cameras never see this layer.
import { Malla, azar, giro, lin } from './comun.js';
import { buildReef, seabedOcclusion } from './arrecife.js';

import { lluviaPatio } from './lluvia-patio.js';

const LAYER=29;
export function pintarLaguna({renderer,scene,camera}) {
  if (camera.position.y>-7.78 || camera.position.z>-112) return false;
  const mask=camera.layers.mask;
  camera.layers.set(LAYER);
  try { renderer.render(scene,camera); }
  finally { camera.layers.mask=mask; }
  return true;
}

const shared=/* glsl */`
uniform sampler2D uRuido;
uniform float uTiempo,uNoche,uHumedad;
uniform vec3 uSolDir;
varying vec3 pointW;
float ripple(vec2 p){
  vec2 q=texture2D(uRuido,p*.084+uTiempo*vec2(.009,.008)).gb;
  float a=texture2D(uRuido,p*.224+.08*q-uTiempo*.006).r;
  float b=texture2D(uRuido,p.yx*.33-.086*q+uTiempo*.009).r;
  return pow(clamp(1.-abs(a*.64+b*.36-.52)*5.,0.,1.),5.);
}
vec3 medium(vec3 p,vec3 color) {
  vec3 ray=p-cameraPosition;
  float dist=length(ray),f=ray.y/max(.001,dist);
  float light=clamp(.35+1.1*uSolDir.y,.32,1.)*(1.-uNoche*.86)*(1.-.42*uHumedad);
  vec3 haze=mix(vec3(.0015,.022,.092),vec3(.018,.337,.432),smoothstep(-.14,.74,f));
  vec3 transmission=exp(-dist*vec3(.207,.102,.083)*(1.+uHumedad));
  return light*mix(haze,color,transmission);
}
`;
const output=/* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function crearLaguna({T,U,calidad,poner,tirar}) {
  // Both passes use the same weather and clock. Above-water droplets
  // remain on layer 0, particles and plants under water use layer 29.
  lluviaPatio({T,U,calidad,poner,tirar});
  const mobile=calidad==='baja', rand=azar(1526);
  const contact=seabedOcclusion(T,mobile,tirar);
  const add=(name,geometry,vertex,body,extra={},count=0)=>{
    const shader=new T.ShaderMaterial({name,uniforms:U,vertexShader:vertex,fragmentShader:shared+'\n'+body+output,...extra});
    const mesh=count?new T.InstancedMesh(geometry,shader,count):new T.Mesh(geometry,shader);
    mesh.name=name; mesh.layers.set(LAYER); mesh.frustumCulled=false; poner(mesh);
    tirar.push(shader);
    if(count) tirar.push(mesh);
    return mesh;
  };
  // A view through the refracting ceiling, with a sandy floor intersected
  // analytically. Every visible ray ends in water, even facing the shore.
  const shell=add('Lagoon',new T.SphereGeometry(45,20,12),
    'varying vec3 pointW; void main(){pointW=position+cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);}',
    /* glsl */`
    uniform sampler2D uContact;
    void main(){
      vec3 dir=normalize(pointW-cameraPosition);
      vec2 p=cameraPosition.xz + dir.xz*min(38.,(cameraPosition.y+9.63)/max(.001,-dir.y));
      float grain=texture2D(uRuido,p*.8).g, sand=texture2D(uRuido,p*.16).b;
      float ridge=sin(p.x*15.5+3.*sin(.55*p.y)+sand*4.);
      float caustic=ripple(p*.48);
      float ao=1.-texture2D(uContact,(p+vec2(11.,122.))*.05+.5).r;
      vec3 bottom=medium(vec3(p.x,-9.63,p.y),vec3(.54,.47,.298)*ao*(.44+.46*sand+.14*ridge+.21*grain+caustic*.94));
      vec2 w=cameraPosition.xz+dir.xz*.43/max(.014,dir.y);
      float fold=texture2D(uRuido,w*.32+uTiempo*.013).g;
      float rip=ripple(w);
      vec3 sun=normalize(vec3(.75*uSolDir.x,max(.3,uSolDir.y),.75*uSolDir.z));
      float beam=pow(max(0.,dot(dir,sun)),28.);
      vec3 top=vec3(.016,.324,.395)*(.29+.81*fold+1.07*rip)+vec3(.14,.43,.50)*smoothstep(.48,.87,dir.y+fold*.23)+beam*vec3(1.3,1.5,1.2);
      top*=(1.-.89*uNoche)*(.58+.42*max(0.,uSolDir.y))*(1.-.38*uHumedad);
      vec3 ocean=medium(cameraPosition+dir*52.,vec3(0.));
      float shafts=pow(max(0.,texture2D(uRuido,dir.xz*vec2(.38,.7)+dir.y*vec2(.06,.12)+uTiempo*.002).b),4.);
      vec3 color=mix(ocean,bottom,smoothstep(.04,.18,-dir.y));
      color=mix(color,top,smoothstep(.035,.31,dir.y));
      vec2 rayUV=dir.xz+sun.xz*(.43*dir.y);
      float ray=texture2D(uRuido,rayUV*.218+uTiempo*.0011).g;
      float glow=pow(max(0.,dot(dir,sun)),6.);
      color+=vec3(.14,.31,.28)*(.28*shafts+.94*pow(ray,4.))*(.19+1.31*glow)
        *(1.-.97*uNoche)*(1.-.51*uHumedad)*smoothstep(-.38,.27,dir.y);
      gl_FragColor=vec4(color,1.);
    `,{side:T.BackSide,depthWrite:false});
  shell.renderOrder=-100;
  shell.material.uniforms={...U,uContact:{value:contact.texture}};
  buildReef(T,mobile,add,contact);

  const standard=/* glsl */`
    varying vec3 tint; varying vec3 norm;
    void main(){
      float diffuse=max(0.,dot(normalize(norm),normalize(uSolDir+vec3(0.,1.,0.))));
      float foot=smoothstep(-9.75,-9.33,pointW.y);
      vec3 c=tint*(.59+.72*diffuse+.45*ripple(pointW.xz+pointW.y*.23))*(.54+.46*foot);
      gl_FragColor=vec4(medium(pointW,c),1.);
    `;
  const body=new Malla();
  // Silver bream: compressed body, forked tail, dorsal line, gill bar and eyes.
  const pale=lin('#e8f5ec'),silver=lin('#bacdcc'),blue=lin('#3d6175'),gold=lin('#ffc361'),ink=lin('#142833');
  body.tubo([[-.20,0,0],[-.12,0,0],[-.01,.018,0],[.085,.015,0],[.155,0,0],[.19,-.018,0]],[.012,.066,.096,.084,.046,.004],mobile?7:11,silver,{ondula:(_,a)=>.52+.53*Math.cos(a)**2});
  for(let i=0;i<body.p.length;i+=3) {
    const x=body.p[i],y=body.p[i+1], stripe=Math.abs(y-.006)<.012;
    const color=x<-.132?ink:y>.068?blue:stripe?gold:y<-.034?pale:silver;
    body.c.splice(i/3*4,3,...color);
  }
  for(const side of [-1,1]) {
    const z=side*.043;
    body.cara([-.174,.008,0],[-.28,.068,0],[-.243,0,0],[-.28,-.068,0],gold);
    body.cara([-.174,.008,0],[-.243,0,0],[-.28,-.068,0],[-.174,-.01,0],gold);
    body.cara([-.096,.07,0],[.074,.09,0],[.014,.127,0],[-.12,.091,0],blue);
    body.cara([.052,.012,z],[.046,-.016,z],[-.046,-.035,z*1.43],[-.02,-.006,z*1.34],blue);
    body.tubo([[.112,.034,z*.56],[.112,.034,z*1.19]],[.023,.018],8,gold,{cierra:true});
    body.tubo([[.112,.034,z*1.19],[.112,.034,z*1.24]],.012,8,ink,{cierra:true});
  }
  const schools=mobile?[9,6]:[17,11,9];
  const fish=add('Sea bream · shoals',body.geometria(T),/* glsl */`
    attribute vec4 aColor; attribute vec4 swim;
    uniform float uTiempo;
    varying vec3 pointW,tint,norm;
    void main(){
      float phase=swim.x, t=uTiempo;
      vec3 p=position;
      p.z+=.055*sin(7.*t+phase+p.x*11.)*smoothstep(.0,.27,-p.x);
      // Follow the tangent of each ellipse, turning through the ends
      // instead of reversing with the body still facing forward.
      float a=.28*t+phase*.018;
      float yaw=atan(-swim.w*.72*sin(a),1.58*cos(a))+.28;
      mat2 r=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
      p.xz=r*p.xz;
      pointW=(instanceMatrix*vec4(p,1.)).xyz;
      pointW.x+=swim.w*1.58*sin(a);
      pointW.y+=.064*sin(1.01*t+phase)+.035*sin(a*2.);
      pointW.z+=.72*cos(a);
      // The smaller fish dive gently as the turtle passes overhead.
      float phaseT=.185*t-.19;
      vec2 turtleXZ=vec2(-10.98,-125.53)+1.26*vec2(sin(phaseT),cos(phaseT));
      float nearTurtle=1.-smoothstep(.73,1.45,distance(pointW.xz,turtleXZ));
      pointW.y-=nearTurtle*max(0.,pointW.y+8.72);
      vec3 normalFish=normal; normalFish.xz=r*normalFish.xz; norm=mat3(instanceMatrix)*normalFish;
      tint=aColor.rgb*aColor.rgb*vec3(swim.y,.93,swim.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);
    }`,standard,{side:T.DoubleSide},schools.reduce((n,m)=>n+m,0));
  const d=new T.Object3D(),attributes=[];
  let i=0;
  schools.forEach((size,school)=>{
    const sign=school===1?-1:1;
    for(let j=0;j<size;j++) {
      d.position.set([-12.8,-10.2,-15.3][school]+rand.entre(-1.35,1.35),-8.27-rand()*.8,-125.2-school*2.2-rand()*2.7);
      d.rotation.set(rand.entre(-.08,.08),sign<0?Math.PI+.28:.28,rand.entre(-.14,.14));
      d.scale.setScalar(rand.entre(.49,1.06)); d.updateMatrix();
      fish.setMatrixAt(i++,d.matrix);
      attributes.push(rand()*6.28,rand.entre(.82,1.19),school===1?.68:1,sign);
    }
  });
  fish.geometry.setAttribute('swim',new T.InstancedBufferAttribute(new Float32Array(attributes),4));

  // Flat limestone pockets with narrow flexible grass blades at their edges.
  const rocks=new Malla();
  // Ribbon blades grow from a shared root. Each blade has
  // its own azimuth, tip bend and taper. Keep the original reef seed
  // independent of the number of leaves on a lower quality setting.
  const garden=azar(1612),blades=['#a1bf53','#749e3e','#577d35','#438360','#769b45'].map(lin);
  function tuft(x,z,s,number){
    const direction=garden()*6.283;
    for(let k=0;k<number;k++){
      const angle=direction+k*2.39996,dx=Math.sin(angle),dz=Math.cos(angle);
      const height=garden.entre(.21,.72)*s,bend=garden.entre(.12,.58)*s;
      const start=garden.entre(.01,.096),width=garden.entre(.012,.028)*s;
      const color=garden.de(blades);
      function p(f,sign){
        const drift=start+bend*f*f,twist=sign*width*(1.-.93*f*f);
        return [x+dx*drift+dz*twist,-.02+height*f*(1.13-.25*f),z+dz*drift-dx*twist];
      }
      const n=mobile?2:4;
      for(let j=0;j<n;j++){
        const a=j/n,b=(j+1)/n;
        rocks.cara(p(a,-1),p(a,1),p(b,1),p(b,-1),color,{ao:[.48+.52*a,.48+.52*a,.48+.52*b,.48+.52*b]});
      }
    }
  }
  for(let j=0;j<(mobile?25:57);j++){
    const x=-11+rand.entre(-7.7,7.7),z=-122+rand.entre(-8.5,8.5);
    if(Math.abs(x+11)<1.65 && Math.abs(z+122)<4.1)continue;
    const r=rand.entre(.17,.84);
    contact.stamp(x,z,r);
    rocks.con(giro(rand()*3,x,-9.73,z));
    rocks.tubo([[0,0,0],[0,r*.45,0],[r*.17,r*.65,0],[r*.2,r*.71,0]],[r,r*.84,r*.56,0],7,lin(rand.de(['#847958','#918762','#536547'])),{ondula:(_,angle)=>.93+.16*Math.sin(3*angle)});
    for(let k=0;k<(mobile?2:5);k++){
      const a=2.4*k+.37;
      tuft(Math.cos(a)*r,Math.sin(a)*r,garden.entre(.81,1.39),mobile?6:11);
    }
  }
  // Leave the centre free so the fish silhouettes read against the sand.
  for(const [x,z,s] of [[-9.0,-124.6,1.48],[-9.81,-125.6,1.27],[-13.8,-124.0,1.36],[-13.1,-124.68,1.03],[-12.66,-125.73,.76]]){
    contact.stamp(x,z,.22*s,.67);
    rocks.con(giro(0,x,-9.64,z));
    tuft(0,0,s,mobile?11:24);
    tuft(.29,-.2,.72*s,mobile?6:14);
  }
  add('Lagoon rocks',rocks.geometria(T),/* glsl */`
    attribute vec4 aColor;
    varying vec3 pointW,tint,norm;
    uniform float uTiempo;
    void main(){
      pointW=position;
      if(aColor.g>aColor.r){
        float h=max(0.,position.y+9.65);
        pointW.x+=.14*sin(uTiempo*1.2+position.z)*h;
        pointW.z+=.076*sin(uTiempo*.81+position.x+2.*h)*h;
      }
      norm=normal;
      tint=aColor.rgb*aColor.rgb*aColor.a;
      gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);
    }`,standard,{side:T.DoubleSide});

  // One batch for suspended particles and air escaping the reef. Soft
  // edges use gl_PointCoord, so there are no textures or extra lights.
  const dust=[],bubbles=mobile?32:84,water=azar(5462);
  for(let k=0;k<(mobile?216:704);k++){
    const spring=k%2===0;
    const x=k<bubbles?(spring?-13.31:-9.63)+water.entre(-.15,.15):water.entre(-18,-4);
    const z=k<bubbles?(spring?-124.7:-125.1)+water.entre(-.15,.15):water.entre(-132,-118);
    dust.push(x,water(),z);
  }
  const particles=new T.BufferGeometry();
  particles.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  const dots=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
    vertexShader:/* glsl */`
      uniform float uTiempo,uHumedad,uNoche;
      varying float isAir,alpha;
      void main(){
        isAir=1.-step(${bubbles}.5,float(gl_VertexID)+1.);
        float id=float(gl_VertexID),phase=fract(id*.61803);
        float t=uTiempo;
        float y=fract(position.y+t*mix(.014,.112+.098*phase,isAir));
        vec3 p=vec3(position.x,-9.62+1.98*y,position.z);
        p.x+=.095*sin(4.2*y+t*.74+id);
        p.z+=.061*cos(t*.52+3.*y+id);
        vec4 view=viewMatrix*vec4(p,1.);
        float depth=max(.1,-view.z);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((2.+3.*phase)*(1.+4.35*isAir)/depth,1.,12.);
        alpha=(.14+.16*phase+.42*isAir)*(1.-.83*uNoche)*(1.+.22*uHumedad);
        alpha*=smoothstep(.02,.12,y)*(1.-smoothstep(.93,1.,y))*smoothstep(.47,1.35,depth)*(1.-smoothstep(4.,10.,depth));
      }
    `,
    fragmentShader:/* glsl */`
      varying float isAir,alpha;
      void main(){
        vec2 d=2.*gl_PointCoord-1.;
        float r=dot(d,d),outline=1.-smoothstep(.56,1.,r);
        float rim=.11+.73*smoothstep(.16,.68,r)+.67*(1.-smoothstep(.0,.15,dot(d+.32,d+.32)));
        gl_FragColor=vec4(.74,.97,1.,alpha*outline*mix(1.-r,rim,isAir));
      }
    `});
  const specks=new T.Points(particles,dots);
  specks.name='Lagoon · bubbles and particles';specks.layers.set(LAYER);
  specks.frustumCulled=false;poner(specks);tirar.push(dots);

  // Two translucent bells, one combined mesh. No additional light sources.
  const bell=new Malla();
  for (const [x,y,z] of [[-9.24,-8.28,-127.42],[-14.33,-8.64,-128.52]]) {
    bell.con(giro(0,x,y,z));
    bell.tubo([[0,-.03,0],[0,.012,0],[0,.094,0],[0,.144,0],[0,.16,0]],[.16,.19,.15,.09,0],18,lin('#ffd1b5'),{ondula:(t,a)=>1+.065*Math.cos(a*8)*(1-t)});
    for(let i=0;i<9;i++) {
      const a=i*6.283/9,v=Math.cos(a),w=Math.sin(a);
      bell.tubo([[.115*v,.032,.115*w],[.078*v,-.12,.09*w],[.085*v,-.25,.11*w],[.076*v,-.34-rand()*.24,.13*w]],[.018,.025,.013,.002],4,lin('#ffdba8'));
    }
  }
  add('Two jellyfish',bell.geometria(T),/* glsl */`
    attribute vec4 aColor;
    uniform float uTiempo;
    varying vec3 pointW,norm,tint;
    void main() {
      pointW=position;
      float t=uTiempo, b=sin(2.4*t+position.z);
      pointW.y+=.14*sin(.66*t+position.z)+.022*b;
      pointW.x+=.16*sin(.5*t+position.y*1.14)-.025*normal.x*b+.023*sin(position.y*22.+1.2*t);
      pointW.z+=.25*cos(.42*t)-.025*normal.z*b;
      tint=aColor.rgb;
      norm=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);
    }`,/* glsl */`
    varying vec3 tint,norm;
    void main(){
      float rim=pow(max(0.,1.-abs(dot(normalize(norm),normalize(cameraPosition-pointW)))),2.);
      vec3 lit=tint*vec3(1.3,.78,1.)*(1.2+rim);
      gl_FragColor=vec4(medium(pointW,lit),.28+.51*rim);
    `,{transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
}
