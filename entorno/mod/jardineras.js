// Authored Strelitzia reginae, triangulated in Blender.
// Beds follow the existing house survey. All origins are inside an existing
// planter, avoiding walking clearances and the swimming pool.
import {Malla,lin} from './comun.js';
import {coast,reginae} from './strelitzia.js';

export const beds = [
  // x, soil height, z, scale, rotation, leaf spread across depth
  [[-3.405,.314,5.16,.747,1.17,.65],[-7.06,.506,7.06,.83,-.37,.74]],
  [[-8.22,.314,7.79,1.03,.51,.53],[-6.71,.314,7.77,.86,1.64,.53],
   [-5.26,.314,7.81,1.09,.91,.61],[-4.95,.314,7.83,.81,.17,.61],
   [-2.91,.314,7.81,.95,2.09,.57],[-1.5,.314,7.78,1.12,1.83,.54]],
  [[-8.94,-.087,8.45,.93,.86,.87],[-7.38,-.087,8.61,1.19,2.76,.9],
   [-6.94,-.087,8.54,.85,1.01,.76],[-5.81,-.087,8.48,1.28,-.63,.89],
   [-4.23,-.087,8.53,.92,-1.58,.76],[-2.55,-.087,8.38,1.06,.67,.9],
   [-1.96,-.087,8.56,.92,.82,.81]],
  [[1.65,-.087,8.48,1.04,1.95,.78],[2.89,-.087,8.56,1.14,-.16,.68],
   [3.28,-.087,8.55,.98,.18,.68],[4.7,-.087,8.47,.95,1.16,.72]],
];

export function botanicalMesh(T,[vertices,triangles]){
  const mesh = new Malla();
  for(let i=0;i<vertices.length;i+=11){
    const [x,y,z,nx,ny,nz,color,u,v,ao,skin]=vertices.slice(i,i+11);
    mesh.v(x/10000,y/10000,z/10000,nx/127,ny/127,nz/127,lin(color),u/127,v/255,ao/255,[.53,skin,0,-1]);
  }
  mesh.i=triangles;
  return mesh.geometria(T);
}

// The fence stands right behind the raised planter (surveyed z 7.62-7.98).
// Leaves keep 2 cm of clearance there for the wind.
const fences = [null,7.64,null,null];

// Depth is squeezed after the turn, so foliage follows the length of the bed
// whatever way the plant faces. Then the crown moves clear of the fence.
export function placement(T,geo,[x,y,z,s,a,d],back=null){
  const m=new T.Matrix4().makeScale(1,1,d)
    .multiply(new T.Matrix4().makeRotationY(a))
    .multiply(new T.Matrix4().makeScale(s,s,s));
  let push=0;
  if(back!==null){
    const p=geo.attributes.position,e=m.elements;let rear=Infinity;
    for(let i=0;i<p.count;i++)rear=Math.min(rear,e[2]*p.getX(i)+e[6]*p.getY(i)+e[10]*p.getZ(i));
    push=Math.max(0,back-z-rear);
  }
  return m.setPosition(x,y,z+push);
}
// Instancing per bed gives the renderer a small culling volume and one
// drawing command per visible bed. No CPU re-tessellation on camera motion.
export function cultivar({T,calidad,mat,grupo,tirar}){
  const low=calidad==='baja', high=calidad==='alta'||calidad==='ultra';
  const coarse=botanicalMesh(T,coast), detailed=low?null:botanicalMesh(T,reginae);
  tirar.push(coarse);
  if(detailed)tirar.push(detailed);
  let count=0;
  beds.forEach((bed,k)=>{
    const back=fences[k];
    const sites=low?bed.filter((_,i)=>!(i%2)):bed;
    count+=sites.length;
    const lod=new T.LOD();
    for(const [x,y,z] of sites)lod.position.add(new T.Vector3(x,y,z));
    lod.position.divideScalar(sites.length);
    lod.name='Bird of paradise · planter';
    const group=geo=>{
      const mesh=new T.InstancedMesh(geo,mat,sites.length);
      sites.forEach((site,i)=>{
        const m=placement(T,geo,site,back),e=m.elements;
        e[12]-=lod.position.x;e[13]-=lod.position.y;e[14]-=lod.position.z;
        mesh.setMatrixAt(i,m);
      });
      mesh.name=lod.name;
      mesh.receiveShadow=true;
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius+=.18; // wind
      tirar.push(mesh);
      return mesh;
    };
    if(detailed)lod.addLevel(group(detailed),0);
    lod.addLevel(group(coarse),low?0:high?13:7,.14);
    lod.addLevel(new T.Group(),low?18:42,.12);
    grupo.add(lod);
  });
  return count;
}

