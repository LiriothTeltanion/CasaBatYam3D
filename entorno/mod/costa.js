// Coastal details. Geometry is local to each model, motion uses the same
// monotonic clock as the water, including its reduced-motion behaviour.
import { Malla, lin, giro, NIVEL_MAR, SUELO, MASTILES, azar } from './comun.js';
import { materialSolido } from './solido.js';

const steel=[.24,0,.7,-1], paint=[.42,0,.26,-1], lamp=[.31,1.6,0,-1];
const white=lin('#f3eee1'),amber=lin('#ec8132'),navy=lin('#133348'),wood=lin('#a6724c'),silver=lin('#c1c9c7');

function trawler(lite) {
  const m=new Malla();
  const frame=[[-5.2,1.22],[-4.1,1.66],[-2.3,1.81],[.8,1.77],[2.9,1.48],[4.8,.83],[6.25,.035]];
  const shell=(i,t,sgn)=>{
    const [x,w]=frame[i];
    return [x+.41*t*Math.max(0,x/6),-.53+t*(1.81+.58*Math.max(0,x/6)**2),sgn*w*(1-(1-t)**2.7*.54)];
  };
  const bands=[[.0,.38,navy],[.38,.44,amber],[.44,.77,lin('#137079')],[.77,.84,white],[.84,.94,navy],[.94,1,wood]];
  for(const side of [-1,1]){
    for(let i=0;i<frame.length-1;i++){
      for(const [lo,hi,col] of bands) {
        const q=[shell(i,lo,side),shell(i+1,lo,side),shell(i+1,hi,side),shell(i,hi,side)];
        if(side<0)q.reverse();
        m.cara(...q,col,{m:paint});
      }
      const deck=[shell(i,1,0),shell(i,1,side),shell(i+1,1,side),shell(i+1,1,0)];
      if(side<0)deck.reverse();
      m.cara(...deck,lin('#c3a37b'));
    }
    // Gunwales, stanchions and the guard rail following the rising bow.
    const rail=frame.map((_,i)=>shell(i,1,side));
    m.tubo(rail,.064,6,wood);
    for(const p of rail) m.tubo([p,[p[0],p[1]+.64,p[2]]],.028,5,silver,{m:steel});
    m.tubo(rail.map(([x,y,z])=>[x,y+.64,z]),.036,5,silver,{m:steel});
    for(const x of [-3.44,-1,1.2]){
      const z=side*1.81;
      m.tubo([[x,1.88,z],[x,.94,z+side*.04]],.018,4,white);
      m.tubo([[x,.98,z],[x,.82,z],[x,.4,z],[x,.29,z]],[.045,.13,.135,.025],7,x<0?white:amber);
    }
    // Lifebuoy in eight alternating fabric panels.
    for(let j=0;j<8;j++){
      const pt=i=>[-.52+.32*Math.sin(i*Math.PI/4),1.98+.32*Math.cos(i*Math.PI/4),side*1.245];
      m.tubo([pt(j),pt(j+.5),pt(j+1)],.084,lite?4:7,j%2?white:amber);
    }
    for(let j=0;j<3;j++) m.caja(.1+j*.99,2.52,side*1.177,.85,.72,.032,navy,{m:paint});
    m.caja(.92,3.28,side*1.24,.32,.18,.16,lin(side===1?'#36d2a0':'#fc4029'),{m:lamp});
    for(const x of [-4.85,-1.04])m.tubo([[x,1.23,side*1.21],[x,3.21,side*1.21]],.042,5,silver,{m:steel});
    if(!lite){
      for(let j=0;j<5;j++) m.tubo([[-4.8,1.45+j*.092,side*.92],[-4.8,1.54+j*.092,side*.92]],.34,10,j===4?amber:wood);
      m.tubo([[-4.8,3.26,side*1.31],[.18,5.22,0],[4.92,2.39,side*.8]],.012,4,navy);
    }
  }
  m.caja(-5.23,.54,0,.08,1.52,2.43,navy);
  m.caja(-5.51,.63,0,.66,.78,.71,lin('#373c47'),{m:steel});
  m.caja(.93,2.09,0,3.52,1.83,2.31,white,{m:paint});
  for(const z of [-.53,.53])m.caja(2.71,2.48,z,.046,.77,.91,navy,{m:paint});
  m.caja(.95,3,0,4.1,.22,2.84,amber,{m:paint});
  m.caja(.95,3.14,0,4.08,.105,2.81,white);
  m.caja(-3.0,3.23,0,4.18,.104,2.83,lin('#26777d'));
  m.tubo([[.18,3.16,0],[.18,5.58,0]],[.069,.029],6,silver,{m:steel});
  m.caja(.18,4.79,0,.17,.1,1.43,silver);
  m.caja(.18,5.58,0,.14,.16,.14,white,{m:lamp});
  m.tubo([[1.48,3.18,0],[1.48,3.49,0]],.23,9,silver);
  m.caja(1.48,3.49,0,1.17,.19,.3,white);
  for(let i=0;i<3;i++)m.caja(-3.97+i*.67,1.53,0,.61,.45,1.18,i===0?amber:lin('#608d9b'));
  return m;
}

