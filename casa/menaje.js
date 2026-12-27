import {hacerMenaje} from './vajilla.js'
import {selectorCocina} from './selector-cocina.js'

// All dimensions refer to the unscaled
// kitchen pack. A frame's local +Z points towards the person at the pull.
// No storage extends into the garage cut-out (z 2.81..3.91).
const PI=Math.PI
const zones={
 isla:{yaw:0,face:2.405,label:'Island',cam:[1.87,1.32,3.61],mira:[1.87,.55,2.29],fov:64},
 agua:{yaw:PI,face:3.96,label:'Sink',cam:[3.11,1.16,2.69],mira:[3.09,.55,4.12],fov:73},
 placa:{yaw:-PI/2,face:4.26,label:'Hob',cam:[2.99,1.22,2.26],mira:[4.26,.55,2.21],fov:65},
 torre:{yaw:0,face:1.45,label:'Tower',cam:[3.52,1.38,3.19],mira:[3.65,1.23,1.45],fov:75}
}
function catalogue(T){
 const units=[]
 // hinge +1 for the right jamb, -1 for the left, zero for telescopic guides.
 function unit(zone,id,title,x,w,b,t,hinge=0){
  const {yaw,face}=zones[zone],frame=new T.Group(),height=t-b,y=(b+t)/2
  frame.name='Kitchenware · '+title
  frame.position.set(...(zone==='placa'?[face,y,x]:[x,y,face]))
  frame.rotation.y=yaw;frame.updateMatrix()
  const world=(u,v,d)=>new T.Vector3(u,v,d).applyMatrix4(frame.matrix).toArray()
  units.push({id,title,zone,x,w,b,t,y,height,hinge,frame,world,stroke:zone==='isla'?.432:.40,
    open:false,phase:0,rigs:[],parts:[],active:false})
 }
 for(const [i,x] of [1.265,1.87,2.475].entries()){
   unit('isla',['cubiertos','te','reposteria'][i],['Cutlery','Tea cups','Baking'][i],x,.601,.531,.878)
   unit('isla',['platos','fuentes','ollas'][i],['Everyday dishes','Serving dishes','Iron pots'][i],x,.601,.102,.527)
 }
 unit('agua','manteles','Table linen',1.91,.496,.102,.873,-1)
 unit('agua','medidas','Measuring spoons',2.46,.596,.691,.873)
 unit('agua','desayuno','Ceramic bowls',2.46,.596,.412,.687)
 unit('agua','jarras','Jugs and mugs',2.46,.596,.102,.408)
 unit('agua','cepillos','Brushes and cloths',2.985,.446,.102,.873,1)
 unit('agua','cestos','Cleaning baskets',3.435,.446,.102,.873,-1)
 unit('agua','bandejas','Oven trays',3.96,.596,.102,.873)
 unit('placa','aceites','Oils and vinegars',1.70,.496,.102,.873,1)
 unit('placa','utensilios','Spatulas and whisks',2.381,.858,.691,.873)
 unit('placa','especias','Spices and mortar',2.381,.858,.412,.687)
 unit('placa','sartenes','Copper pans',2.381,.858,.102,.408)
 unit('torre','vajilla','China and teapot',3.43,.596,1.682,2.418,-1)
 unit('torre','moldes','Baking tins',3.43,.596,.102,.578)
 unit('torre','granos','Dry goods',3.995,.526,.102,1.398,1)
 unit('torre','cafe','Coffee and teas',3.995,.526,1.402,2.418,1)
 return units
}

