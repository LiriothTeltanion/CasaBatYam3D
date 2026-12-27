// Bat Yam. Local 3D model only. The floor plan and the compressed
// assets remain untouched. The five teak sections and car are already in them.
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = v => v * v * (3 - 2 * v);
const range = 5.89, middle = 1.335, tyre = .335;
const axle = [-.01, 2.68], panelZ = i => 2.07 + i * .47;

// The rail turns through 90 degrees just behind the lintel. Take both ends
// of each section along the track to get the angle of the rigid panel.
function rail(s) {
  const r = .24, turn = Math.PI * r / 2;
  if (s <= 0) return [2.42, 4.02 + s];
  if (s >= turn) return [2.18 - (s - turn), 4.26];
  return [2.18 + r * Math.cos(s / r), 4.02 + r * Math.sin(s / r)];
}

function mechanism(E) {
  const { T, casa, scene } = E, seen = new WeakSet(), parts = [];
  const group = (name, parent = scene) => {
    const g = new T.Group(); g.name = name; parent.add(g); return g;
  };
  const door = group('Sectional teak gate');
  const panels = Array.from({length:5}, (_,i) => group('Section ' + (i+1), door));
  const body = group('Electric car'), plug = group('Charging cable');
  const wheels = axle.map((z,i) => {
    const w = group(i ? 'Front axle' : 'Rear axle', body);
    w.position.set(0, tyre, z-middle); return w;
  });
  // The original floor shadow is baked underneath the mat. A soft contact
  // patch follows the tyres over the three slabs of the exterior ramp.
  const canvas=document.createElement('canvas'); canvas.width=128; canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#140f0e';ctx.filter='blur(8px)';ctx.fillRect(17,21,94,214);
  const shade=new T.Mesh(new T.PlaneGeometry(2.6,5.05,1,18).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,opacity:.64,depthWrite:false}));
  shade.name='Car shadow'; scene.add(shade);
  const lights = E.farosGaraje;
  if (lights) {
    body.add(lights.beams);
    lights.beams.position.z = -middle;
  }
  const hubs = [body, ...wheels, plug];
  const pivots = [[0,0,middle], ...axle.map(z=>[0,tyre,z]), [0,0,0]];
  let level = null;
  function split(source) {
    const roof = source.userData.zona === 'gtecho';
    const g = source.geometry, index = g.index.array, p = g.attributes.position;
    const colors = g.attributes.tin.array, buckets = Array.from({length:roof ? 5 : 4},()=>[]);
    const rest = [], offset = source.position, k = source.scale.x;
    // The registered room also contains the rug, broom, surfboard and tools.
    // The car paint and hardware use the same RGB swatches in each baked LOD.
    for(let i=0;i<index.length;i+=3) {
      const a=index[i], b=index[i+1], c=index[i+2], t=a*4;
      const x=offset.x+k*p.getX(a), y=offset.y+k*p.getY(a), z=offset.z+k*p.getZ(a);
      const rgb=(colors[t]<<16)+(colors[t+1]<<8)+colors[t+2];
      let part = -1;
      if(roof) {
        if(rgb===0xf0dec9 || rgb===0x919497) part=Math.round((z-2.07)/.47);
      } else if (rgb===0x242528 || rgb===0xe6e8e7 && x>7.59 && z<-.2 && z>-.4) {
        part=3; // flexible lead and white connector, leave the socket on the car
      } else if (x>5.65 && x<7.78 && z>-.85 && z<3.5 && y<1.56 && rgb!==0x34373a && rgb!==0x814325) {
        const rolling=rgb===0x1b1b1b || rgb===0xc9cdcf || rgb===0x1b1c1e ||
          rgb===0xbcc1c4 || rgb===0x84878b || rgb===0x676c70 || rgb===0x151617 ||
          rgb===0x18181a && y<.6;
        part=rolling ? (z<1 ? 1 : 2) : 0;
      }
      (buckets[part] || rest).push(a,b,c);
    }
    if(!buckets.every(arr=>arr.length)) return;
    // Preserve the packed data. Only the index and the exterior panel lighting differ.
    const indices = a => new T.BufferAttribute(new index.constructor(a),1);
    g.setIndex(indices(rest));
    buckets.forEach((data,i)=>{
      const piece=new T.BufferGeometry();
      for(const [key,attr] of Object.entries(g.attributes))piece.setAttribute(key,attr);
      // The outer face was baked against the dark ceiling. Once upright it
      // samples the house shader's unoccluded light instead, with the same teak.
      if(roof) {
        const uv=g.attributes.luv.clone();
        for (const idx of data) if(offset.y+k*p.getY(idx)>2.42)uv.setXY(idx,0,0);
        piece.setAttribute('luv',uv);
      }
      piece.setIndex(indices(data));piece.boundingSphere=g.boundingSphere.clone();
      const mesh=new T.Mesh(piece,source.material);
      mesh.position.copy(offset).sub(new T.Vector3(...(roof ? [0,2.42,panelZ(i)] : pivots[i])));
      mesh.scale.copy(source.scale);mesh.castShadow=mesh.receiveShadow=true;
      const parent=roof?panels[i]:hubs[i];parent.add(mesh);mesh.name=parent.name+' · '+source.name;
      parts.push({source,mesh,roof});
    });
  }
  function sync() {
    shade.visible=body.position.z>middle+.02 && E.estado.corte>90;
    const swap=level!==E.estado.ultra;
    if(swap) {
      level=E.estado.ultra;
      for(let i=parts.length-1;i>=0;--i) {
        const {source,mesh}=parts[i];
        if(source.parent===casa)continue;
        mesh.removeFromParent();mesh.geometry.attributes={};mesh.geometry.dispose();parts.splice(i,1);
      }
      for(const o of casa.children) {
        if(seen.has(o)||o.userData.clase!=='casa'||!['garaje','gtecho'].includes(o.userData.zona))continue;
        split(o);seen.add(o);
      }
    }
    for (const {source,mesh} of parts) {
      mesh.visible=source.visible;
      mesh.material=source.material; // respects the cutaway and the active reflection probe
    }
    return swap;
  }
  function pose(progress,open) {
    const travel=range*progress;
    const ground=z=>-.42*clamp((z-4.5)/4.9);
    const back=ground(travel+axle[0]), front=ground(travel+axle[1]);
    const pitch=Math.atan2(back-front,axle[1]-axle[0]);
    body.position.set(0,(back+front)/2,middle+travel);
    body.rotation.x=pitch;
    shade.visible=travel>.02 && E.estado.corte>90;
    shade.material.opacity=.66*clamp(travel/1.5);
    shade.position.set(6.72,0,middle+travel);
    const floor=shade.geometry.attributes.position;
    for(let i=0;i<floor.count;++i)floor.setY(i,.016+ground(shade.position.z+floor.getZ(i)));
    floor.needsUpdate=true;
    for(const wheel of wheels)wheel.rotation.x=travel/tyre;
    plug.visible=travel<.001;
    if(lights)for(const target of lights.targets) {
      target.box.min.z=travel-.78;target.box.max.z=travel+3.38;
      target.box.min.y=.115+body.position.y;target.box.max.y=1.485+body.position.y;
      target.reach=target.room==='outside' ? (open>.86 || progress>.95 ? 5.7 : 0) :
        (open>.86 || progress<.05 ? 4.2 : 0);
    }
    panels.forEach((panel,i)=>{
      const s=panelZ(i)-4.02+(1-open)*2.375;
      const [y0,z0]=rail(s-.235),[y1,z1]=rail(s+.235);
      panel.position.set(0,(y0+y1)/2,(z0+z1)/2);
      panel.rotation.x=Math.atan2(y0-y1,z1-z0);
      panel.scale.z=1+.018*(1-open);
      // The top hinge seats the leading section flush with the lintel.
      // At full retraction the last section clears the curve and lies flat.
      if(i===0) {
        const end=smooth(clamp(1-open/.1));
        panel.position.y+=(2.136-panel.position.y)*end;
        panel.position.z+=(4.26-panel.position.z)*end;
        panel.rotation.x+=(Math.PI/2-panel.rotation.x)*end;
        panel.scale.z+=.05*end;
      } else if(i===4) {
        const end=smooth(clamp((open-.9)/.1));
        panel.position.y+=(2.42-panel.position.y)*end;
        panel.position.z+=(panelZ(i)-panel.position.z)*end;
        panel.rotation.x*=1-end;
      }
    });
    E.renderer.shadowMap.needsUpdate=true;
  }
  sync();pose(0,1);
  return {pose,sync};
}

