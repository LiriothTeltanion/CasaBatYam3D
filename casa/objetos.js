import {crearLluvia} from './lluvia-ducha.js';
import { crearDecoracion } from './decorar.js';
// Casa Bat Yam. All changes stay in the WebGL scene and are resettable.
// Coordinates are in metres, Y up. Hit boxes follow the actual furniture
// across all four mesh densities, never the display resolution.
import { salaDe } from './escena.js';

const PI = Math.PI, TAU = 2 * PI;
const { sin, cos } = Math;
const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi, x));

// A struck-string spectrum, a gently detuned second string and a short
// hammer transient. This instrument only exists after a direct gesture.
function instrument() {
  let ctx, bus, timbres;
  const voices = new Set();
  function unlock() {
    if (navigator.userActivation && !navigator.userActivation.isActive) return false;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bus = ctx.createGain();
        bus.gain.value = .19;
        bus.connect(ctx.destination);
        timbres = [[1,.32,.19,.08,.048,.028,.018],[1,.54,.17,.13,.21,.036,.061,.032]].map(h =>
          ctx.createPeriodicWave(new Float32Array(h.length+1),Float32Array.from([0,...h])));
      }
      if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
      return ctx.state !== 'closed';
    } catch { return false; }
  }
  function note(n, delay=0, length=1.9, level=.36, pluck=false, track='keys') {
    const t = ctx.currentTime+delay, h = ctx.createGain(), f = 440*2**((n-69)/12);
    const gain = h.gain;
    gain.setValueAtTime(0,t);
    gain.linearRampToValueAtTime(level,t+.009);
    gain.exponentialRampToValueAtTime(level*.42,t+.14);
    gain.exponentialRampToValueAtTime(.00008,t+length);
    h.connect(bus);
    for (const ratio of pluck ? [1] : [1,1.0014]) {
      const node = ctx.createOscillator();
      node.setPeriodicWave(timbres[+pluck]);
      node.frequency.setValueAtTime(f*ratio*1.003,t);
      node.frequency.exponentialRampToValueAtTime(f*ratio,t+.038);
      const v = {node,track,h};
      voices.add(v);
      node.connect(h);
      node.onended = () => { node.disconnect(); voices.delete(v); };
      node.start(t); node.stop(t+length+.02);
    }
  }
  function stop(track) {
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const v of voices) if (!track || track===v.track) {
      v.h.gain.cancelScheduledValues(now);
      v.h.gain.setTargetAtTime(0,now,.009);
      v.node.stop(now+.04);
    }
  }
  return {unlock,stop,note,dispose(){ stop(); ctx?.close().catch(()=>{}); }};
}

