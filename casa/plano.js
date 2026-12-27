// East-west and north-south positions use the house's real X,Z coordinates.
// The plan shares the collision bitmap, so a closed wall cannot become a shortcut.
import { fondoParque } from './recorrido.js';
import { suites,wetHalf,wetBack,wetFront } from './suites.js';
export function crearPlano({suelo,alto,locate,places,go,route,walkFloors}) {
 const $=id=>document.getElementById(id), mini=$('mini'),plan=$('plano'),dialog=$('mapa');
 const base=document.createElement('canvas');base.width=560;base.height=568;
 const b=base.getContext('2d'),W=base.width,H=base.height;
 let floor='',X,Z,S,last='';
 function background(mode) {
   floor=mode;b.fillStyle='#e8e2d7';b.fillRect(0,0,W,H);
   [X,Z,S]=mode==='parque'?[-33,13,8.5]:mode==='playa'?[-78,-140,4.64]:mode==='azotea'?[-8.33,-9.15,31.45]:[-11,-9.4,25.4];
   const rect=(x,z,w,h,c)=>{b.fillStyle=c;b.fillRect((x-X)*S,(z-Z)*S,w*S,h*S)};
   if(mode==='parque')fondoParque(b,rect,X,Z,S);
   else if(mode==='playa'){
     rect(-78,-140,123,124,'#277f8c');b.fillStyle='#f5dbac';b.beginPath();
     for(let i=-78;i<=46;i++)b.lineTo((i-X)*S,(locate.orilla(i)-Z)*S);
     b.lineTo(W,H);b.lineTo(0,H);b.fill();
     rect(-78,-43,123,12,'#8ca77d');rect(-78,-31,123,10,'#fffefa');rect(-23.5,-43,3,14,'#fffefa');
     rect(-78,-21,123,20,'#bdb9ac');if(places.marina){rect(5.2,-129,3.6,46,'#d8ac76');rect(-3.7,-130.7,21.4,3.5,'#d8ac76');}
   }else if(mode==='azotea'){
     rect(-7.5,-5.4,12.6,10.2,'#607d7f');
     const {nx,m,g,x0,z0}=alto;
     for(let i=0;i<m.length;i++)if(m[i])rect(x0+(i%nx)*g,z0+Math.floor(i/nx)*g,g+.02,g+.02,'#fffcf0');
     rect(5.18,-3.1,3.26,7.1,'#f9f6e8');
     for(const x of [5.4,7.45])rect(x,-2.19,.75,2.44,'#a37a5d');
     rect(5.54,-3.45,.64,.61,'#a37a5d');rect(6.45,-1.56,.74,1.12,'#c89e7e');
     for(const x of [5.6,7.23])rect(x,1.35,.76,2.03,'#c49b79');
   }else{
     rect(-9.45,-7.68,18.9,17,'#adbd9f');rect(-7.5,-5.4,12.6,10.2,'#72858a');rect(5.1,-3.5,3.6,8,'#73888b');
     for(const {x} of suites)rect(x-wetHalf,wetBack,2*wetHalf,wetFront-wetBack,'#59767a');
     // Private planted court, behind the bedroom window screen.
     rect(-4.60,-7.51,1.22,2.10,'#487e60');
     const {nx,m,g,x0,z0}=suelo;
     for(let i=0;i<m.length;i++)if(m[i])rect(x0+(i%nx)*g,z0+Math.floor(i/nx)*g,g+.025,g+.025,'#fffcf0');
     // The closed room is drawn as one solid block with a label.
     rect(-7.32,-5.22,4.08,3.90,'#5b6f74');b.fillStyle='#f4efe4';b.textAlign='center';b.textBaseline='middle';b.font='600 17px Segoe UI, system-ui';
     b.fillText('Private',(-5.28-X)*S,(-3.45-Z)*S);b.fillText('room',(-5.28-X)*S,(-3.45-Z)*S+20);
     // Bright oak marks the through-door and the two flights.
     rect(4.83,-4.95,.35,.54,'#bd762f');
     for(let i=0;i<7;i++)for(const z of [-5.30,-4.25])rect(6.14+.254*i,z,.079,.44,'#b29160');
     rect(-6.75,5.07,3.1,1.46,'#2d9fb6');
     rect(-9.25,-7.55,18.5,.10,'#427a78');
   }
   b.textAlign='center';b.font='bold 18px Segoe UI';b.textBaseline='middle';
   for(const [id,[name,x,z,,,level]] of Object.entries(places)){
     if((level||'casa')!==floor)continue;
     b.beginPath();b.arc((x-X)*S,(z-Z)*S,6,0,Math.PI*2);b.fillStyle='#14575c';b.fill();
   }
 }
 function draw(force=false){
   const {x,z,yaw,mode,label,id,path}=locate();
   const sig=[mode,label,(x*18|0),(z*18|0),(yaw*50|0),path.length].join('|');
   if(last===sig&&!force)return;last=sig;
   if(floor!==mode)background(mode);
   const c=plan.getContext('2d');c.drawImage(base,0,0);
   c.textAlign='center';c.font='bold 18px Segoe UI';c.textBaseline='middle';
   for(const [key,[name,px,pz,,,level]] of Object.entries(places)) {
     if((level||'casa')!==mode)continue;
     if(mode==='casa'&&['door','stairs','garden','pasoAlto'].includes(key))continue;
     if(id===key)continue;
     c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#fffaf2';c.fillStyle='#15363a';
     const text={roomSea:'Sea',roomGarden:'Garden',banoAlto:'Bath',salaAlta:'Lounge',jazmin:'Jasmine',bathGarden:'Bath',bathMain:'Main bath',comedor:'Dining',bathOffice:'Office bath',norte:'Office',bano:'Guests',escalera:'Stairs'}[key]||name;
     const offset={roomSea:[-60,-24],roomGarden:[-60,30],banoAlto:[8,32],salaAlta:[-39,-31],azotea:[0,28],fruteria:[78,14],makolet:[-77,14],mercado:[0,-20],marina:[56,-16],cielo:[-93,2],orilla:[-43,22],jazmin:[0,-61],bathGarden:[-26,-28],bathMain:[-22,-24],bathOffice:[-4,-38],comedor:[-40,-34],escalera:[29,27],patio:[0,-57],bedrooms:[0,-31],norte:[18,-17],bano:[22,28],garage:[-10,31],cocina:[24,-34],mar:[78,7],stairs:[-15,-30],arena:[43,-28]}[key]||[0,-17];
     const dx=Math.max(62,Math.min(W-62,(px-X)*S+offset[0])), dz=(pz-Z)*S+offset[1];
     c.strokeText(text,dx,dz);c.fillText(text,dx,dz);
   }
   if(path.length){c.strokeStyle='#057e7c';c.lineWidth=6;c.beginPath();c.moveTo((x-X)*S,(z-Z)*S);for(const [px,pz] of path)c.lineTo((px-X)*S,(pz-Z)*S);c.stroke()}
   c.save();c.translate((x-X)*S,(z-Z)*S);c.rotate(-yaw);
   c.fillStyle='#ed6a21';c.strokeStyle='#fff';c.lineWidth=5;c.shadowColor='#173d45';c.shadowBlur=9;
   c.beginPath();c.moveTo(0,-25);c.lineTo(18,21);c.lineTo(0,13);c.lineTo(-18,21);c.closePath();c.fill();c.stroke();c.restore();
   const a=mini.getContext('2d');a.drawImage(base,0,0,mini.width,mini.height);a.save();a.translate((x-X)*S/2,(z-Z)*S/2);a.rotate(-yaw);
   a.fillStyle='#f06419';a.strokeStyle='#fff';a.lineWidth=3;a.shadowColor='#163a41';a.shadowBlur=4;
   a.beginPath();a.moveTo(0,-17);a.lineTo(12,13);a.lineTo(0,9);a.lineTo(-12,13);a.closePath();a.fill();a.stroke();a.restore();
   if($('ubicacion').textContent!==label)$('ubicacion').textContent=label;
   $('orientacion').textContent=label+' · '+(id==='jazmin'?'Go back to the bathroom through the teak slider':mode==='casa'?'The door to the stairs is in the office':mode==='parque'?'The shops are at the far end of the park':mode==='azotea'?'Leave the lounge by the terrace to go down':'The stairs join the promenade and the sand');
 }
 for(const [k,v] of Object.entries(places)){
   const btn=document.createElement('button');btn.type='button';btn.textContent=v[0];btn.dataset.lugar=k;
   if(/^[\u0590-\u05ff]/.test(v[0])){btn.lang='he';btn.dir='rtl'}
   if(/^[\u0590-\u05ff]/.test(v[0])){btn.lang='he';btn.dir='rtl'}
   if(/^[\u0590-\u05ff]/.test(v[0])){btn.lang='he';btn.dir='rtl'}
   if(/^[\u0590-\u05ff]/.test(v[0])){btn.lang='he';btn.dir='rtl'}
   if(/^[\u0590-\u05ff]/.test(v[0])){btn.lang='he';btn.dir='rtl'}
   btn.addEventListener('click',()=>{dialog.close();go(k)});$('destinos').append(btn);
 }
 plan.addEventListener('click',e=>{
   const r=plan.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W/S+X,z=(e.clientY-r.top)/r.height*H/S+Z;
   if(floor==='casa'||floor==='azotea'){
     if(route(x,z))dialog.close();else $('orientacion').textContent='That area is taken. Tap a light part of the plan.';
   }else{
     const targets=Object.entries(places).filter(([k,d])=>d[5]===floor);
     if(targets.length){targets.sort((a,b)=>Math.hypot(a[1][1]-x,a[1][2]-z)-Math.hypot(b[1][1]-x,b[1][2]-z));dialog.close();go(targets[0][0])}
   }
 });
 const routeButton=$('camino-alto');
 routeButton.onclick=()=>{
   if(walkFloors())dialog.close();
   else $('orientacion').textContent='Return to a free area of the plan to start the route.';
 };
 function toggle(){
   const {mode}=locate();
   routeButton.hidden=!['casa','azotea'].includes(mode);
   routeButton.textContent=mode==='casa'?'Walk up to the lounge':'Walk down to the kitchen';
   if(dialog.open){dialog.close();return}
   for(const btn of $('destinos').children)btn.setAttribute('aria-current',String(btn.dataset.lugar===locate().id));
   draw(true); dialog.showModal();
 }
 $('cerrar-mapa').onclick=()=>dialog.close();
 return {draw,toggle,dialog};
}
