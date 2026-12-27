// Paseo a pie · continuous controls over the same camera as the guided views.
import { crearEnlaces,enEscalera,accesoTejado,nivelEscalera,enPaso } from './enlaces.js';
import { crearMando } from './mando.js';
import { Suelo } from './camara.js';
import { crearPuerta } from './puerta.js';
import { crearPlano } from './plano.js';
import { altura, orilla } from '../entorno/mod/terreno.js';
import { destinations,suiteAt,inJasmine } from './suites.js';
import { destinosBarrio, muelle, nivelMuelle, zonaParque, pasoParque, nivelParque } from './recorrido.js';
import {insideSealed} from './private-room.js';
import {upperZone,upperCell,upstairs} from './planta.js';
const mainPlaces={
 exterior:['Street',.44,10.87,.38,6.2],
 door:['Entrance',.32,6.10,.16,4.1],
 garden:['Garden',-3.02,6.61,-5.17,5.79],
 living:['Living room',-2.85,2.63,-5.65,-1.205],
 comedor:['Dining room',-1.94,3.26,-.68,1.01],
 cocina:['Kitchen',-.4,3.1,3.43,1.45],
 bedrooms:['Bedroom',-.75,-1.75,-1.42,-4.6],
 norte:['Office',2.28,-1.79,3.03,-4.13],
 ...destinations,
 bano:['Guest bathroom',3.225,-.257,4.71,-.766],
 garage:['Garage',8.1,6.6,6.5,.6],
 patio:['Sea patio',-.26,-6.1,-.48,-14],
 paso:['To the garage',3.31,3.36,5.72,3.36],
 pasoAlto:['Door to the stairs',3.25,-4.23,6.15,-4.89],
 escalera:['Stairs to the terrace',5.77,-5.10,8.5,-5.10],
 azotea:['Terrace',6.97,2.25,6.6,-1.5,'azotea'],
 ...upstairs,
 mar:['Promenade',-1,-26,-6,-39,'playa'],
 stairs:['Stairs',-22,-30,-22,-46,'playa'],
 arena:['Beach',-21,-49,-20,-73,'playa'],
 orilla:['Shore',-8,-90,-15,-110,'playa']
};
const cap=(v,a,b)=>Math.max(a,Math.min(v,b));
const $=id=>document.getElementById(id);
const dist=(a,b,x,z)=>Math.hypot(a-x,b-z);
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angle=(x,z,tx,tz)=>Math.atan2(x-tx,z-tz);
const keyset=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','KeyL','KeyM','KeyR','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','PageUp','PageDown','Home','ShiftLeft','ShiftRight']);