import { suites, showerOffset } from './suites.js';
export function crearObjetos({T, scene, camera, canvas, solicitarDibujo, avisar,
                              calidad, E, U=E.U}) {
  const low = calidad==='baja', reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = new T.Group(), synth = instrument(), dynamic = [], reset = [], cleanup = [];
  root.name='House · objects in use'; scene.add(root);
  const V = (...p) => new T.Vector3(...p);
  const draw = () => solicitarDibujo?.();
  const say = (s) => avisar?.(s);
  let time = 0;
  function add(node, pos, parent=root) {
    node.position.set(...pos); parent.add(node); return node;
  }
  function mesh(geo, pos, color, opt={}, parent) {
    return add(new T.Mesh(geo, new T.MeshBasicMaterial({color,toneMapped:false,...opt})),pos,parent);
  }
  function group(pos=[0,0,0]) {
    const a=add(new T.Group(),pos);
    a.visible=false;
    reset.push(()=>{a.visible=false;});
    return a;
  }
  function texture(w,h) {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=false; map.minFilter=T.LinearFilter;
    cleanup.push(()=>map.dispose());
    return {map,ctx:c.getContext('2d')};
  }
  const soft = texture(128,128);
  const radial=soft.ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,.98],[.12,.64],[.35,.27],[.65,.055],[1,0]])
    radial.addColorStop(at,'rgba(255,255,255,'+a+')');
  soft.ctx.fillStyle=radial; soft.ctx.fillRect(0,0,128,128);
  function glow(parent,pos,size,color,opacity=.65,blend=T.AdditiveBlending) {
    const a=add(new T.Sprite(new T.SpriteMaterial({map:soft.map,color,opacity,blending:blend,transparent:true,depthWrite:false,toneMapped:false})),pos,parent);
    a.scale.setScalar(size); a.renderOrder=3; return a;
  }

  // Looking through an adjoining room or a floor must never select a hidden object.
  const spots=[], raycast=new T.Raycaster(), pointer=new T.Vector2(), point=V();
  const zone=()=>E.estado.corte<8 ? null : salaDe(camera.position) ||
      (camera.position.y>2.8 && camera.position.x>5.05 ? 'roof' : 'outside');
  function target(room,center,size,label,activate,reach=4.2,present=null) {
    const box=new T.Box3().setFromCenterAndSize(V(...center),V(...size));
    spots.push({room,box,label,activate,reach,present});
  }
  function aim(x,y,fire) {
    const room=zone(); if(!room)return null;
    pointer.set(0,0);
    if(Number.isFinite(x)&&Number.isFinite(y)) {
      const r=canvas.getBoundingClientRect();
      if(!r.width || !r.height)return null;
      pointer.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
      if(Math.abs(pointer.x)>1 || Math.abs(pointer.y)>1)return null;
    }
    camera.updateMatrixWorld(); raycast.setFromCamera(pointer,camera);
    let best=null, d=Infinity;
    for(const a of spots) {
      if(a.room!==room||(a.present&&!a.present()))continue;
      // The car is visible from the driveway, never through the garage wall.
      if(room==='outside' && a.box.max.z<4.5 && a.box.min.z> -4 &&
        (camera.position.z<4.5 || camera.position.x<5.08 || camera.position.x>8.72))continue;
      if(!raycast.ray.intersectBox(a.box,point))continue;
      const dist=point.distanceTo(camera.position);
      if(dist>d || dist>a.reach)continue;
      best=a; d=dist;
    }
    if(!best)return null;
    raycast.ray.at(d,point);
    if(fire===true) { best.activate(point); draw(); return true; }
    if(fire && best!==fire)return null;
    return typeof best.label==='function' ? best.label(point) : best.label;
  }
  // Called by the optional hints overlay. Project only the centres whose
  // foreground proxy, distance and current room match the action itself.
  function pistas() {
    const room=zone(), out=[];
    if(!room)return out;
    const r=canvas.getBoundingClientRect(), projected=V();
    camera.updateMatrixWorld();
    for(const a of spots){
      if(a.room!==room||(a.present&&!a.present()))continue;
      a.box.getCenter(projected).project(camera);
      if(Math.abs(projected.x)>1 || Math.abs(projected.y)>1 || Math.abs(projected.z)>1)continue;
      const x=r.left+(1+projected.x)*r.width*.5,y=r.top+(1-projected.y)*r.height*.5;
      const texto=aim(x,y,a);
      if(texto)out.push({x,y,texto});
    }
    return out;
  }
  function toggle(room,p,size,name,on,off,effect,reach,present=null) {
    let enabled=false;
    target(room,p,size,()=> (enabled?off:on)+' '+name,()=>{
      enabled=!enabled; effect(enabled);
    },reach,present);
    if(present)dynamic.push(()=>{if(enabled&&!present()){enabled=false;effect(false,true);draw()}});
    reset.push(()=>{enabled=false;});
  }

  // The original geometry merges every room into a handful of meshes.
  // Change the lightmap contribution locally, leaving direct sun and
  // the master lamp slider intact. Keep the source mesh and UVs untouched.
  const lamps=[], fabrics=[], patches=[];
  const shelfLight={value:new T.Color(1,1,1)};
  const lacquer={value:new T.Vector4(0,0,0,0)};
  const finishes=[['Original',0],['Baltic blue',0x27659a],['Terracotta',0xb14c29],['Pearl',0xc7c5be]];
  let finish=0;
  target('garaje',[6.36,1.285,-3.03],[2.05,1.025,.55],()=>'Paint the car · '+finishes[(finish+1)%4][0],()=>{
    finish=(finish+1)%4;
    const paint=new T.Color(finishes[finish][1]);
    lacquer.value.set(paint.r,paint.g,paint.b,+(finish!==0));
    say('Paint · '+finishes[finish][0]);
  });
  reset.push(()=>{finish=0;lacquer.value.w=0;});
  function lamp(room,p,size,name,light=p,hue=0xffb768,wide=.83) {
    const sprite=group(light);
    const halo=glow(sprite,[0,-.065,0],wide,hue,.66);
    halo.onBeforeRender=()=>{halo.material.opacity=.66*Math.min(1,E.estado.lamp)};
    lamps.push({room,p,size,name,pos:light,halo,sprite,color:'#'+new T.Color(hue).getHexString()});
  }
  lamp(0,[-2.85,1.26,1.57],[.53,.78,.52],'Floor lamp',[-2.85,1.36,1.57]);
  for(const x of [1.42,2.32])lamp(1,[x,1.82,2],[.43,.58,.43],x<2?'Island left':'Island right',[x,1.76,2]);
  for(const z of [-2.28,-4.56])lamp(3,[-2.92,1.46,z],[.37,.5,.38],z<-3?'By the sea':'By the door',[-2.92,1.40,z]);
  lamp(4,[1.37,1.18,-4.65],[.28,.37,.28],'Desk lamp',[1.37,1.14,-4.65]);
  lamp(4,[4.54,1.53,-3.1],[.35,.19,1.36],'Library',[4.45,1.47,-3.1]);
  const decoracion=crearDecoracion({T,E,lamps,target,say,draw,zone,cleanup});
  const shades=[['Original',0xffffff],['Sea green',0x5dc5bd],['Terracotta',0xeb9067],['Night blue',0x6585be]];
  function textile(room,p,s,what) {
    let k=0;
    const tint=new T.Color(0xffffff);
    fabrics.push({p,s,tint});
    target(room,p,s,()=>'Change '+what+' · '+shades[(k+1)%4][0],()=>{
      k=(k+1)%4; tint.set(shades[k][1]); say(shades[k][0]+' · '+what);
    });
    reset.push(()=>{k=0;tint.set(0xffffff);});
  }
  textile('salon',[-5.45,.60,2.55],[2.79,.86,1.12],'the sofa');
  textile('dorm',[-2.01,.67,-3.42],[2.24,1.01,1.92],'the bedspread');
  // The office no longer has a bedspread.
  textile('outside',[-2.40,.48,5.28],[2.06,.70,.79],'the cushions');
  function bind(material,patch) {
    const before=material.onBeforeCompile, key=material.customProgramCacheKey;
    material.onBeforeCompile=function(s,r) { before.call(this,s,r); patch(s); };
    material.customProgramCacheKey=()=>key.call(material)+'-casa-objetos-v1';
    material.needsUpdate=true;
    cleanup.push(()=>{material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;});
  }
  const uCloth={value:fabrics.map(f=>f.tint)};
  const vec=a=>'vec3('+a.map(k=>k.toFixed(4)).join(',')+')';
  const dyed=fabrics.map(({p,s},i)=>'if(all(lessThan(abs(vWp-'+vec(p)+'),'+vec(s.map(d=>d/2))+')))diffuseColor.rgb*=uCloth['+i+'];').join('\n');
  function enlazar(){for(const obj of E.casa.children) {
    const m=obj.userData.mat;
    if(!m?.userData?.u || patches.includes(m)) continue;
    patches.push(m);
    bind(m,s=>{
      s.uniforms.uShelfHue=shelfLight; s.uniforms.uLacquer=lacquer;
      s.uniforms.uCloth=uCloth;

      s.fragmentShader='uniform vec3 uShelfHue; uniform vec4 uLacquer; uniform vec3 uCloth['+fabrics.length+'];\n'+s.fragmentShader
        .replace('wall*(tv*1.7 + shelf*hi*(.34+led*1.42))','wall*(tv*1.7 + uShelfHue*shelf*hi*(.34+led*1.42))')
        .replace('bool agua =','if(vM2.y>.29 && vM2.y<.31) diffuseColor.rgb=mix(diffuseColor.rgb,uLacquer.rgb,uLacquer.a); if ((fl & 4) != 0) {'+dyed+'}\nbool agua =');
      if(m.userData.int)decoracion.patch(s,['pared','gpared','dorm'].includes(obj.userData.zona));
    });
  }}
  enlazar();

  // A hand-drawn miniature film for the living-room TV, with an alternate
  // sound-reactive-style visual score for the studio and a separate still.
  function screen(pos,w,h,angle,curved=false) {
    const panel=group(pos), {map,ctx:c}=texture(low?512:768,low?288:432);
    panel.rotation.y=angle;
    const geo=new T.PlaneGeometry(w,h,curved?28:1,1);
    if(curved) {
      const v=geo.attributes.position;
      for(let i=0;i<v.count;i++){
        const a=v.getX(i)/1.60;
        v.setXYZ(i,1.60*sin(a),v.getY(i),1.60*(1-cos(a)));
      }
      panel.rotateX(-.05236);
    }
    mesh(geo,[0,0,0],0xffffff,{map},panel);
    const sx=map.image.width/768, sy=map.image.height/432;
    const circle=(x,y,r,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); };
    function poly(color,points) {
      c.fillStyle=color; c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fill();
    }
    function sky(stops,y=0,h=432) {
      const g=c.createLinearGradient(0,y,0,y+h);
      stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
      c.fillStyle=g;c.fillRect(0,y,768,h);
    }
    function film(t,mode) {
      c.setTransform(sx,0,0,sy,0,0);
      if(mode===1) {
        sky(['#202552','#765486','#fd8371','#ffc68c'],0,249);
        for(let i=0;i<72;i++)circle(i*157%768,9+i*199%111,(i%4)*.35+.4,'#ffebce92');
        circle(469,200,65,'#ffe3a8');
        for(let j=0;j<3;j++) {
          const pts=[[0,250]];
          for(let x=0;x<774;x+=6) {
            const height=(.28+.72*clamp(Math.abs(x-475)/265))*((2-j)*29+14);
            pts.push([x,248-height*(.57+.34*sin(x*.019+j)+.09*sin(x*.11))]);
          }
          poly(['#ad5f78','#6f4872','#483969'][j],[...pts,[778,250]]);
        }
        sky(['#e0928a','#7e5c91','#334274','#1d2850'],249,183);
        for(let i=0;i<153;i++) {
          const y=(i*83%181),x=469+sin(i*8+t*1.2)*(.32*y+22),w=(i%9+2)*(.06*y+.5);
          c.fillStyle=i%3===0?'#fff0c3ab':'#ffae86ad';c.fillRect(x-w/2,249+y,w,1.3+y*.009);
          c.fillStyle='#b296ce77';c.fillRect((i*109+t*4)%790-22,249+y,5+23*(i%6)/6,1.1);
        }
        c.save(); c.translate(130+(t*5)%560,316+2.2*sin(1.6*t)); c.rotate(.032*sin(t*1.4));
        poly('#211e46',[[-46,0],[54,-2],[36,9],[-31,10]]);
        poly('#ffd6a3',[[-4,-103],[-40,-7],[-4,-7]]);
        poly('#fff0be',[[0,-93],[40,-11],[0,-7]]);
        c.fillStyle='#312440';c.fillRect(-4,-108,3,110);c.restore();
        for(let i=0;i<6;i++) {
          const x=256+(i*41+t*8)%275,y=96+22*sin(i*2.4)+4*sin(t+i);
          c.strokeStyle='#271f47';c.lineWidth=2;c.beginPath();c.moveTo(x-10,y-3);
          c.quadraticCurveTo(x-4,y-4,x,y+2);c.quadraticCurveTo(x+6,y-5,x+11,y-3);c.stroke();
        }
      } else if(mode===2) {
        sky(['#060d20','#191740','#341c43']);
        const g=c.createLinearGradient(80,0,688,0);
        g.addColorStop(0,'#18f5e5');g.addColorStop(.5,'#dbadff');g.addColorStop(1,'#ff7c82');
        c.fillStyle=g;
        for(let i=0;i<73;i++){
          const d=Math.abs(i-36)/36;
          const v=4+118*(1-d*d)*(.1+.53*sin(i*.14-t*1.85)**2+.34*sin(i*1.1+t*3)**2);
          c.fillRect(60+i*9,212-v,5,2*v);
        }
        c.font='bold 21px sans-serif';c.fillText('T I D E     /     L O C A L   F I L M',60,61);
        c.font='16px monospace';c.fillStyle='#fcefff';c.fillText('BAT YAM     +     01',60,384);
        c.fillStyle=g;c.fillRect(336,376,365,2); circle(336+365*((t*.1)%1),377,6,'#ffffff');
      } else {
        sky(['#101724','#090b11']);circle(741,411,3,'#d35343');
      }
      map.needsUpdate=true;
    }
    let mode=0,prev=-1;
    function set(n) { mode=n; panel.visible=!!n; if(n)film(0,n); }
    dynamic.push(()=>{
      if(!panel.visible || reduced.matches || mode===3 || time-prev<(low?.125:.0667) ||
         panel.position.distanceToSquared(camera.position)>42)return;
      prev=time;film(time,mode);
    });
    reset.push(()=>set(0));
    return {set,get mode(){return mode;}};
  }
  const television=screen([-5.65,1.321,-1.2106],1.482,.834,0);
  const channels=['Watch the sailing boat','Watch the visualizer','Turn the TV off','Back to the landscape'];
  target('salon',[-5.65,1.321,-1.205],[1.58,.91,.12],()=>channels[television.mode],()=>{
    television.set((television.mode+1)%4);
    say(['Seascape','Bat Yam · Last sail','Tide · visualizer','TV off'][television.mode]);
  },5.9);
  // The lounge upstairs has its own screen with the same local films.
  const loft=screen([-2.68,4.72,-3.324],1.70,.956,PI/2);
  const loftText=['Watch the sailing boat','Watch the visualizer','Turn the TV off'];
  target('salaAlta',[-2.694,4.72,-3.324],[.10,1.00,1.78],()=>loftText[loft.mode%3],()=>{
    loft.set((loft.mode+1)%3);
    say(['TV off','Bat Yam · Last sail','Tide · visualizer'][loft.mode]);
  },4.6);
  const vinyl=group([-6.47,.662,-1.055]);
  const platter=mesh(new T.CircleGeometry(.05,40),[0,0,0],0xd47050,{},vinyl);
  platter.rotation.x=-PI/2;
  mesh(new T.BoxGeometry(.025,.0008,.007),[.028,.001,0],0xffe4b5,{},vinyl);
  mesh(new T.CylinderGeometry(.005,.005,.004),[0,.001,0],0x222536,{},vinyl);
  const lpGlow=glow(vinyl,[.013,.012,.033],.027,0xf88a53);
  let activeScore=null;
  function score(room,p,size,device,track,notes,beat,action,present=null) {
    let end=-1;
    function stop() {
      end=-1; synth.stop(track); action(false);
      if(activeScore===stop)activeScore=null;
    }
    target(room,p,size,()=>end<0?'Play '+device:'Stop '+device,()=>{
      if(end>=0) { stop(); say('Record stopped'); return; }
      activeScore?.(); activeScore=stop;
      const ok=synth.unlock();
      if(ok) {
        for(let i=0;i<notes.length;i++) {
          synth.note(notes[i],i*beat,1.45,.19,false,track);
          if(i%4===0)synth.note(notes[i]-12,i*beat,beat*5,.15,false,track);
        }
      }
      end=performance.now()+1000*((notes.length-1)*beat+1.48); action(true);
      say(ok?'Playing · '+device:'Audio not available · '+device);
    },4.2,present);
    dynamic.push(()=>{
      if(end>=0 && (performance.now()>=end||(present&&!present()))){ stop();draw(); }
    });
    reset.push(stop);
  }
  score('salon',[-6.45,.68,-1.055],[.56,.26,.46],'the record','platter',
    [55,62,69,71,52,59,66,67,48,55,62,64,50,57,62,69,55,59,62,67,52,59,64,71,48,55,62,69,50,57,66,62],.33,v=>{vinyl.visible=v;});
  const officeLight=group([4.33,.915,-2.98]);glow(officeLight,[0,0,0],.075,0xffce85);
  score('norte',[4.52,1.02,-3.06],[.55,.40,.83],'the office record','library',
    [52,59,62,66,64,59,57,55,48,55,59,62,60,55,52,50,45,52,55,59,57,55,52,47,50,57,60,64,62,57,55,52],.31,v=>{officeLight.visible=v;});
  // An original sixteen-bar sketch for the upstairs listening corner.
  // Starting it requires a direct interaction. Swapping the record player,
  // hiding the tab or pressing Stop releases the shared instrument.
  const disc=group([-.867,3.856,3.08]);
  mesh(new T.CylinderGeometry(.009,.009,.0015,18),[.028,0,0],0xffd4a4,{},disc);
  const indicator=glow(disc,[0,.004,0],.033,0xffb458,.56);
  score('salaAlta',[-.92,3.823,3.08],[1.02,.253,.414],'Sea Breeze','mirador',
    [50,57,64,69,53,60,64,67,48,55,62,64,55,62,69,71,
     50,57,65,69,53,60,67,72,48,55,64,71,55,62,67,69,
     46,53,62,65,50,57,64,69,48,55,62,67,45,52,61,64,
     46,53,62,69,53,60,67,72,48,55,64,67,50,57,65,62],.31,
     on=>{disc.visible=on},()=>!E.upperSelection?.tabletop);
  dynamic.push(()=>{
    if(disc.visible&&!reduced.matches){
      disc.rotation.y=-time*3.49;indicator.material.opacity=.61+.16*sin(time*4);
    }
  });
  dynamic.push(()=>{
    if(!reduced.matches && vinyl.visible) {
      vinyl.rotation.y=-time*3.49;lpGlow.material.opacity=.56+.12*cos(time*6);
    }
  });

  // The water and steam emitters reuse their particles between pours. A
  // disabled emitter contributes no draw calls and schedules no timers.
  function vapor(room,p,hits,mugs,what,espresso=false,present=null) {
    const mist=group(), plume=[];
    // At the lightest LOD only the espresso machine shell has survived.
    // Supply the missing ceramic demitasse and the coffee surface on demand.
    if(espresso && low) {
      mesh(new T.CylinderGeometry(.031,.025,.056,22),[4.385,.965,1.65],0xdccab8,{},mist);
      mesh(new T.CylinderGeometry(.027,.027,.002,22),[4.385,.994,1.65],0x452716,{},mist);
      const handle=mesh(new T.TorusGeometry(.016,.0038,5,16),[4.385,.965,1.683],0xdccab8,{},mist);
      handle.rotation.y=PI/2;
    }
    for(const m of mugs) for(let j=0;j<(low?4:7);j++)
      plume.push({a:glow(mist,m,.14,0xfff4e6,.35,T.NormalBlending),m,k:j/(low?4:7)});
    const stream=espresso?mesh(new T.CylinderGeometry(.003,.002,.106,8),[4.385,1.046,1.65],0x7e3f19,{},mist):null;
    if(espresso)glow(mist,[4.397,1.215,1.65],.057,0x7fffaa);
    let start=0;
    function update() {
      if(!mist.visible)return;
      const age=time-start;
      if(stream)stream.visible=!reduced.matches&&age<2.4;
      for(const {a,m,k} of plume) {
        const f=reduced.matches?k:(k+age*.52)%1;
        a.position.set(m[0]+.031*f*sin(f*8+age*1.6),m[1]+.012+.29*f,m[2]+.044*f*cos(8*f+age));
        a.scale.set(.081+.088*f,.135+.18*f,1);
        a.material.opacity=.63*(1-f)**.73;
      }
    }
    toggle(room,p,hits,what,'Make','Clear away',(on,silent)=>{
      mist.visible=on; start=time;update();
      if(!silent)say(on?what[0].toUpperCase()+what.slice(1)+' · Freshly made':'The cup cools down');
    },5.3,present);
    dynamic.push(()=>{if(!reduced.matches)update();});
  }
  vapor('salon',[1.633,1.039,2.24],[.494,.182,.203],[[1.267,.992,2.24],[1.526,.992,2.13]],'tea on the island');
  vapor('salon',[4.50,1.09,1.65],[.48,.45,.37],[[4.36,.996,1.66]],'an espresso',true);
  vapor('salon',[-5.55,.424,.95],[.95,.42,.88],[[-5.68,.435,.955],[-5.605,.425,.89]],'tea for two');
  vapor('outside',[-1.95,.36,6.45],[.84,.52,.83],[[-1.95,.425,6.37],[-1.85,.428,6.46]],'coffee in the garden');
  vapor('salaAlta',[.31,3.52,-3.43],[.58,.29,.34],[[.18,3.567,-3.43],[.44,3.567,-3.43]],'tea in the lounge');
  vapor('salaAlta',[-.92,3.833,3.08],[.636,.29,.62],[[-1.032,3.854,2.939],[-1.032,3.854,3.221]],
    'tea by the window',false,()=>E.upperSelection?.tabletop===1);
  vapor('roof',[6.82,3.46,-1],[.78,.58,1.13],[[6.685,3.558,-1.25],[6.955,3.558,-1.25]],'tea on the terrace');
  function particles(parent,num,radius,col) {
    const shape = new T.SphereGeometry(1,6,4);
    const mat=new T.MeshBasicMaterial({color:col,toneMapped:false,transparent:true,opacity:.76,depthWrite:false});
    const all=add(new T.InstancedMesh(shape,mat,num),[0,0,0],parent), temp=new T.Object3D();
    all.frustumCulled=false;
    return fn=>{
      for(let i=0;i<num;i++) {
        const [x,y,z,aspect=1,scale=1]=fn(i,num);
        temp.position.set(x,y,z);
        temp.scale.set(radius*scale,radius*aspect*scale,radius*scale);
        temp.updateMatrix();all.setMatrixAt(i,temp.matrix);
      }
      all.instanceMatrix.needsUpdate=true;
    };
  }
  function water(room,center,hit,source,h,name,rain=false) {
    const drops=group(source);
    if(rain){
      const shower=crearLluvia({T,E,room,drops,low,reduced,now:()=>time});
      toggle(room,center,hit,name,'Turn on','Turn off',on=>{
        shower.set(on);say(on?'Water running':'Water off');
      });
      dynamic.push(shower.update);
      return;
    }
    mesh(new T.CylinderGeometry(.009,.006,h,8),[0,-h/2,0],0xc9edff,
      {transparent:true,opacity:.56,depthWrite:false},drops);
    const set=particles(drops,22,.0036,0xbdeaff);
    function update() {
      if(!drops.visible)return;
      set((i,n)=>{
        const f=(i*.617+time*1.7)%1;
        const a=i*2.39996,r=.064*f;
        return [cos(a)*r,-h+.17*f*(1-f),sin(a)*r,1.5,1];
      });
    }
    toggle(room,center,hit,name,'Turn on','Turn off',on=>{drops.visible=on;update();say(on?'Water running':'Water off');});
    dynamic.push(()=>{if(!reduced.matches)update();});
  }
  water('salon',[3.21,1.015,4.24],[.77,.52,.51],[3.21,1.071,4.285],.376,'the tap');
  water('bano',[4.635,.996,.26],[.53,.46,.49],[4.656,.913,.26],.099,'the basin tap');
  water('bano',[4.59,1.47,-.92],[.55,1.55,.60],[4.496,2.14,-.92],2.111,'the shower',true);
  for(const {id,x} of suites){
    water(id,[x,1,-6.97],[.6,.51,.48],[x,1.086,-6.952],.247,'the basin tap');
    water(id,[x-showerOffset,1.46,-6.73],[.66,1.68,.84],[x-showerOffset,2.15,-6.69],2.10,'the shower',true);
  }
  water('banoAlto',[3.29,3.96,4.12],[.61,.56,.50],[3.29,4.046,4.102],.247,'the basin tap');
  water('banoAlto',[4.09,4.42,3.88],[.66,1.68,.84],[4.09,5.11,3.84],2.10,'the shower',true);
  const oven=group([3.43,.84,1.466]);
  mesh(new T.PlaneGeometry(.45,.29),[0,0,0],0x551000,{},oven);
  glow(oven,[0,0,.011],.34,0xff873b,.98);
  for(let j=-1;j<=1;j++)mesh(new T.BoxGeometry(.42,.005,.003),[0,j*.072,.006],0xd5783a,{},oven);
  toggle('salon',[3.43,.92,1.45],[.62,.64,.13],'the oven light','Turn on','Turn off',v=>{
    oven.visible=v;say(v?'Oven lit':'Light off');
  });

  // Ripples are drawn in the pool's own plane, so even a touch next to
  // the ladder remains clipped by the exact ceramic pool lip.
  const ripples=group([-5.20,-.149,5.80]);
  const waterMap=texture(640,302);
  const pool=mesh(new T.PlaneGeometry(3.10,1.46),[0,0,0],0xffffff,
    {map:waterMap.map,transparent:true,depthWrite:false},ripples);
  pool.rotation.x=-PI/2;pool.renderOrder=3;
  let rings=[], poolLast=-1;
  function wave() {
    if(!ripples.visible)return;
    rings=rings.filter(w=>time-w.start<2.85);
    if(!rings.length) {ripples.visible=false;return;}
    const ctx=waterMap.ctx;ctx.clearRect(0,0,640,302);
    for(const w of rings)for(let j=0;j<4;j++) {
      const f=(reduced.matches?1.12:time-w.start)-.145*j;if(f<0)continue;
      ctx.lineWidth=1.2+j*.65;
      ctx.strokeStyle='rgba(220,255,255,'+clamp(.92-.37*f)+')';
      ctx.beginPath();ctx.arc(w.x,w.z,4+f*111,0,TAU);ctx.stroke();
      ctx.strokeStyle='rgba(7,82,112,'+clamp(.55-.22*f)+')';
      ctx.beginPath();ctx.arc(w.x,w.z,2+f*111,0,TAU);ctx.stroke();
    }
    waterMap.map.needsUpdate=true;poolLast=time;
  }
  target('outside',[-5.20,-.154,5.8],[3.10,.065,1.46],'Touch the water',p=>{
    rings.push({x:(p.x+6.75)*640/3.1,z:(p.z-5.07)*302/1.46,start:time-.04});
    rings=rings.slice(-4);ripples.visible=true;wave();say('Ripples in the pool');
  },5.8);
  reset.push(()=>{rings=[];});
  dynamic.push(()=>{if(!reduced.matches&&time-poolLast>(low?.066:.033))wave();
    else if(reduced.matches && ripples.visible && time-poolLast>2.85){ripples.visible=false;draw();}});
  // A short irrigation arc above soil and a second state with flowers.
  function garden(room,p,size,soil,r,bloom) {
    const bed=group(soil), spray=group(soil);
    const water=particles(spray,low?30:54,.006,0xc6f8ff);
    const petals=particles(bed,low?42:88,.016,bloom);
    petals((i,n)=>{
      const j=i>>2,a=j*2.39996,d=.91*r*Math.sqrt(j/(n/4));
      return [d*cos(a)+.012*cos(i*1.57),.18+.15*(.5+.5*sin(j*2))+.012*sin(i*1.57),d*sin(a),1.7,.8+.22*cos(j)];
    });
    let begin=0;
    function update() {
      if(!spray.visible)return;
      const age=time-begin;
      if(reduced.matches||age>2.8){spray.visible=false;bed.visible=true;bed.scale.setScalar(1);return;}
      water((i,n)=>{
        const f=(age*.99+i*.618)%1, d=f*r*Math.sqrt(i/n), a=i*2.39996;
        return [d*cos(a),f*(1-f)*1.61+.08,d*sin(a),1.9];
      });
      bed.scale.setScalar(clamp(age*.59,.01,1));
    }
    toggle(room,p,size,'the planter','Water','Reset',on=>{
      bed.visible=on;spray.visible=on;begin=time;update();
      say(on?'The planter blooms':'Planter at rest');
    });
    dynamic.push(update);
  }
  for(const x of [5.53,8.08])garden('roof',[x,3.46,3.82],[.56,.95,.62],[x,3.385,3.82],.24,0xff7494);
  for(const x of [-3.51,1.73])garden('outside',[x,.74,7.08],[.61,1.72,.57],[x,.39,7.08],.146,0xff6cbd);
  for(const [x,z,y,r] of [[-3.36,5.18,.315,.18],[2.72,5.10,.255,.18],[3.22,5.16,.175,.14],[4.75,5.18,.355,.22],[.95,-5.72,.215,.14],[5.7,-6.35,.255,.18]])
    garden('outside',[x,y+.16,z],[r*2.5,.83,r*2.5],[x,y+.14,z],r,0xf7aad0);

  // A custom accent palette for the original bulbs. The master's value
  // remains the source of intensity when switching between day and night.
  function accents(room,label,positions,name,width) {
    const geo=scene.getObjectByName(name)?.geometry;
    const col=geo?.attributes.color;
    if(!col)return;
    const base=col.array.slice(),pos=geo.attributes.position;
    const ids=[];
    for(let i=0;i<pos.count;i++) {
      if(positions.some(([x,y,z])=>Math.abs(pos.getX(i)-x)<width[0]/2 && Math.abs(pos.getY(i)-y)<width[1]/2 && Math.abs(pos.getZ(i)-z)<width[2]/2))ids.push(i);
    }
    let state=0;
    const colors=[null,0x67ebfc,0xfd608a,0x000000];
    const modes=['Amber','Turquoise','Coral','Off'];
    const halos=group();
    const outdoors=room==='roof'||room==='outside';
    const lights=positions.map(p=>glow(halos,p,room==='roof'?.78:.36,0xffaf58,.5));
    if(outdoors)for(const node of lights)node.onBeforeRender=()=>{const night=1-Math.min(1,E.estado.dia*2.2);node.material.opacity=state?Math.max(.2,.5*night):.42*night*Math.min(1,E.estado.lamp);};
    function update(k) {
      state=k;
      const wash = room==='salon' ? shelfLight : null;
      if(wash) {
        const color=[[1,1,1],[.055,1.78,6.8],[2.25,.12,1.42],[0,0,0]][k];
        wash.value.setRGB(...color);
      }
      const tint=new T.Color(colors[k]??0xffffff).multiplyScalar(2.6);
      for(const i of ids) {
        if(k)col.setXYZ(i,tint.r,tint.g,tint.b);
        else col.setXYZ(i,base[3*i],base[3*i+1],base[3*i+2]);
      }
      col.needsUpdate=true;halos.visible=k<3&&(k>0||outdoors);
      for(const node of lights)node.material.color.set(colors[k]??0xffaf58);
    }
    const next=()=>{update((state+1)%4);say(label+' · '+modes[state]);};
    const text=()=>label+' · '+modes[(state+1)%4];
    if(room==='outside')target(room,[-.89,2.35,7.11],[5.09,.54,.36],text,next,5.5);
    else if(room==='salon')target(room,[-2.35,1.18,-1.1],[1.97,2.06,.39],text,next,5.1);
    else for(const p of positions)target(room,p,[.55,.68,.56],text,next,5.25);
    if(outdoors)halos.visible=true;
    reset.push(()=>update(0));
  }
  accents('roof','Lanterns',[[6.24,4.58,-1.3],[7.39,4.58,-1.3]],'roof-lamps',[.43,.32,.37]);
  accents('outside','String lights',Array.from({length:12},(_,i)=>{
    const f=(2*i+1)/24; return [-3.38+4.98*f,2.45-.225*sin(f*PI),7.11];
  }),'garden-lamps',[.27,.22,.16]);
  accents('salon','Shelving',[.478,.858,1.218,1.558,1.858,2.118].map(y=>[-2.35,y,-.972]),'room-lamps',[1.94,.05,.07]);

  // The teak benches have their own vertex colours, independent of the
  // lightmapped house. Select the upholstery without touching the timber.
  const sofa=scene.getObjectByName('roof-solid')?.geometry;
  if(sofa){
    const positions=sofa.attributes.position, colors=sofa.attributes.color;
    for(const x of [5.78,7.84]){
      const picked=[];
      for(let i=0;i<positions.count;i++){
        if(Math.abs(positions.getX(i)-x)<.42 && positions.getY(i)>3.293 && positions.getY(i)<3.94 &&
           Math.abs(positions.getZ(i)+.98)<1.30 && colors.getX(i)>.85)
          picked.push([i,colors.getX(i),colors.getY(i),colors.getZ(i)]);
      }
      let k=0;
      function dress(n) {
        k=n; const c=new T.Color(shades[k][1]);
        for(const [i,r,g,b] of picked)colors.setXYZ(i,r*c.r,g*c.g,b*c.b);
        colors.needsUpdate=true;
      }
      target('roof',[x,3.59,-.98],[.80,.62,2.46],()=>'Reupholster the bench · '+shades[(k+1)%4][0],()=>{
        dress((k+1)%4);say('Bench · '+shades[k][0]);
      });
      reset.push(()=>dress(0));
    }
  }

  // Baked terrace: the upholstery is dyed by two uniforms of the house material.
  if(!sofa && E.U?.uTapiz){
    [5.78,7.84].forEach((x,b)=>{
      let k=0;
      const dress=n=>{k=n;E.U.uTapiz.value[b].set(n?shades[n][1]:'#ffffff');};
      target('roof',[x,3.59,-.98],[.80,.62,2.46],()=>'Reupholster the bench · '+shades[(k+1)%4][0],()=>{
        dress((k+1)%4);say('Bench · '+shades[k][0]);
      });
      reset.push(()=>dress(0));
    });
  }

  const beams=group();
  E.farosGaraje={beams,targets:[]};
  for(const side of [-1,1]) {
    glow(beams,[6.72+side*.535,.73,3.37],.78,0xb1ebff,.97);
    const beam=mesh(new T.PlaneGeometry(1.45,2.33),[6.72+side*.54,.019,4.43],0xe1fcff,
      {map:soft.map,transparent:true,blending:T.AdditiveBlending,opacity:.61,depthWrite:false},beams);
    beam.rotation.x=-PI/2;
  }
  for(const room of ['garaje','outside']) {
    target(room,[6.72,.8,1.30],[1.8,1.37,4.16],()=>beams.visible?'Turn the headlights off':'Turn the headlights on',()=>{
      beams.visible=!beams.visible;say(beams.visible?'Headlights on':'Headlights off');
    },room==='outside'?5.7:4.2); E.farosGaraje.targets.push(spots.at(-1));
  }
  const charger=group([8.381,1.38,-.95]);
  const battery=mesh(new T.PlaneGeometry(.132,.063),[0,0,0],0x061e2b,{},charger);battery.rotation.y=-PI/2;
  const bars=Array.from({length:9},(_,i)=>mesh(new T.BoxGeometry(.002,.036,.009),[-.002,0,(i-4)*.013],0x2bffb3,{},charger));
  const led=glow(charger,[-.022,-.135,0],.22,0x53ffd1,.65);
  toggle('garaje',[8.414,1.26,-.95],[.28,.65,.45],'the simulated charge','Show','Hide',v=>{
    charger.visible=v;say(v?'Charging demo':'Original indicator');
  });
  dynamic.push(()=>{
    if(!charger.visible)return;
    const n=reduced.matches?7:2+Math.floor(time*4)%8;
    bars.forEach((bar,i)=>{bar.visible=i<n;});led.material.opacity=.33+.06*n;
  });

  function silence() { if(document.hidden){activeScore?.();synth.stop();} }
  document.addEventListener('visibilitychange',silence);
  function reiniciar() {
    synth.stop();
    for(const fn of reset)fn();
    draw();
  }
  return { enlazar, decoracion,
    registrar:target,
    pistas,
    objetivo:(x,y)=>aim(x,y,false),
    interactuar:(x,y)=>!!aim(x,y,true),
    actualizar(dt) {
      decoracion.update();
      time+=clamp(dt||0,0,.15);
      root.visible=E.estado.corte>8;
      for(const fn of dynamic)fn();
    },
    reiniciar,
    dispose() {
      reiniciar();
      document.removeEventListener('visibilitychange',silence);
      synth.dispose();scene.remove(root);
      root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();});
      for(const fn of cleanup)fn();
    }
  };
}

