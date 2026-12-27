// Bat Yam · All lengths are metres.
// Each rose has its own short-lived water column and a thin film on the
// teak. The ballistic equations are evaluated on the GPU in two draws.
// There are no per-frame instance uploads, readbacks or extra render passes.
import {floorY} from './planta.js';

const gravity=9.81;
const spin=2.39996323;
export function survey(room){
  const guest=room==='bano', upper=room==='banoAlto';
  const y=upper?floorY:0;
  // The upper wet room is the rotated version of the brass fittings below.
  // The guest rose is the original baked disc. Its underside sits at 2.14.
  return {
    guest,upper,
    top:y+(guest?2.139:2.141),floor:y+(guest?.0465:.063),
    sign:upper?-1:1,spread:guest?1.49:upper?1.59:1.81,
    depth:guest?.253:upper?.298:.349,
    // The guest mat drains through the seam at x=4.2575. The other
    // four showers have a slotted grille 36.7 cm behind the rose.
    drain:guest?[-.2385,0]:[0,upper?.367:-.367]
  };
}

// Match the actual nozzle layout in suites-3d.js, including its rotation.
// The coprime permutation distributes the first LOD over the entire head.
export function nozzles(room){
  const s=survey(room),jets=[];
  for(let k=0;k<33;k++){
    const i=(k*13)%33,a=2.4*i,r=(s.guest?.0179:.021)*Math.sqrt(i);
    const x=s.sign*r*Math.cos(a),z=s.sign*r*Math.sin(a);
    const v=2.08+.39*Math.sin(i*17.7);
    const t=(Math.sqrt(v*v+2*gravity*(s.top-s.floor))-v)/gravity;
    // A slight outward bias curves the fall clear of hoses and mixers.
    const tx=x*s.spread-(s.guest?.020:0),tz=z*s.spread+(s.guest?0:.019*s.sign);
    jets.push({x,z,v,t,tx,tz});
  }
  return jets;
}

const vertex=`
attribute vec4 nozzle;
attribute vec4 trace;
attribute vec4 parcel;
uniform float clock, height, stopAt, guest;
varying vec3 nEye, sight;
varying float alpha, shine;
const float g=9.81;
float alive(float born){
  return smoothstep(-.01,.018,born)*(1.-smoothstep(stopAt-.012,stopAt+.006,born));
}
void main(){
  float kind=parcel.x, offset=parcel.y, seed=parcel.z, scale=parcel.w;
  float speed=trace.x, flight=trace.y;
  vec2 launch=nozzle.xy, landing=nozzle.zw;
  float f=position.y;
  vec2 p;
  float y,r;
  vec2 lateral=(landing-launch)/flight;
  float vertical=-speed;
  float light=seed+clock;
  float radius=1.;
  if(kind<.5){
    // A continuous filament thins towards the breakup zone. Restrict
    // the actual mesh to the moving leading and trailing edges.
    float tail=clamp((clock-stopAt)/flight,0.,1.);
    float head=min(clock/flight,1.);
    float u=mix(tail,max(tail,head),f), t=flight*u;
    float breakup=1.-.78*smoothstep(.42,.89,u);
    float glint=sin(41.*u+seed*33.-clock*16.);
    p=mix(launch,landing,u)+.005*u*u*vec2(sin(glint+scale),cos(5.*u+light));
    y=-(speed*t+.5*g*t*t);
    r=.00251*(1.-.35*u)*(.96+.11*glint);
    vertical-=g*t;
    alpha=step(tail+.0002,head)*breakup*(.43+.065*glint);
    light=glint*.23+seed;
  }else{
    // Elongated beads follow the same trajectory as the continuous jet.
    // Splash grains rebound from its exact point of contact under gravity.
    radius=sqrt(max(0.,1.-pow(abs(2.*f-1.),2.)));
    if(kind<1.5){
      float age=fract(clock/flight+offset), t=age*flight;
      float along=clamp(t+(f-.5)*(.0036+.0081*seed),0.,flight);
      p=mix(launch,landing,along/flight);
      p+=vec2(cos(scale),sin(scale))*.017*age*age;
      y=-(speed*along+.5*g*along*along);
      vertical-=g*t;
      r=.00151+.00142*seed;
      alpha=alive(clock-t)*(.39+.51*smoothstep(.11,.67,age));
      light=2.8*age+seed;
    }else{
      float duration=.089+.181*seed;
      float s=fract((clock-flight)/duration+offset);
      float t=duration*s;
      vec2 delta=vec2(cos(scale),sin(scale))*(.036+.052*seed)*(1.-.18*guest);
      p=landing+delta*s;
      y=-height+.0038+.5*g*t*(duration-t);
      lateral=delta/duration;
      vertical=g*(duration*.5-t);
      p+=lateral*(f-.5)*.012;
      y+=vertical*(f-.5)*.012;
      r=.00184+.00159*seed;
      alpha=alive(clock-flight-t)*(1.-.65*s*s);
      light=seed+4.*s;
    }
  }
  vec3 dir=normalize(vec3(lateral.x,vertical,lateral.y));
  vec3 ux=normalize(cross(dir,vec3(0.,0.,1.))), uz=cross(dir,ux);
  vec3 normalSide=position.x*ux+position.z*uz;
  vec3 world=vec3(p.x,y,p.y)+normalSide*r*radius;
  world.y=clamp(world.y,-height+.0008,0.);
  float cap=kind>.5?(2.*f-1.)*.37:0.;
  nEye=normalMatrix*(normalSide+cap*dir);
  vec4 eye=modelViewMatrix*vec4(world,1.);
  sight=-eye.xyz;
  shine=.5+.5*sin(light*13.);
  gl_Position=projectionMatrix*eye;
}`;