function gull(m,x,y,z,rotation,lite) {
  const back=lin('#aab7c4'),dark=lin('#202e3b'),bill=lin('#e8a334');
  m.con(giro(rotation,x,y,z));
  const tube=(p,r,c,n=8)=>m.tubo(p,r,lite?Math.min(n,6):n,c);
  for(const s of [-1,1]) {
    tube([[0,.123,s*.041],[.011,.029,s*.044],[.05,.005,s*.044]],.007,bill,5);
    for(const a of [-1,1])tube([[.011,.01,s*.044],[.053,.005,s*.044+a*.019]],[.009,.002],bill,4);
  }
  tube([[-.255,.144,0],[-.124,.151,0],[-.012,.16,0],[.089,.174,0],[.143,.207,0],[.168,.263,0]],[.008,.057,.091,.077,.051,.035],white,11);
  tube([[.084,.262,0],[.112,.273,0],[.154,.277,0],[.19,.267,0],[.212,.26,0]],[.018,.049,.065,.042,.003],white,12);
  tube([[.184,.252,0],[.245,.251,0],[.276,.244,0]],[.019,.013,.002],bill);
  for(const s of [-1,1]){
    tube([[-.242,.172,.047*s],[-.126,.181,.062*s],[-.038,.19,.069*s],[.063,.19,.052*s]],[.004,.036,.043,.009],back);
    tube([[-.264,.163,.044*s],[-.134,.178,.065*s]],[.005,.022],dark,6);
    tube([[.16,.279,.055*s],[.16,.279,.066*s],[.16,.279,.069*s]],[.011,.012,0],dark);
    if(!lite)tube([[.165,.283,.066*s],[.165,.283,.069*s]],[.004,0],white,5);
  }
}

function rain({T,U,calidad,poner,tirar}){
  const r=azar(393), n=calidad==='baja'?470:1650, pos=[];
  for(let i=0;i<n;i++){
    const x=r()-.5,y=r(),z=r()-.5;
    pos.push(x,y,z,x,y+2,z);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
    vertexShader:/* glsl */`
       uniform vec4 uViento; uniform float uTiempo,uHumedad;
       varying float alpha;
       void main() {
         float b=step(1.,position.y);
         vec3 p=vec3(position.x*32.,(position.y-2.*b)*19.,position.z*32.);
         float t=uTiempo;
         vec2 wind=uViento.xy*min(7.,uViento.w*.17);
         vec3 anchor=cameraPosition;
         p.xz=mod(p.xz+wind*t-anchor.xz,32.)-16.;
         p.y=mod(p.y-t*8.5-anchor.y,19.)-9.5;
         float fade=1.-smoothstep(8.,16.,length(p));
         p+=anchor;
         p.y-=b*.22;
         p.xz+=wind*b*.026;
         // Keep the occupied house and all surrounding apartment blocks dry.
         float inside=(1.-step(12.,abs(p.x)))*(1.-step(10.,abs(p.z)));
         alpha=(1.-inside)*step(p.z,-10.)*step(-7.5,p.y)*(.11+.19*uHumedad)*fade*(1.-b*.85);
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }`,
    fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(.81,.91,1.,alpha);}'});
  const lines=new T.LineSegments(geom,mat);
  lines.name='Coastal rain';lines.frustumCulled=false;lines.visible=false;
  poner(lines);tirar.push(mat);
  return lines;
}
export function crearCosta(ctx) {
  const {T,U,calidad,poner,tirar,solido}=ctx,lite=calidad==='baja';
  const m=new Malla();
  for(const [i,angle] of [[-1,-.33],[0,2.76],[2,1.51],[-3,.37]])gull(m,11+i*22,SUELO+6.4075,-23.75,angle,lite);
  if(!lite)for(const i of [0,-1,1,2])gull(m,MASTILES.paso*i+.55,MASTILES.alto+.26,MASTILES.z-.08,1.98+i*.46,lite);
  const birds=new T.Mesh(m.geometria(T),solido);
  birds.name='Gulls · street lamps'; poner(birds);
  const mat=materialSolido(T,U,{nombre:'Fishing boat',corte:false,mover:/* glsl */`
    float a=.017*sin(uTiempo*.96)*(.46+1.7*uViento.z);
    W.y+=.089*sin(uTiempo*.76)+a*position.x;
    W.x+=.67*sin(uTiempo*.122);
    W.z+=.42*sin(uTiempo*.091)+.065*position.y*sin(uTiempo*.83);
  `});
  const boat=new T.Mesh(trawler(lite).geometria(T),mat);
  boat.name='Fishing boat · hull';boat.position.set(-33,NIVEL_MAR,-152);boat.rotation.y=.38;
  boat.geometry.computeBoundingSphere(); boat.geometry.boundingSphere.radius+=1.5;
  poner(boat);tirar.push(mat);
  const drops=rain(ctx);
  return {aplicar(q){
    drops.visible=q.lluvia>.02;
    birds.visible=q.viento<50 && !(q.lluvia>.63);
  }};
}
