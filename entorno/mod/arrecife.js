// Bat Yam. A shallow limestone garden, drawn as a single
// additional mesh on the lagoon layer. No scene lights or texture downloads.
import { Malla, azar, giro, lin } from './comun.js';

const FLOOR = -9.63;
const TAU = Math.PI * 2;
const palette = (...swatches) => swatches.map(lin);
const limestone = palette('#655e58', '#847867', '#928671', '#65594b', '#797862');
const gorgonians = [
  palette('#6d1840', '#c62151', '#ff5067', '#ff987f'),
  palette('#51153e', '#982965', '#da4b82', '#ff9dc1'),
  palette('#9e351b', '#ec472f', '#ff8144', '#ffca78'),
];

// The turtle shares the reef draw call. Parts 3–6 use local coordinates:
// shell, skin, paired foreflippers and details that retain their own pigment.
function turtle(mesh, compact) {
  const n = compact ? 10 : 18;
  mesh.con(null);
  const shell = lin('#aa672f'), skin = lin('#999441'), plastron = lin('#ffdf8e');
  const ink = lin('#130e12'), ivory = lin('#ffefb5');
  function oval(center, radii, color, part, segments=n) {
    const [x,y,z] = center, [a,b,c] = radii;
    const bands = Math.ceil(segments*.6);
    let prev;
    for(let j=0;j<=bands;j++) {
      const row=[], phi=Math.PI*(j/bands-.5), h=Math.sin(phi), r=Math.cos(phi);
      for(let i=0;i<segments;i++) {
        const theta=TAU*i/segments, u=r*Math.cos(theta), v=r*Math.sin(theta);
        const length=Math.hypot(u/a,h/b,v/c);
        row.push(mesh.v(x+a*u,y+b*h,z+c*v,u/a/length,h/b/length,v/c/length,
          color,0,0,.76+.24*h,[0,part,0,0]));
      }
      if(prev) for(let i=0;i<segments;i++) {
        const k=(i+1)%segments;
        mesh.q(prev[i],row[i],row[k],prev[k]);
      }
      prev=row;
    }
  }
  oval([0,0,0],[.448,.159,.329],shell,3);
  oval([0,-.042,0],[.452,.039,.333],ivory,6);
  oval([.027,-.055,0],[.383,.081,.286],plastron,6);
  oval([.37,-.029,0],[.168,.071,.084],skin,4);
  oval([.522,.003,0],[.139,.106,.107],skin,4);
  oval([.563,-.047,0],[.106,.059,.093],plastron,6);
  for(const side of [-1,1]) {
    const s=side;
    oval([.57,.028,.092*s],[.033,.034,.021],ivory,6,9);
    oval([.573,.028,.101*s],[.026,.028,.018],ink,6,9);
    oval([.58,.036,.118*s],[.007,.007,.004],lin('#ffffff'),6,6);
    oval([.65,.021,.03*s],[.007,.008,.008],ink,6,6);
    mesh.tubo([[.571,-.037,.091*s],[.628,-.039,.062*s],[.667,-.034,0]],
      .003,4,ink,{m:[0,6,0,0]});
    // Sweep a thin foil along the curved leading edge. The first section
    // stays inside the shell while the outer sections rotate in the shader.
    const wing = [[.206,.161,.042],[.235,.297,.086],[.196,.415,.106],[.079,.532,.079],[-.038,.595,.031],[-.095,.617,.003]];
    let prev;
    for(const [x,z,r] of wing) {
      const row=[];
      for(let j=0;j<8;j++) {
        const a=TAU*j/8,u=Math.cos(a),v=Math.sin(a);
        row.push(mesh.v(x+r*u,-.052+.036*v*r/.106,z*s,.28*u,v,.14*s,
          u>.9 ? ivory : skin,0,0,1,[0,5,0,0]));
      }
      if(prev) for(let j=0;j<8;j++)mesh.q(prev[j],prev[(j+1)%8],row[(j+1)%8],row[j]);
      prev=row;
    }
    oval([-.344,-.068,.18*s],[.145,.03,.074],skin,4,10);
  }
  mesh.tubo([[-.341,-.056,0],[-.46,-.075,0],[-.521,-.063,.025]],[.058,.033,.002],7,skin,{m:[0,4,0,0]});
}