const fragment=`
uniform float brightness;
varying vec3 nEye, sight;
varying float alpha, shine;
void main(){
  vec3 n=normalize(nEye),v=normalize(sight);
  float rim=pow(1.-abs(dot(v,n)),2.);
  float gleam=pow(max(dot(reflect(-v,n),normalize(vec3(-.64,.24,.73))),0.),8.);
  vec3 sky=mix(vec3(.18,.45,.57),vec3(.84,.976,1.),clamp(.16+.67*rim+.61*shine,0.,1.));
  vec3 film=sky+vec3(1.,.93,.81)*gleam*.95;
  gl_FragColor=vec4(film*brightness,alpha*(.53+.36*shine+.20*rim));
  #include <colorspace_fragment>
}`;

// A shallow film on the actual slats. Ripples radiate from several of
// the true jet endpoints. The runnel narrows on approach to the drain.
const filmVertex=`
uniform vec2 drain;
uniform float guest;
varying vec2 q;
void main(){
  q=position.xz;
  vec3 p=position;
  float approach=dot(q,normalize(drain));
  p.y-=(1.-guest)*.009*smoothstep(.276,.354,approach);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const filmFragment=`
varying vec2 q;
uniform float clock, stopAt, guest, brightness, reach;
uniform vec2 drain;
uniform vec2 strikes[8];
void main(){
  float wet=smoothstep(.41,.64,clock)*(1.-smoothstep(stopAt+.45,stopAt+1.09,clock));
  if(wet<.005)discard;
  float radial=length(q)+.009*sin(42.*q.x+clock*3.)*cos(32.*q.y-clock*4.);
  vec2 axis=normalize(drain);
  float along=dot(q,axis), crosswise=dot(q,vec2(-axis.y,axis.x));
  float run=clamp(along/length(drain),0.,1.);
  float mask=1.-smoothstep(reach*.71,reach,radial);
  if(guest>.5)mask*=1.-smoothstep(.139,.190,q.x);
  float channel=1.-smoothstep(.04,.11*(1.-.43*run),abs(crosswise+.011*sin(54.*along-clock*6.)));
  channel*=smoothstep(.0,.14,along)*(1.-smoothstep(length(drain)-.012,length(drain)+.012,along));
  float d=length(q-drain);
  vec2 delta=q-drain;
  float vortex=atan(delta.y,delta.x+.000001)+d*83.+clock*6.;
  float drainRings=(.5+.5*sin(3.*vortex))*(1.-smoothstep(.01,.09,d));
  channel=max(channel,.8*drainRings);
  float rings=0.;
  for(int i=0;i<8;i++){
    float k=float(i), distanceToJet=length(q-strikes[i]);
    float t=fract(clock*(2.04+.086*k)+k*.419);
    float wave=abs(distanceToJet-.111*t+.0016*sin(q.x*83.+clock*6.));
    float r=1.-smoothstep(.0009,.0035+fwidth(wave)*.6,wave);
    rings+=r*(1.-t);
  }
  float wash=sin(dot(q,vec2(61.,37.))+clock*4.)*.89+sin(q.x*53.-clock*6.);
  float foam=.5+.5*sin(105.*q.x+sin(83.*q.y+clock*7.)*2.8+clock*3.+wash);
  float caustic=.5+.5*sin(127.*q.y+3.*foam+clock*5.+wash*1.29);
  float sparkle=pow(foam*caustic,3.);
  float runRipple=pow(.5+.5*cos(173.*along-clock*18.+foam*2.),4.);
  float light=clamp(rings*.84+sparkle*.54+channel*runRipple*.44+drainRings*.37,0.,1.);
  float depth=max(mask,channel);
  vec3 colour=mix(vec3(.018,.15,.20),vec3(.74,.97,1.),clamp(.17+light,0.,1.));
  gl_FragColor=vec4(colour*brightness,wet*depth*(.35+.39*light));
  #include <colorspace_fragment>
}`;

function streams(T,jets,low){
  const g=new T.InstancedBufferGeometry(),pos=[],index=[],ring=low?5:6,steps=low?5:7;
  for(let j=0;j<=steps;j++)for(let k=0;k<ring;k++){
    const a=k*2*Math.PI/ring;pos.push(Math.cos(a),j/steps,Math.sin(a));
    if(j===steps)continue;
    const m=j*ring+k,n=j*ring+(k+1)%ring;
    index.push(m,n,m+ring,n,n+ring,m+ring);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);
  const nozzles=[],traces=[],parcels=[];
  const n=low?23:33,beads=low?10:16,bounce=low?2:4;
  for(let k=0;k<n;k++){
    const {x,z,tx,tz,v,t}=jets[k];
    for(let i=0;i<=beads+bounce;i++){
      nozzles.push(x,z,tx,tz);traces.push(v,t,0,0);
      const type=i===0?0:i<=beads?1:2;
      const phase=type===1?(i-1)/beads:(i-beads-1)/bounce;
      const seed=.5+.5*Math.sin(498*k+41.89*i);
      parcels.push(type,phase+.94*Math.sin(k*63.43)+.016*seed,seed,(k+i*13)*spin);
    }
  }
  for(const [key,values] of [['nozzle',nozzles],['trace',traces],['parcel',parcels]])
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),4));
  g.instanceCount=n*(1+beads+bounce);
  g.boundingSphere=new T.Sphere(new T.Vector3(0,-1.04,0),1.18);
  return g;
}

export function crearLluvia({T,E,room,drops,low,reduced,now}){
  const s=survey(room),jets=nozzles(room),height=s.top-s.floor;
  drops.position.y=s.top;drops.name='Water · '+room;
  const uniforms={
    clock:{value:0},stopAt:{value:1e6},height:{value:height},
    brightness:{value:1},guest:{value:+s.guest},reach:{value:s.depth},
    drain:{value:new T.Vector2(...s.drain)},
    strikes:{value:jets.slice(0,8).map(j=>new T.Vector2(j.tx,j.tz))}
  };
  const mesh=(geometry,vertexShader,fragmentShader,label,order)=>{
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
      transparent:true,depthWrite:false,toneMapped:false});
    const m=new T.Mesh(geometry,material);
    m.name=room+' · '+label;m.renderOrder=order;
    drops.add(m);return m;
  };
  const spray=streams(T,jets,low),full=spray.instanceCount;
  mesh(spray,vertex,fragment,'jets and splashes',3);
  const plate=new T.PlaneGeometry(s.guest?.76:2*s.depth,s.guest?.49:.80,12,28);
  plate.rotateX(-Math.PI/2);
  const film=mesh(plate,filmVertex,filmFragment,'ripples and drain',2);
  film.position.y=-height+.002;
  // Use head-relative shader positions on the offset guest mat, too.
  if(s.guest)plate.translate(-.096,0,0);
  let start=0,active=false;
  function update(){
    if(!drops.visible)return;
    if(reduced.matches&&!active){drops.visible=false;return}
    const age=reduced.matches?1.02:now()-start;
    if(age>uniforms.stopAt.value+1.09){drops.visible=false;return}
    uniforms.clock.value=age;
    const d=E.camera.position.distanceToSquared(drops.position);
    // Lower the number of entire streams at distance. Keep a nonempty
    // core on slower mobile GPUs without changing the physical footprint.
    spray.instanceCount=d>12.25?(low?12*13:17*21):full;
    film.visible=d<30.25;
    uniforms.brightness.value=.54+.46*Math.min(1,.58*E.estado.dia+.84*E.estado.lamp);
  }
  function set(on){
    active=on;
    if(on){
      start=now();drops.visible=true;
      uniforms.stopAt.value=1e6;
      uniforms.clock.value=reduced.matches?1.02:0;
      film.visible=true;
    }else{
      uniforms.stopAt.value=now()-start;
      if(reduced.matches)drops.visible=false;
    }
    update();
  }
  return {set,update};
}
