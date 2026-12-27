// Bat Yam · Coastal rainfall stops at z = -10 m. A separate,
// finite curtain surrounds the house, leaving the sheltered rooms dry.
// Reuse the environment clock so motion reduction freezes all droplets.
import { azar } from './comun.js';

export function lluviaPatio({T,U,calidad,poner,tirar}){
  const r=azar(1612026);
  const count=calidad==='baja'?480:calidad==='media'?920:1840;
  const points=new Float32Array(6*count);
  for(let i=0;i<count;i++){
    const x=r(),y=r(),z=r();
    points.set([x,y,z,x,y+2,z],6*i);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(points,3));
  geom.boundingSphere=new T.Sphere(new T.Vector3(0,4,0),16.3);
  const mat=new T.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,
    vertexShader:/* glsl */`
      uniform vec4 uViento;
      uniform float uTiempo,uHumedad,uNoche;
      varying float alpha;
      void main(){
        float tip=step(1.,position.y);
        float seed=fract(13.37*position.x+219.7*position.z);
        float speed=5.9+seed*2.9+uHumedad;
        float duration=tip*(.010+.017*seed);
        vec2 wind=uViento.xy*min(5.4,uViento.w*.139);
        vec2 span=vec2(22.,19.8);
        // Use the leading endpoint for both ends. A wrap on either axis
        // would otherwise create a long diagonal across the whole plot.
        vec2 head=mod(position.xz*span+wind*uTiempo,span)-span*.5;
        float top=mod((position.y-2.*tip)*10.-uTiempo*speed,10.);
        vec3 p=vec3(head.x+duration*wind.x,top-duration*speed,head.y+duration*wind.y);
        bool indoors=head.x> -7.56 && head.x<9.61 && head.y> -5.43 && head.y<4.89;
        bool canopy=head.x> -3.65 && head.x<1.86 && head.y>4.8 && head.y<7.5 && top<3.11;
        float edge=smoothstep(.23,.52,min(min(11.-abs(head.x),9.9-abs(head.y)),top));
        float fade=1.-smoothstep(12.,25.,distance(cameraPosition,p));
        alpha=(indoors||canopy)?0.:edge*fade*(.08+.14*uHumedad)*(.68+.42*seed)*(1.-.84*tip)*(1.-.37*uNoche);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      varying float alpha;
      void main(){gl_FragColor=vec4(.77,.89,1.,alpha);}
    `
  });
  const drops=new T.LineSegments(geom,mat);
  drops.name='Rain · garden and pool';
  drops.onBeforeRender=()=>{
    const amount=U.uHumedad.value;
    geom.setDrawRange(0,amount>.01?2*Math.ceil(count*Math.sqrt(amount)):0);
  };
  poner(drops);
  tirar.push(mat);
}