export async function crearPaseo({E,cam,canvas,quieto,avisar,redraw,objetos,vista,volver}) {
 const barrioDisponible=!E.entorno()?.sustituto;
 const places=barrioDisponible?{...mainPlaces,...destinosBarrio}:mainPlaces;
 const bits=await fetch('./casa/datos/paseo.json').then(r=>{if(!r.ok)throw new Error('The walking map is not available');return r.json()});
 const suelo=new Suelo(bits),door=crearPuerta(E),c=cam.c,keys=new Set(),root=document.documentElement;
 const enlaces=crearEnlaces(E,suelo);
 const joy={pointer:null,x:0,z:0},look=new Map(),padButtons=new Set(),hint=$('guia');
 let padIndex=0,pins=false,enabled=false,mode='casa',start='door',path=[],drag=null,block=0,nowhere=0,action='',nextScan=0,toastTimer,lockExit=0;
 const current=()=>c.pos;
 const thresholds={exterior:'exterior',interior:'living',plantaAlta:'salaAlta',garden:'garden',mar:'mar',azotea:'azotea'};
 function zone(x,z){
  if(mode==='azotea')return upperZone(x,z);
  if(mode==='parque')return zonaParque(x,z);
  if(barrioDisponible&&mode==='playa'&&muelle(x,z))return z<-126?'cielo':'marina';
  if(mode==='playa')return z<orilla(x)+10?'orilla':z<-43?'arena':z<-31||Math.abs(x+22)<1.8&&z<-29?'stairs':'mar';
  if(enPaso(x,z))return 'paso';
  if(enEscalera(x,z))return 'escalera';
  if(z>9.35)return 'exterior';
  if(x>5.1&&z>-3.54)return 'garage';
  if(x>3.19&&x<=5.25&&z> -4.97&&z< -4.022)return 'pasoAlto';
  if(x> -2.35&&x<-.71&&z>-.83&&z<3.66)return 'comedor';
  if(inJasmine(x,z))return 'jazmin';
  const suite=suiteAt(x,z);if(suite)return suite.id;
  if(z< -5.36)return 'patio';
  if(z>4.69)return x<-.62?'garden':'door';
  if(z< -1.35)return x<-3.19?'living':x<.91?'bedrooms':'norte';
  if(x>2.82&&z<.84)return 'bano';
  return x>-.71&&z<3.65?'cocina':'living';
 }
 const locate=()=>{
   const {x,z}=current(),id=zone(x,z);
   return {x,z,yaw:c.yaw,mode,id,label:places[id][0],path};
 };
 locate.orilla=orilla;
 // The upper bitmap is independent of the ground directly beneath it.
 const alto=new Suelo({x0:-7.60,z0:-5.60,nx:215,nz:135,g:.08,bits:''});
 for(let i=0;i<alto.m.length;i++)alto.m[i]=+upperCell(...alto.centro(i));
 alto.holgura();
 const map=crearPlano({suelo,alto,places,locate,go,route,walkFloors}),mando=crearMando();
 let suspended=false,discardButtons=false,wasConnected=false;
 // Collision in metres. Ground cells are the connected component of the baked house
 // expanded around furniture, with an articulated front opening and a ramp to the street.
 function allowed(x,z){
   if(!Number.isFinite(x+z))return false;
   if(mode==='azotea'){
    if(accesoTejado(x,z))return true;
    return upperCell(x,z);
   }
   if(mode==='playa'){
    if(barrioDisponible&&muelle(x,z))return true;
    if(x< -43||x>15||z> -24.1||z<orilla(x)+1.1)return false;
    if(z< -30.84&&z> -43.85&&Math.abs(x+22)>1.30)return false;
    // Only the stairs cross the retaining wall. Keep clear of bench seats along the promenade.
    if(z> -30&&z<-28.67&&streetFurniture.some(q=>Math.abs(q-x)<1.26))return false;
    return true;
   }
   if(mode==='parque'){
     if(indexedGroup!==E.entorno()?.grupo?.children.at(-1))benches();
     return pasoParque(x,z,trees);
   }
   if(insideSealed(x,z,.12))return false;
   if(E.garaje?.bloquea?.(x,z))return false;
   if(enlaces.bloqueado(x,z))return false;
   if(enPaso(x,z)&&!enlaces.abierta)return false;
   const gate=x>-.40&&x<.76&&Math.abs(z-4.69)<.23;
   return (!gate||door.abierta)&&suelo.libre(x,z);
 }
 const streetFurniture=[],trees=[];
 let indexedGroup=null;
 function benches(){
   indexedGroup=E.entorno()?.grupo?.children.at(-1);
   streetFurniture.length=trees.length=0;const T=E.T,p=new T.Matrix4();
   E.entorno()?.grupo?.traverse(o=>{
     if(!o.isInstancedMesh)return;
     if(/ficus|tipu|olivo|algarrobo|datileras|wash|cipres/i.test(o.name))for(let k=0;k<o.count;k++){
       o.getMatrixAt(k,p);const a=p.elements[12],b=p.elements[14];if(Math.abs(a)<27&&b>23&&b<68)trees.push([a,b]);
     }
     if(o.name!=='bancos')return;
     for(let k=0;k<o.count;k++){o.getMatrixAt(k,p);if(Math.abs(p.elements[14]+29.3)<.7)streetFurniture.push(p.elements[12])}
   });
 }
 function height(x,z){
   if(mode==='azotea')return 4.53;
   if(mode==='parque')return 1.58+nivelParque(x,z);
   if(barrioDisponible&&mode==='playa'&&muelle(x,z))return 1.58+nivelMuelle(z);
   if(mode==='playa'){
     if(z> -43.1&&z< -31.7)return 1.58-.46-5.12*((-31.7-z)/11.4);
     return 1.58+altura(x,z);
   }
   if(x>=4.91&&x<=5.25&&z< -4&&z> -5.1)return 1.58-.04*(x-4.91)/.34;
   if(enEscalera(x,z))return 1.58+nivelEscalera(x,z);
   if(suiteAt(x,z))return 1.58;
   if(z>9.4)return 1.12;
   if(x>5.14&&z>4.5)return 1.58-.42*cap((z-4.5)/4.9,0,1);
   if(z>8.12)return 1.54-.42*cap((z-8.12)/1.26,0,1);
   return z>4.8||z< -5.4?1.54:1.58;
 }
 function halt(){
   keys.clear();look.clear();joy.pointer=null;joy.x=joy.z=0;
   $('movimiento').firstElementChild.style.transform='';path=[];block=0;
 }
 function target(k){
   const [label,px,pz,lookX,tz,level]=places[k];mode=level||'casa';let x=px,z=pz,tx=lookX;
   if(k==='mercado'&&innerWidth<600){x=-1;tx=.8}
   if(mode==='casa'&&!suelo.libre(x,z)){const i=suelo.cerca(x,z);if(i>=0)[x,z]=suelo.centro(i)}
   return {nombre:label,modo:'pie',fijo:true,cam:[x,height(x,z),z],mira:[tx,height(x,z)-(k==='cielo'?-7:k==='mercado'?-.15:k==='garden'?1.69:k==='comedor'?.77:k==='cocina'?.66:k==='stairs'?5.7:.46),tz],fov:k==='bano'?77:upstairs[k]?65:destinations[k]?78:k==='norte'?76:69,fovMovil:k==='bano'?95:upstairs[k]?88:destinations[k]?96:k==='norte'?84:78,
     miraMovil:k==='norte'?[2.09,1.08,-4.36]:undefined};
 }
 function go(k){
   if(!Object.hasOwn(places,k))return;
   if(!enabled){start=k;enter(k);return}
   if(k in destinosBarrio)benches();
   start=k;halt();cam.saltar();cam.poner(target(k));c.pit=cap(c.pit,-.73,k==='cielo'?1.2:.1);
   door.update(mode==='casa'&&dist(c.pos.x,c.pos.z,.18,4.69)<1.68,.1,true);
   if(enlaces.update(mode==='casa'?c.pos:null,.1,true))E.detalle(E.camera.position,E.sala());
   cam.pintar();canvas.focus({preventScroll:true});map.draw(true);scan();nextScan=0;redraw();
   hint.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>hint.hidden=true,6200);
 }
 function enter(k){
   if(enabled)return;
   $('panel').hidden=true;$('abrir').setAttribute('aria-expanded','false');
   cam.saltar();root.classList.add('andando');enabled=true;E.estado.aPie=true;btn.setAttribute('aria-pressed','true');
   btn.setAttribute('aria-label','Back to the views');btn.lastElementChild.textContent='Views';$('paseando').hidden=false;
   benches(); go(k||thresholds[vista()]||vista());
 }
 function leave(restore=true){
   if(!enabled)return;
   if(new URL(location.href).searchParams.has('paseo')){
     const url=new URL(location.href);url.searchParams.delete('paseo');history.replaceState(null,'',url);
   }
   enabled=false;E.estado.aPie=false;halt();unlock();if(map.dialog.open)map.dialog.close();clearTimeout(toastTimer);
   btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','Walk through the house');
   btn.lastElementChild.textContent='Walk';root.classList.remove('andando');$('paseando').hidden=true;
   $('mensaje').hidden=true;door.update(false,.1,true);enlaces.update(null,.1,true);action='';$('accion').hidden=true;
   if(restore)volver();canvas.focus({preventScroll:true});redraw();
 }
 const btn=$('caminar');btn.onclick=()=>enabled?leave():enter();
 function route(x,z){
   if(mode!=='casa'&&mode!=='azotea')return false;
   const grid=mode==='azotea'?alto:suelo;
   const i=grid.cerca(x,z); if(i<0)return false;
   const [a,b]=grid.centro(i);
   if(dist(a,b,x,z)>.64)return false;
   const points=grid.ruta(c.pos.x,c.pos.z,a,b);
   if(!points||points.length<2)return false;
   path=points.slice(1);nowhere=0;hint.hidden=true;avisar('On the way · Move to cancel');return true;
 }
 function stride(dx,dz){
   const p=c.pos,ox=p.x,oz=p.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));
   for(let j=0;j<n;j++){
     const a=p.x+dx/n,b=p.z+dz/n;
     if(allowed(a,b)){p.x=a;p.z=b}
     else if(allowed(a,p.z))p.x=a;
     else if(allowed(p.x,b))p.z=b;
     else break;
     if(accesoTejado(p.x,p.z)){
       if(mode==='casa'&&p.z> -3.17){mode='azotea';avisar('Terrace · Second floor')}
       else if(mode==='azotea'&&p.z< -3.24){mode='casa';avisar('Stairs to the patio')}
     }
   }
   p.y=height(p.x,p.z);
   return dist(ox,oz,p.x,p.z);
 }
 function travel(dt){
   if(!path.length)return false;
   const [x,z]=path[0],d=dist(c.pos.x,c.pos.z,x,z);
   // Only a requested crossing may unlatch the garden door. Manual
   // movement, an adjacent room or walking past the gate never opens it.
   if(mode==='casa'&&inJasmine(c.pos.x,c.pos.z)!==inJasmine(...path.at(-1)))
     E.jazmin.approach(c.pos);
   if(d<.055){path.shift();if(!path.length)avisar('You have arrived');return true}
   const a=angle(c.pos.x,c.pos.z,x,z);
   // On the last landing, turn the view toward the door or the patio. The
   // walking vector remains on the safe centreline. Manual movement cancels it.
   const last=path.length===1&&d<.77;
   const view=last&&path[0].look!=null ? path[0].look : last&&path[0]===flight.at(-1) ? 1.48 : last&&path[0]===flight[0] ? .28 : a;
   c.yaw+=norm(view-c.yaw)*(1-Math.exp(-dt*9));c.pit+=(-.13-c.pit)*(1-Math.exp(-dt*4));
   const delta=Math.min(d,dt*1.75),moved=stride(-Math.sin(a)*delta,-Math.cos(a)*delta);
   nowhere=moved<.0002?nowhere+dt:0;
   if(nowhere>1.15){path=[];avisar('Narrow passage · Choose another point on the plan')}
   return true;
 }
 function turn(dx,dy){
   c.yaw=norm(c.yaw+dx);c.pit=cap(c.pit+dy,-1.35,1.33);nextScan=0;
 }
 // Optional guided traversal uses exactly the same collision checks and
 // continuous camera elevation as free movement. Any movement cancels it.
 const flight=[[5.77,-5.08],[8.27,-5.08],[8.27,-4.02],[5.86,-4.02],[5.86,-2.66],[6.81,-2.66]];
 // Each end is planned on its own floor. The two plans
 // meet at the centre of the landing via the original measured stair runs.
 // Walk every segment through stride(), exactly like the joystick and WASD.
 function walkFloors(){
   if(mode!=='casa'&&mode!=='azotea')return false;
   const up=mode==='casa',here=[c.pos.x,c.pos.z],doorway=[3.96,-4.59];
   const kitchen=places.cocina.slice(1,3),mirador=places.salaAlta.slice(1,3);
   const bottom=flight[0],top=flight.at(-2);
   const lower=up?suelo.ruta(...here,...bottom):suelo.ruta(...bottom,...kitchen);
   const upper=up?alto.ruta(...top,...mirador):alto.ruta(...here,...top);
   if(!lower?.length||!upper?.length)return false;
   // Extra approach point prevents grazing a narrow office jamb if the
   // short route from the library starts right beside the opening.
   if(up&&zone(...here)==='pasoAlto'&&here[0]<3.89&&suelo.recta(here,doorway))
     lower.splice(1,lower.length-1,doorway,[5.22,-4.76],bottom);
   const bridge=flight.slice(1,-2);
   path=up?[...lower.slice(1),...bridge,top,...upper.slice(1)]:
           [...upper.slice(1),...bridge.reverse(),bottom,...lower.slice(1)];
   // Copy the last waypoint so no floor plan shares a look direction.
   path[path.length-1]=Object.assign([...path.at(-1)],{look:up?.30:-1.2});
   nowhere=0;hint.hidden=true;
   avisar(up?'To the lounge through the office':'To the kitchen by the stairs');
   return true;
 }
 function follow(link){
   if(link[1]==='jasmineRoute'){
     const outside=inJasmine(c.pos.x,c.pos.z);
     if(route(...(outside?[-5.94,-5.99]:destinations.jazmin.slice(1,3))))
       path.at(-1).look=outside?.27:0;
     return;
   }
   if(link[1]==='walkFloors'){walkFloors();return}
   if(link[1]==='enterUpper'){
     if(route(1.67,.68))path.at(-1).look=.30;
     return;
   }
   if(link[1]==='down'){
     const points=alto.ruta(c.pos.x,c.pos.z,5.86,-2.66);
     if(!points?.length)return;
     path=[...points.slice(1),...flight.slice(0,-2).reverse()];nowhere=0;hint.hidden=true;return;
   }
   if(link[1]!=='up'){go(link[1]);avisar(places[link[1]][0]);return}
   path=flight.slice();
   nowhere=0;hint.hidden=true;avisar('On the way · Move to cancel');
 }
 function gateway(){
   const {x,z}=c.pos;
   if(!path.length&&mode==='casa'){
     if(inJasmine(x,z))return ['Walk back to the bathroom','jasmineRoute'];
     if(suiteAt(x,z)?.id==='bathGarden')return ['Walk out to the patio','jasmineRoute'];
   }
   if(!path.length&&mode==='casa'&&zone(x,z)==='pasoAlto')return ['Walk up to the lounge','walkFloors'];
   if(!path.length&&mode==='azotea'&&x>3.05&&x<5.03&&Math.abs(z+2.68)<.73)return ['Walk down to the kitchen','walkFloors'];
   if(!path.length&&mode==='casa'&&x>5.35&&x<6.15&&z> -5.72&&z< -4.71)return ['Go up the stairs','up'];
   if(!path.length&&mode==='azotea'&&z< -2.44&&x>=6.22&&x<7.45)return ['Enter the upstairs lounge','enterUpper'];
   if(!path.length&&mode==='azotea'&&z< -2.44&&x>5.28&&x<6.22)return ['Go down the stairs','down'];
   if(mode==='azotea'&&x>5.3&&z>1.85)return ['Down to the garage','garage'];
   if(mode==='playa'&&z>-27.5&&Math.abs(x)<4)return ['Back to the patio','patio'];
   if(mode==='parque'&&z<22.9)return ['Back to the house street','exterior'];
   if(mode==='parque'&&z>65.7&&z<69.6&&Math.abs(x-.3)<1.15)return ['Enter Pri Hadar','fruteria'];
   if(mode==='parque'&&z>65.7&&z<69.6&&Math.abs(x+7.3)<1.15)return ['Enter the Sea Grocery','makolet'];
   if(barrioDisponible&&mode==='casa'&&z>10.08)return ['Cross to the park','parque'];
   if(mode!=='casa')return null;
   if(x>7.30&&z>4.86&&z<7.35)return ['Up to the terrace','azotea'];
   if(z< -5.92&&Math.abs(x)<1.65&&!suiteAt(x,z))return ['Go to the promenade','mar'];
   return null;
 }
 const pointButtons=[];
 function showHints(){
   pins=!pins;$('ayuda-objetos').setAttribute('aria-pressed',String(pins));
   nextScan=0;
   if(pins)avisar('Tap an amber dot to use the object');
 }
 $('ayuda-objetos').onclick=showHints;
 function hints(){
   const choices=pins&&!document.pointerLockElement?(objetos.pistas?.()||[]):[];
   if(pins&&!document.pointerLockElement&&mode==='casa'){
     const point=E.jazmin.hint(canvas);
     if(point)choices.unshift(point);
   }
   const points=[];
   for(const item of choices) {
     const {x,y,texto}=item;
     if(x<21||x>innerWidth-21||y<21||y>innerHeight-21||!texto||points.some(p=>dist(p.x,p.y,x,y)<37))continue;
     if(x<180&&y<236||y<87&&x>innerWidth-220||y>innerHeight-102)continue;
     points.push(item);
   }
   for(let i=0;i<Math.max(points.length,pointButtons.length);i++){
     let button=pointButtons[i];
     if(!button){
       button=document.createElement('button');button.type='button';$('puntos').append(button);pointButtons.push(button);
       button.onclick=()=>use(button.px,button.py);
     }
     const p=points[i];button.style.display=p?'grid':'none';if(!p)continue;
     button.px=p.x;button.py=p.y;button.style.left=Math.round(p.x)+'px';button.style.top=Math.round(p.y)+'px';
     if(button.getAttribute('aria-label')!==p.texto)button.setAttribute('aria-label',p.texto);
   }
 }
 function scan(){
   const link=gateway();const object=(mode==='casa'&&E.jazmin.pick(canvas))||objetos.objetivo();
   const next=object||link?.[0]||'';
   const cross=$('pasaje');
   cross.hidden=!link||!object;
   if(link&&object&&cross.textContent!==link[0])cross.textContent=link[0];
   hints();
   if(next!==action){
     action=next;$('accion').hidden=!action;$('accion').lastElementChild.textContent=next;
     $('objetivo').classList.toggle('activo',!!action);
   }
 }
 function use(x,y){
   if(map.dialog.open||!$('panel').hidden)return;
   if(enabled&&mode==='casa'&&E.jazmin.pick(canvas,x,y)){
     path=[];avisar(E.jazmin.toggle(c.pos));nextScan=0;redraw();return;
   }
   if(objetos.interactuar(x,y)){nextScan=0;redraw();return}
   const link=enabled&&gateway();
   if(link&&x==null)follow(link);
   else if(x==null)avisar('Get closer to the object and aim at the centre');
 }
 function unlock(){if(document.pointerLockElement===canvas)document.exitPointerLock()}
 function lock(){
   if(document.pointerLockElement===canvas){unlock();return}
   if(!canvas.requestPointerLock){avisar('Drag to look');return}
   try{canvas.requestPointerLock()?.catch(()=>avisar('Drag to look'))}catch{avisar('Drag to look')}
 }
 document.addEventListener('pointerlockchange',()=>{
   const locked=document.pointerLockElement===canvas;
   $('raton').setAttribute('aria-pressed',String(locked));$('raton').textContent=locked?'Esc · Release mouse':'Look with the mouse';
   if(!locked)lockExit=performance.now();look.clear();
 });
 function openMap(){
   unlock();halt();mando.rearm();map.toggle();
   if(map.dialog.open){
     const buttons=Array.from($('destinos').children);
     padIndex=Math.max(0,buttons.findIndex(b=>b.dataset.lugar===locate().id));
   }
 }
 $('pasaje').onclick=()=>{const link=gateway();if(link)follow(link)};
 $('mapa-boton').onclick=openMap;$('accion').onclick=()=>use();$('raton').onclick=lock;
 $('regresar').onclick=()=>go(start);map.dialog.addEventListener('close',()=>{
   if(map.dialog.open)return;
   mando.show(false,false);mando.rearm();
   if(enabled)canvas.focus({preventScroll:true});
 });
 $('abrir').addEventListener('click',()=>{if(enabled){halt();unlock();mando.rearm()}});
 const movement=$('movimiento');
 function stick(e){
   const r=movement.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
   const v=Math.max(Math.hypot(x,z),r.width*.32);
   joy.x=x/v;joy.z=z/v;
   movement.firstElementChild.style.transform='translate('+joy.x*r.width*.32+'px,'+joy.z*r.width*.32+'px)';
 }
 movement.addEventListener('pointerdown',e=>{if(joy.pointer!==null)return;e.preventDefault();movement.setPointerCapture(e.pointerId);joy.pointer=e.pointerId;path=[];stick(e)});
 movement.addEventListener('pointermove',e=>{if(joy.pointer===e.pointerId)stick(e)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])movement.addEventListener(ev,e=>{if(joy.pointer!==e.pointerId)return;joy.pointer=null;joy.x=joy.z=0;movement.firstElementChild.style.transform=''});
 // Capture before the original camera's orbit handlers. A tap activates the exact touched object.
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   drag={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,moved:false};
   if(!enabled)return;
   e.stopImmediatePropagation();canvas.focus({preventScroll:true});if(!$('panel').hidden)$('abrir').click();
   if(document.pointerLockElement!==canvas)canvas.setPointerCapture(e.pointerId);
   look.set(e.pointerId,[e.clientX,e.clientY]);
 },true);
 canvas.addEventListener('pointermove',e=>{
   if(drag&&dist(e.clientX,e.clientY,drag.x,drag.y)>6)drag.moved=true;
   if(!enabled)return;e.stopImmediatePropagation();if(suspended)return;
   const a=look.get(e.pointerId);
   if(document.pointerLockElement===canvas){turn(-e.movementX*.0024,-e.movementY*.0024);cam.pintar();return}
   if(!a)return;const scale=e.pointerType==='touch'?.0056:.0032;
   turn((e.clientX-a[0])*scale,(e.clientY-a[1])*scale);a[0]=e.clientX;a[1]=e.clientY;cam.pintar();
 },true);
 function up(e){
   look.delete(e.pointerId);
   if(enabled)e.stopImmediatePropagation();
   if(e.type==='pointerup'&&drag?.id===e.pointerId&&!drag.moved&&performance.now()-drag.t<480){
     if(document.pointerLockElement===canvas)use();else use(e.clientX,e.clientY);
   }
   drag=null;
 }
 for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,up,true);
 canvas.addEventListener('wheel',e=>{
   if(!enabled)return;e.preventDefault();e.stopImmediatePropagation();
   c.fov=cap(c.fov+Math.sign(e.deltaY)*3,45,85);cam.pintar();
 },{capture:true,passive:false});
 addEventListener('keydown',e=>{
   if(suspended||e.altKey||e.ctrlKey||e.metaKey)return;
   if(map.dialog.open&&e.code==='Escape'&&mando.testing){e.preventDefault();mando.show(false);return}
   if(e.target.matches?.('select,input,textarea,[contenteditable]'))return;
   if(map.dialog.open){if(e.code==='KeyM'&&!e.repeat)map.dialog.close();return}
   if(!$('panel').hidden)return;
   const k=e.code;
   if(k==='KeyP'){e.preventDefault();if(!e.repeat)btn.click();return}
   if(!enabled)return;
   if(k==='Escape'){if(document.pointerLockElement===canvas)unlock();else if(performance.now()-lockExit>350)leave();return}
   if(!keyset.has(k))return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
   if(k==='KeyM')openMap();
   else if(k==='KeyF')showHints();
   else if(k==='KeyE')use();
   else if(k==='KeyL')lock();
   else if(k==='Home'||k==='KeyR')go(start);
   else{
     keys.add(k);path=[];
     // One short tap must also register when keydown/up share the same display frame.
     if(!k.startsWith('Shift'))update(.022);
   }
 },true);
 addEventListener('keyup',e=>keys.delete(e.code));
 function suspend(){
   suspended=true;discardButtons=true;halt();drag=null;unlock();mando.suspend();
 }
 function resume(){
   if(document.hidden||!suspended)return;
   suspended=false;mando.resume();
 }
 addEventListener('house-pause',suspend);
 addEventListener('house-resume',resume);
 addEventListener('blur',suspend);
 addEventListener('focus',resume);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(document.hasFocus())resume()});
 function controller(){
   const pad=mando.read();
   if(map.dialog.open){mando.render(pad);mando.rearm()}
   if(!pad){padButtons.clear();discardButtons=false;wasConnected=false;return null}
   // The browser can expose a controller only after a press. Consume that first
   // event in the tester, otherwise the button used to connect could dismiss it.
   if(!wasConnected&&mando.testing)discardButtons=true;
   wasConnected=true;
   if(discardButtons||!$('panel').hidden){
     discardButtons=false;
     pad.buttons.forEach((b,i)=>{if(b.pressed)padButtons.add(i);else padButtons.delete(i)});
     mando.rearm();return null;
   }
   for(const i of [0,1,2,3,12,13,14,15]){
     if(!pad.buttons[i]?.pressed)padButtons.delete(i);
     else if(!padButtons.has(i)){
       padButtons.add(i);
       const buttons=Array.from($('destinos').children);
       if(map.dialog.open&&mando.command(i))continue;
       if(i===3){
         openMap();
         if(map.dialog.open){padIndex=Math.max(0,buttons.findIndex(b=>b.dataset.lugar===locate().id));buttons[padIndex]?.focus()}
       }else if(i===1){if(map.dialog.open)map.dialog.close();else leave()}
       else if(map.dialog.open){
         if(i===0){const active=document.activeElement; if(active===$('probar-mando')||active===$('cerrar-mapa'))active.click();else buttons[padIndex]?.click()}
         else if(i>=12){
           const step=innerWidth<=580?3:2;
           padIndex=(padIndex+[ -step,step,-1,1 ][i-12]+buttons.length)%buttons.length;
           buttons[padIndex].focus();
         }
       }else if(i===0)use();else if(i===2)showHints();
     }
   }
   return pad;
 }
 function update(dt){
   let changed=door.update(enabled&&mode==='casa'&&dist(c.pos.x,c.pos.z,.18,4.69)<1.78,dt,quieto());
   if(enlaces.update(enabled&&mode==='casa'?c.pos:null,dt,quieto())){
     changed=true;E.detalle(E.camera.position,E.sala());
   }
   if(!enabled||suspended||document.hidden)return changed;
   const pad=controller();if(!enabled||map.dialog.open||!$('panel').hidden)return changed;
   const axes=mando.motion(pad),axis=i=>axes[i],key=k=>keys.has(k)?1:0;
   let x=key('KeyD')-key('KeyA')+joy.x+axis(0),z=key('KeyS')-key('KeyW')+key('ArrowDown')-key('ArrowUp')+joy.z+axis(1);
   const dx=key('ArrowLeft')-key('ArrowRight')-axis(2),dy=key('PageUp')-key('PageDown')-axis(3);
   if(dx||dy){turn(dx*dt*1.88,dy*dt*1.32);changed=true}
   const speed=key('ShiftLeft')||key('ShiftRight')||pad?.buttons[7]?.pressed?4.5:mode==='playa'||mode==='parque'?2.52:1.77;
   if(x||z){
     path=[];const f=dt*speed/Math.max(1,Math.hypot(x,z)),s=Math.sin(c.yaw),k=Math.cos(c.yaw);
     const d=stride((x*k+z*s)*f,(z*k-x*s)*f);changed=true;
     block=d<.0001?block+dt:0;
     if(block>1.65){block=-4;avisar('Way blocked · Open the map or press Recentre')}
   }else{block=0;if(travel(dt))changed=true}
   if(changed)cam.pintar();
   const now=performance.now();if(now>=nextScan){nextScan=now+95;map.draw();scan()}
   return changed;
 }
 return {enter,leave,go,update,use,route,allowed,locate,info:()=>({...locate(),enabled,door:door.info,puertaInterior:enlaces.apertura,puertaEscalera:enlaces.accesoOficina,action}),get activo(){return enabled}};
}
