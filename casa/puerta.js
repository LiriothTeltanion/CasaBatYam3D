/** Split only the moving triangles of the actual walnut door out of the house.
 * Reuse the original attributes and baked material, including the brass handles.
 * A new LOD can replace the facade while Ultra streams, so bind by mesh identity.
 */
export function crearPuerta(E) {
  const {T,casa,renderer}=E, root=new T.Group(), seen=new Set();
  root.name='Walnut door'; root.position.set(-.365,0,4.69); E.scene.add(root);
  let angle=0, level=null, count=0;
  function bind(){
    if(level===E.estado.ultra && seen.size)return;
    level=E.estado.ultra;
    for(const leaf of [...root.children]){
      if(leaf.userData.source.parent===casa)continue;
      root.remove(leaf);leaf.geometry.setIndex(null);leaf.geometry.attributes={};leaf.geometry.dispose();
    }
    count=0;
    for(const o of casa.children){
      if(o.userData.zona!=='edif'||o.userData.clase!=='casa'||seen.has(o.id))continue;
      seen.add(o.id);
      const g=o.geometry,a=g.attributes.position,h=g.index.array,sel=new Uint8Array(a.count);
      for(let i=0;i<a.count;i++){
        const x=o.position.x+o.scale.x*a.getX(i); if(x<-.379||x>.739)continue;
        const z=o.position.z+o.scale.z*a.getZ(i); if(z<4.581||z>4.799)continue;
        const y=o.position.y+o.scale.y*a.getY(i); if(y>.002&&y<2.454)sel[i]=1;
      }
      const part=[],rest=[];
      for(let j=0;j<h.length;j+=3){
        const dest=sel[h[j]]&&sel[h[j+1]]&&sel[h[j+2]]?part:rest;
        dest.push(h[j],h[j+1],h[j+2]);
      }
      if(!part.length)continue;
      const geom=new T.BufferGeometry();for(const [name,v] of Object.entries(g.attributes))geom.setAttribute(name,v);
      geom.setIndex(new T.BufferAttribute(new h.constructor(part),1));
      g.setIndex(new T.BufferAttribute(new h.constructor(rest),1));
      const m=new T.Mesh(geom,o.material);m.frustumCulled=false;m.name='Leaf and handles';m.position.copy(o.position).sub(root.position);
      m.scale.copy(o.scale);m.receiveShadow=m.castShadow=true;m.userData.source=o;root.add(m);
      count+=part.length/3;
    }
    renderer.shadowMap.needsUpdate=true;
  }
  return {
    update(open,dt,quiet){
      bind();const dest=open?Math.PI/2:0;if(angle===dest)return false;
      const step=quiet?2:dt*3.8;angle+=Math.sign(dest-angle)*Math.min(Math.abs(dest-angle),step);
      root.rotation.y=angle;root.updateMatrixWorld(true);
      if(angle===dest)renderer.shadowMap.needsUpdate=true;
      return true;
    },
    get abierta(){return angle>1.47&&root.children.length>0},
    get info(){return {triangulos:count,angulo:angle}}
  };
}