function controls() {
  const css=document.createElement('style');
  css.textContent=`
#garaje-mando{position:absolute;z-index:3;top:max(94px,calc(env(safe-area-inset-top) + 78px));right:max(16px,env(safe-area-inset-right));display:flex;gap:4px;align-items:center;border:1px solid #d7fbff94;border-radius:18px;padding:4px;background:#102e38;color:#f2fffc;box-shadow:0 5px 24px #09213432,inset 0 1px #fff2}
#garaje-mando[hidden],.foto #garaje-mando,html:has(#panel:not([hidden])) #garaje-mando,html:has(dialog[open]) #garaje-mando{display:none}
#garaje-mando button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:45px;border:0;border-radius:13px;line-height:1.2;font-family:inherit;font-weight:650;font-size:14px;padding:0 13px;white-space:nowrap;background:transparent;color:inherit;cursor:pointer;touch-action:manipulation}
#garaje-mando button:first-child{background:#cdf7ea;color:#0c363a}
#garaje-mando button:enabled:hover{box-shadow:inset 0 0 0 2px #72d3bf}
#garaje-mando button:focus-visible{outline:3px solid #ffe39d;outline-offset:2px}
#garaje-mando button:disabled{cursor:default}
#garaje-mando button:disabled+button{display:none}
@supports(backdrop-filter:blur(10px)){#garaje-mando{background:linear-gradient(135deg,#144951e8,#0d2837cd);backdrop-filter:blur(18px) saturate(140%)}}
@media(prefers-reduced-transparency:reduce),(forced-colors:active){#garaje-mando{background:#102e38;backdrop-filter:none}}
@media(max-width:820px){#garaje-mando{right:10px;top:max(72px,calc(env(safe-area-inset-top) + 62px))}#garaje-mando button{font-size:13px;padding:0 10px}.andando #garaje-mando{flex-direction:column;align-items:stretch}.andando #garaje-mando button{min-width:115px}}
@media(max-width:605px){html.nv-enabled:not(.andando) #garaje-mando{top:max(122px,calc(env(safe-area-inset-top) + 110px))}}
@media(max-height:490px){#garaje-mando{top:max(70px,calc(env(safe-area-inset-top) + 62px))}#garaje-mando button{font-size:13px}}
`;
  document.head.append(css);
  const wrap=document.createElement('div');
  wrap.id='garaje-mando';wrap.hidden=true;wrap.setAttribute('role','group');
  wrap.setAttribute('aria-label','Garage of the model');
  wrap.innerHTML='<button type="button" id="garaje-coche"><svg class="i" aria-hidden="true"><use href="#s-garage"/></svg><span></span></button><button type="button" id="garaje-porton"></button><span class="sr" role="status"></span>';
  document.querySelector('main').append(wrap);
  return {wrap,car:wrap.children[0],gate:wrap.children[1],status:wrap.children[2]};
}