// Paint a one-channel contact map at build time. All clusters and the
// existing rocks use the same seabed coordinates, including behind the camera.
export function seabedOcclusion(T, compact, dispose) {
  const n = compact ? 128 : 384;
  const pixels = new Uint8Array(n * n);
  const texture = new T.DataTexture(pixels, n, n, T.RedFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  dispose.push(texture);
  function stamp(x, z, radius, strength = .86) {
    const u = ((x + 11) / 20 + .5) * n;
    const v = ((z + 122) / 20 + .5) * n;
    const r = Math.max(1.5, radius * 1.76 * n / 20);
    for (let j = Math.max(0, Math.floor(v-r)); j <= Math.min(n-1,v+r); j++) {
      for (let i = Math.max(0, Math.floor(u-r)); i <= Math.min(n-1,u+r); i++) {
        const d2 = ((i+.5-u)**2 + (j+.5-v)**2) / (r*r);
        if (d2 >= 1) continue;
        const t = j * n + i;
        pixels[t] = Math.max(pixels[t], Math.round(255 * strength * (1-d2)**2));
      }
    }
  }
  return { texture, stamp };
}

export function buildReef(T, compact, add, contact) {
  const reef = new Malla();
  const rng = azar(221226);
  const sides = compact ? 5 : 8;
  // The profile follows distorted rings so no two rock silhouettes match.
  function stone(x, z, radius, height) {
    const count = compact ? 8 : 13;
    const phase = rng() * TAU, hue = rng.de(limestone);
    reef.con(giro(phase, x, FLOOR, z));
    const rings = [[-.2,.86,.35], [.21,1,.61], [.76,.78,.88], [1,.40,1], [1.03,0,1]];
    let previous;
    for (const [y, span, occlusion] of rings) {
      const row = [];
      for (let i = 0; i < count; i++) {
        const a = TAU*i/count, c = Math.cos(a), s = Math.sin(a);
        const d = span * radius * (.97 + .14*Math.sin(3*a+phase) + rng.entre(-.08,.08));
        const rise = height * (y + (span ? rng.entre(-.076,.076) : 0));
        row.push(reef.v(d*c, rise, d*s, c*span, 1-span*.81, s*span, hue, 0, 0, occlusion));
      }
      if (previous) for (let i=0; i<count; i++) {
        const j = (i+1)%count;
        if (span) reef.q(previous[i], row[i], row[j], previous[j]);
        else reef.t(previous[i], row[i], previous[j]);
      }
      previous = row;
    }
    contact.stamp(x, z, radius);
  }

  // A fan grows from a short trunk into progressively thinner, irregular
  // forks. The material tracks height relative to the fixed attachment.
  function fan(x, y, z, size, yaw, colors) {
    reef.con(giro(yaw, x, y, z));
    const depth = compact ? 3 : 5;
    const tissue = [y, 1, 0, 0];
    function branch(p, angle, len, width, rank) {
      const bend = rng.entre(-.30,.30);
      const end = [p[0]+len*Math.sin(angle), p[1]+len*Math.cos(angle), p[2]+rng.entre(-.19,.19)*len];
      const mid = [p[0]+len*.53*Math.sin(angle+bend), p[1]+len*.53*Math.cos(angle+bend), (p[2]+end[2])*.5];
      const color = colors[Math.min(3, Math.floor(3.6*(depth-rank)/depth))];
      const tip = rank ? width*.79 : width*.22;
      reef.tubo([p,mid,end],[width,width*.9,tip], compact ? 3 : 5, color, {m:tissue});
      if (!rank) return;
      const spread = rng.entre(.25,.67);
      for (const sign of [-1,1]) {
        branch(end, angle*.77+sign*spread+rng.entre(-.15,.15),
          len*rng.entre(.69,.93), width*.74, rank-1);
      }
    }
    const origin = [0,.15*size,0];
    reef.tubo([[0,-.04,0],origin],[.054*size,.036*size],sides,colors[0],{m:tissue});
    for (const a of [-1.04,-.54,.03,.62,1.12]) {
      branch(origin, a, size*rng.entre(.23,.31)*(compact ? 1.18 : 1), size*.026, depth);
    }
  }

  // Cup sponges have a darker interior and a rolled lip rather than a cap.
  function cups(x, y, z, size, n, purple) {
    const color = purple ? lin('#ac62cb') : lin('#ffaf33');
    for (let j=0; j<n; j++) {
      const a = j*2.4, d = Math.sqrt(j)*size*.115;
      const h = size*rng.entre(.24,.61), r = size*rng.entre(.048,.095);
      reef.con(giro(-a, x+d*Math.cos(a), y, z+d*Math.sin(a)));
      const shape = [[0,.58,.31],[.32,.81,.65],[.88,1,1],[1,.99,1],[1.01,.72,.85],[.82,.69,.25],[.62,0,.035]];
      let prev;
      for (const [t,w,ao] of shape) {
        const row = [];
        for (let i=0; i<sides; i++) {
          const angle = i*TAU/sides, c=Math.cos(angle), s=Math.sin(angle);
          const radius = w*r*(1+.068*Math.cos(angle*3));
          row.push(reef.v(t*d*.62+c*radius, h*t+s*.15*radius, s*radius, c, .26, s,
            color, 0, 0, ao, [0,2,0,0]));
        }
        if (prev) for (let i=0; i<sides; i++) {
          const k=(i+1)%sides;
          reef.q(prev[i],row[i],row[k],prev[k]);
        }
        prev = row;
      }
    }
  }

  // Keep a channel between the foreground banks for the fish. The two
  // inner ledges remain in frame on a phone with the default portrait FOV.
  const sites = [
    [-13.74,-124.54,.93,1.07,.63,0],
    [-9.52,-124.34,.74,.74,-.52,1],
    [-11.90,-124.96,.47,.58,.16,2],
    [-9.73,-126.36,.61,.76,-.17,0],
    [-14.56,-127.22,.76,.94,.46,1],
    [-7.49,-126.77,.85,.87,-.63,2],
    [-15.13,-120.94,.81,.86,-.86,2],
    [-8.72,-119.26,.67,.79,.35,0],
  ];
  for (const [x,z,s,h,turn,kind] of sites) {
    stone(x,z,s,s*.63);
    fan(x,FLOOR+s*.49,z,h,turn,gorgonians[kind]);
    for (let j=0;j<5;j++) {
      const a = j*TAU/5+turn, r = s*rng.entre(.32,.57);
      const bx = x+.9*s*Math.cos(a), bz = z+.9*s*Math.sin(a);
      stone(bx,bz,r,r*.78);
      if (j<3) cups(bx,FLOOR+.49*r,bz,r*1.75,compact?4:7,j===1);
    }
    for (let j=0;j<(compact?6:16);j++) {
      const a = j*2.39996, d = s*rng.entre(1.2,1.97);
      const r = s*rng.entre(.053,.19);
      stone(x+d*Math.cos(a),z+d*Math.sin(a),r,r*rng.entre(.27,.75));
    }
  }
  turtle(reef, compact);
  const geometry = reef.geometria(T);
  geometry.deleteAttribute('aId');
  geometry.deleteAttribute('uv');
  const batch = add('Lagoon · Sea fan gardens',geometry, /* glsl */`
    attribute vec4 aColor, aMat;
    uniform float uTiempo;
    varying vec3 pointW, norm, tint, local;
    varying float kind;
    mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      pointW=position;
      local=position;
      norm=normal;
      kind=aMat.y;
      if (kind==1.) {
        float h = max(0.,pointW.y-aMat.x);
        pointW.xz += h*h*.041*vec2(sin(.86*uTiempo+position.z), cos(.65*uTiempo+position.x));
      }
      if(kind>=3.) {
        float phase=.185*uTiempo-.19;
        if(kind==5.) {
          float d=abs(position.z)-.16;
          float beat=.49*sin(2.24*uTiempo-1.53*d)-.13;
          pointW.y+=sin(beat)*d;
          pointW.z=sign(position.z)*(.16+cos(beat)*d);
          norm.yz=rot(-sign(position.z)*beat)*norm.yz;
        }
        mat2 bank=rot(.35+.086*sin(phase*2.));
        pointW.yz=bank*pointW.yz;
        norm.yz=bank*norm.yz;
        mat2 yaw=rot(-phase);
        pointW.xz=yaw*pointW.xz;
        norm.xz=yaw*norm.xz;
        pointW+=vec3(-10.98+1.26*sin(phase),-8.12+.046*sin(2.*phase),-125.53+1.26*cos(phase));
      }
      tint=aColor.rgb*aColor.rgb*aColor.a*aColor.a;
      gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);
    }`, /* glsl */`
    varying vec3 tint, norm, local;
    varying float kind;
    float plates(vec2 q){
      vec2 period=vec2(1.,1.73205);
      vec2 a=mod(q,period)-.5*period, b=mod(q+.5*period,period)-.5*period;
      vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
      return max(cell.x,dot(cell,vec2(.5,.866)));
    }
    void main(){
      vec3 N=normalize(norm);
      vec2 uv=pointW.xz+vec2(.38,.72)*pointW.y;
      vec3 grain=texture2D(uRuido,uv*1.33).rgb;
      float sun=max(0.,dot(N,normalize(uSolDir+vec3(0.,1.08,0.))));
      float textureLight=.55+.59*grain.b+.24*grain.r;
      vec3 pigment=tint*textureLight*(.53+.83*sun+.72*ripple(uv*.59));
      if(kind>.5 && kind<2.5) pigment+=tint*vec3(.56,.34,.3);
      if(kind>2.5){
        pigment=tint;
        if(kind<3.5){
          float plate=plates(local.xz*vec2(5.75,6.86)+vec2(.5,.866));
          float ridge=.5+.5*cos(plate*48.);
          pigment=mix(vec3(.56,.245,.045),vec3(.105,.048,.015),smoothstep(.09,.46,plate));
          pigment*=.72+.42*ridge;
          pigment=mix(pigment,vec3(.94,.58,.15),smoothstep(.443,.49,plate));
        } else if(kind<5.5) {
          float mask=plates((local.xz+local.y*vec2(.58,-.74))*19.);
          pigment=mix(tint*vec3(.55,.64,.46),vec3(.93,.73,.34),smoothstep(.32,.46,mask));
        }
        float edge=1.-abs(dot(N,normalize(cameraPosition-pointW)));
        pigment*=(.84+.69*sun+.49*ripple(uv*.6))*(.82+.33*grain.b);
        pigment+=vec3(.35,.56,.49)*pow(max(0.,edge),3.);
      }
      vec3 c=medium(pointW,pigment);
      if(kind>.5 && kind<2.5) c+=uNoche*tint*vec3(.14,.18,.23);
      gl_FragColor=vec4(c,1.);
    `, {side:T.DoubleSide});
  batch.userData.clusters = sites.length;
  batch.userData.compact = compact;
  batch.userData.turtles = 1;
  return batch;
}