// Only assign entire triangles. Keep the original quantised vertices, atlas,
// drawer handles, towel, brushed edges and the tea-shelf shader on the leaves.
// Dark front planes on the otherwise solid blocks sit behind this hardware.
function split(T,m,units,baked){
 const g=m.geometry,p=g.attributes.position,index=g.index
 if(!index||!p)return null
 const ids=new Int8Array(p.count),colors=g.attributes.tin?.array,material=g.attributes.nm?.array
 const local=new T.Vector3()
 for(let i=0;i<p.count;i++){
  local.fromBufferAttribute(p,i).applyMatrix4(m.matrix)
  const {x,y,z}=local
  if(y<-.001||y>2.423)continue
  const mi=material?.[i*4+3],r=colors?.[i*4],green=colors?.[i*4+1]
  if(baked&&mi===24&&r===27&&green===26){
    if(Math.abs(z-2.40)<.0007||Math.abs(z-3.97)<.0007||Math.abs(x-4.27)<.0007||Math.abs(z-1.443)<.0007)ids[i]=-1
    continue
  }
  if(baked && !(mi===25&&r===177 || mi===24&&(r===108||r===230) || mi===5&&r===255 || mi===8&&r===237))continue
  let zone
  if(x>.96&&x<2.78&&z>2.393&&z<2.442&&(baked||z>2.411))zone='isla'
  else if((!baked||r!==108)&&x>3.129&&x<4.261&&z>1.438&&z<1.49&&(baked||z>1.457))zone='torre'
  else if(baked&&x>1.66&&x<4.26&&z>3.905&&z<3.971)zone='agua'
  else if(baked&&x>4.221&&x<4.271&&z>1.45&&z<2.812)zone='placa'
  if(!zone)continue
  const axis=zone==='placa'?z:x
  for(let j=0;j<units.length;j++){
   const u=units[j]
   if(u.zone===zone&&y>=u.b-.0018&&y<=u.t+.0018&&Math.abs(axis-u.x)<u.w/2+.0018){ids[i]=j+1;break}
  }
 }
 const source=index.array,parts=new Map(),stationary=[],liners=[]
 for(let i=0;i<source.length;i+=3){
   const a=source[i],b=source[i+1],c=source[i+2],tag=ids[a]
   if(tag&&tag===ids[b]&&tag===ids[c]){
    if(tag===-1)liners.push(a,b,c)
    else{
      const u=units[tag-1]
      if(!parts.has(u))parts.set(u,[])
      parts.get(u).push(a,b,c)
    }
   }else stationary.push(a,b,c)
 }
 if(!parts.size || baked&&(parts.size!==units.length||!liners.length))return null
 const kept=new source.constructor(stationary)
 const original=source.slice()
 for(const [unit,list] of parts){
  unit.parts.push({m,list})
 }
 // Reuse the uploaded index buffer, including on rapid reversals. When
 // everything closes, restore its exact original contents and draw range.
 const before=g.drawRange.count
 return {parts,change(){
   if(!units.some(u=>u.active)){
    source.set(original);g.setDrawRange(0,before)
   }else{
    source.set(kept);let count=kept.length
    for(const [u,triangles] of parts)if(!u.active){source.set(triangles,count);count+=triangles.length}
    g.setDrawRange(0,count)
   }
   index.needsUpdate=true
 }}
}
function bindMovingPart(T,u,part){
 if(part.bound)return
 const {m,list}=part,base=m.geometry
 const frame=new T.Group(),pivot=new T.Group(),copy=new T.BufferGeometry()
 for(const [k,a] of Object.entries(base.attributes))copy.setAttribute(k,a)
 copy.setIndex(list);copy.boundingSphere=base.boundingSphere?.clone()||null
 const door=new T.Mesh(copy,m.material)
 door.name='Front · '+u.title
 frame.matrixAutoUpdate=false;door.matrixAutoUpdate=false
 const H=u.hinge*(u.w/2-.008)
 frame.matrix.copy(m.matrix).invert().multiply(u.frame.matrix)
 door.matrix.makeTranslation(-H,0,0).multiply(u.frame.matrix.clone().invert()).multiply(m.matrix)
 door.castShadow=m.castShadow;door.receiveShadow=m.receiveShadow
 pivot.position.x=H;pivot.add(door);frame.add(pivot);m.add(frame)
 u.rigs.push(pivot);part.bound=true
}
export function montarCajones(T,scene,kitchen,U,quality){
 const house=scene.getObjectByName('casa')
 if(!house)return
 const units=catalogue(T),records=[],builders=hacerMenaje(T,U,quality)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const batch=m=>m.userData.zona==='cocina'&&m.userData.clase==='casa'
 function add(m,baked){
   const entry=split(T,m,units,baked)
   if(!entry)return false
   records.push(entry)
   for(const u of entry.parts.keys())if(u.active){
    bindMovingPart(T,u,u.parts.at(-1));pose(u)
   }
   if(units.some(u=>u.active))entry.change()
   return true
 }
 const levels=house.children.filter(batch)
 if(!levels.length||!levels.every(m=>add(m,true)))return
 for(const m of kitchen.children)if(m.name==='Kitchen · solid'||m.name==='Kitchen · print')add(m,false)
 // Ultra streams the final mesh later, sometimes with a drawer already open.
 house.addEventListener('childadded',e=>{if(batch(e.child))add(e.child,true)})
 let api,app,ui,frame=0
 function pose(u){
   const a=u.phase*u.phase*(3-2*u.phase)
   for(const n of u.rigs){
     n.visible=u.active
     if(u.hinge)n.rotation.y=u.hinge*a*1.51
     else n.position.z=a*u.stroke
   }
   u.frame.visible=u.active
 }
 function tick(now){
   frame=0
   let more=false,changed=false
   for(const u of units){
    if(!u.active||u.phase===+u.open)continue
    const time=reduced.matches?1:Math.min(1,Math.max(0,(now-u.start)/u.duration))
    u.phase=u.from+(Number(u.open)-u.from)*time
    if(time===1){
     u.phase=Number(u.open)
     if(!u.open){u.active=false;changed=true}
    }else more=true
    pose(u)
   }
   if(changed)for(const r of records)r.change()
   if(more)frame=requestAnimationFrame(tick)
   else app.escena.renderer.shadowMap.needsUpdate=true
   app.refrescar()
 }
 function move(u,value){
  if(u.open===value)return
  u.open=value
  if(!u.active){
    if(!u.frame.parent){
      const moving=builders(u)
      if(moving)u.rigs.push(moving)
      kitchen.add(u.frame)
      for(const p of u.parts)bindMovingPart(T,u,p)
    }
    u.active=true
    for(const r of records)r.change()
  }
  u.start=performance.now();u.from=u.phase
  u.duration=Math.max(1,Math.abs(Number(value)-u.from)*(u.hinge?520:420))
  if(u.from===Number(value)&&!value){
    u.active=false;pose(u)
    for(const r of records)r.change()
  }
  cancelAnimationFrame(frame);tick(u.start);ui?.update()
 }
 function toggle(u){
   if(!u.open){
    // Adjacent drawers on the same rails cannot be inspected through each
    // other. Retract the upper one, keeping neighbours available side by side.
    for(const v of units)if(v!==u&&v.open&&(
     !u.hinge&&!v.hinge&&u.zone===v.zone&&v.x===u.x ||
     [u.id,v.id].includes('aceites')&&[u.id,v.id].includes('granos')
    ))move(v,false)
   }
   move(u,!u.open)
 }
 function place(cam,mira,fov,fovMovil){
   if(!app.paseo.activo)app.paseo.go('cocina')
   app.camara.poner({modo:'pie',fijo:true,cam,mira,fov,fovMovil})
   app.refrescar()
 }
 function mirar(zone){
   const d=zones[zone];if(!d)return
   place(d.cam,d.mira,d.fov,96)
 }
 function detail(u){
   if(!u.open)toggle(u)
   const h=u.height
   if(u.hinge){
     const range=Math.max(.87,h*1.09)
     place(u.world(-u.hinge*.09,.09,range),u.world(0,0,-.16),Math.max(39,2*Math.atan((h+.15)/(2*range))*180/PI),72)
   }else{
     place(u.world(.025,h/2+.58,.61),u.world(0,h/2-.075,.218),50,u.w>.69?104:90)
   }
 }
 function connect(){
   app=window.casa
   if(!app?.objetos?.registrar||app.escena.scene!==scene)return
   const camera=app.escena.camera
   for(const u of units){
    const {w,height:h,zone,world}=u
    const size=(a,b,d)=>zone==='placa'?[d,b,a]:[a,b,d]
    const front=()=>zone==='isla'?camera.position.z>2.39:zone==='agua'?camera.position.z<3.97:zone==='placa'?camera.position.x<4.28:camera.position.z>1.44
    const label=()=> (u.open?'Close · ':'Open · ')+u.title
    app.objetos.registrar('salon',world(0,0,.015),size(w-.004,h-.004,.052),label,()=>toggle(u),3.1,front)
    const door=u.hinge!==0
    const opened=()=>front()&&u.open&&u.phase>.53
    const pull=door?world(u.hinge*(w/2-.024),0,.49*w):world(0,0,u.stroke+.009)
    app.objetos.registrar('salon',pull,door?size(.074,h,w):size(w,h,.065),label,()=>toggle(u),3.2,opened)
    const target=world(0,door?0:h/2-.064,door?.055:u.stroke*.49)
    const inspecting=()=>camera.position.distanceToSquared(new T.Vector3(...target))<(door?2.4:.81)
    app.objetos.registrar('salon',target,door?size(w*.77,h*.91,.054):size(w*.95,.13,u.stroke*.80),
      ()=>inspecting()?label():'Look closer · '+u.title,()=>inspecting()?toggle(u):detail(u),3.1,opened)
   }
   api={mirar,inspeccionar(id){const u=units.find(u=>u.id===id);if(u)detail(u)},
    cerrar(){for(const u of units)if(u.open)move(u,false)},
    get estado(){return units.map(u=>({id:u.id,title:u.title,zone:u.zone,center:u.world(0,0,.015),open:u.open,phase:u.phase}))}}
   app.escena.menaje=api
   ui=selectorCocina(app,zones,api)
   const q=new URLSearchParams(location.search),key=q.get('detalle')
   if(q.get('paseo')==='cocina'&&Object.hasOwn(zones,key))mirar(key)
 }
 window.addEventListener('house-ready',connect,{once:true})
}