export function crearGaraje({E, cam, quieto, redibujar, vista}) {
  const rig=mechanism(E), {wrap,car,gate,status}=controls();
  let open=1, progress=0, job=null, walking=false, previous='', track=false, notice=0;
  const inDriveway=()=>{const {x,y,z}=E.camera.position;return x>5.08&&x<8.74&&z>-3.36&&z<9.4&&y<2.66;};
  const visible=()=>walking?inDriveway():vista()==='garage' && !cam.enMarcha();
  const lane=(x,z)=>x>5.57&&x<7.91&&z>-1.02&&z<9.58;
  const threshold=(x,z)=>x>5.15&&x<8.61&&Math.abs(z-4.26)<.24;
  function bloquea(x,z) {
    if(threshold(x,z)&&(open<.985||job))return true;
    return lane(x,z) && (job?.drive || z>progress*range-1.02 && z<progress*range+3.66);
  }
  const labels={abrir:'Opening the gate',salir:'Driving out',entrar:'Driving in',cerrar:'Closing the gate'};
  function draw() {
    const show=visible();
    if(wrap.hidden===show) wrap.hidden=!show;
    if(!show)return;
    if(notice>performance.now()&&!job)return;
    const phase=job?.phase||'', key=phase+'-'+progress.toFixed(0)+'-'+open.toFixed(0)+'-'+walking;
    const info=phase?labels[phase]:('Car '+(progress?'outside':'inside')+' · Gate '+(open?'open':'closed'));
    if(!walking&&document.getElementById('nota').textContent!==info)document.getElementById('nota').textContent=info;
    if(previous===key)return;
    previous=key;
    car.disabled=gate.disabled=!!job;
    car.lastElementChild.textContent=phase?labels[phase]:progress?'Drive in':'Drive out';
    gate.textContent=open?'Close the gate':'Open the gate';
    status.textContent=info;
  }
  function start(drive) {
    if(job||!visible()||document.querySelector("dialog[open],#panel:not([hidden])"))return false;
    const {x,z}=E.camera.position;
    if(walking && ((drive && lane(x,z)) || (open && threshold(x,z)))) {
      status.textContent='Keep the ramp clear';
      car.lastElementChild.textContent='Step aside';
      previous='';notice=performance.now()+1600;return false;
    }
    const steps=drive?[...(!open?['abrir']:[]),progress?'entrar':'salir','cerrar']:[open?'cerrar':'abrir'];
    notice=0;job={drive,steps,phase:steps.shift(),t:0};
    track=drive&&!walking;
    draw();redibujar();return true;
  }
  car.onclick=()=>start(true);gate.onclick=()=>start(false);
  // Keyboard controls remain available when the pointer is locked in walk mode.
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.matches?.('input,textarea,select,[contenteditable]'))return;
    if(e.code==='KeyG' && start(!e.shiftKey))e.preventDefault();
  });
  car.title='Move the car (G)';gate.title='Operate the gate (Shift + G)';
  car.setAttribute('aria-keyshortcuts','G');gate.setAttribute('aria-keyshortcuts','Shift+G');
  function actualizar(dt, aPie) {
    walking=aPie;
    const swapped=rig.sync();
    if(!job){draw();return swapped;}
    if(walking||vista()!=='garage'||cam.enMarcha())track=false;
    const phase=job.phase, move=phase==='entrar'||phase==='salir';
    job.t+=dt;
    const t=quieto()?1:clamp(job.t/(move?3.6:1.65));
    const p=smooth(t);
    if(move){
      progress=phase==='salir'?p:1-p;
      if(track) {
        const v=progress;
        cam.poner({modo:'pie',fijo:v>0,cam:[8.1+2.65*v,1.58+1.1*v,6.6+5.5*v],
          camMovil:[8.1+.65*v,1.58+.76*v,6.6+6.8*v],mira:[6.5,.85-.3*v,.6+5.4*v],fov:62-9*v,fovMovil:74});
      }
    } else open=phase==='abrir'?p:1-p;
    rig.pose(progress,open);
    if(t===1) {
      if(job.steps.length){job.phase=job.steps.shift();job.t=0;}else job=null;
    }
    draw();return true;
  }
  return {actualizar,bloquea,accion:()=>start(true),porton:()=>start(false),
    get estado(){return {fase:job?.phase||'reposo',apertura:open,recorrido:progress,fuera:progress===1}}};
}
