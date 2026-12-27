// Gestures travel through the existing walking controls. Takes stay
// in this browser tab until they are saved as WAV or MIDI.
import {pads,pantryItems,shelves} from './estudio-3d.js';
import {toma} from './tomas.js';
import {floorY as Y} from './planta.js';

const css=`
#mar345,#mar345-open{box-sizing:border-box;line-height:1.35;color:#f4f9f9;background:#102b32;border:1px solid #bfe3db82;box-shadow:0 14px 48px #061d26a3,inset 0 1px #fff2;font:600 15px/1.38 system-ui,sans-serif}
#mar345-open{position:fixed;z-index:3;top:17px;left:50%;transform:translateX(-50%);min-height:46px;padding:9px 17px;border-radius:26px;cursor:pointer}
body:has(#panel:not([hidden])) #mar345-open,body:has(dialog[open]) #mar345-open,#mar345-open[hidden],.foto #mar345-open,#mar345 [hidden]{display:none!important}
#mar345{width:min(calc(100% - 22px),520px);padding:22px;border-radius:24px;max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain}
#mar345::backdrop{background:#07192370}
@supports(backdrop-filter:blur(16px)){
 #mar345,#mar345-open{background:linear-gradient(128deg,#163d42ed,#0a1b26f0);backdrop-filter:blur(22px) saturate(140%)}
}
@media(prefers-reduced-transparency:reduce){#mar345,#mar345-open{background:#102b32;backdrop-filter:none}}
#mar345 .mar-title,#mar345 footer,#mar345 .track{display:flex;align-items:center;justify-content:space-between;gap:8px}
#mar345 .mar-title{margin-bottom:14px}
#mar345 h2{margin:3px 0 0;font-size:clamp(22px,5vw,28px);letter-spacing:-.025em}
#mar345 small{color:#ffcf97;font:700 11px/1.4 system-ui;letter-spacing:.11em;text-transform:uppercase}
#mar345 p{color:#d9ebe9;font-size:14px;font-weight:450;margin:9px 0 14px}
#mar345 button{padding:9px 10px;min-height:46px;color:inherit;background:#d5f7fd12;border:1px solid #c1f2e045;border-radius:13px;cursor:pointer;font:inherit;touch-action:manipulation}
#mar345 button:hover:not(:disabled,[aria-pressed=true],.pulse,:active){background:#c6ecf436}
#mar345 button:disabled{opacity:.48;cursor:default}
#mar345 button:focus-visible,#mar345-open:focus-visible{outline:3px solid #ffd094;outline-offset:3px}
#mar345 button[aria-pressed=true],#mar345 button:active:not(:disabled),#mar345 button.pulse{color:#082723;background:#96f0d3}
#mar345 [data-exit]{min-width:46px;font-size:21px;padding:4px 8px}
#mar345 .pads,#mar345 .stock{display:grid;gap:7px;grid-template-columns:repeat(3,minmax(0,1fr))}
#mar345 .pads button{min-height:61px;display:grid;justify-items:start;border-top:3px solid #d09863}
#mar345 .pads button:nth-child(-n+5){border-top-color:#6fc9c9}
#mar345 kbd{font:600 11px/1.25 ui-monospace,monospace;opacity:.83}
#mar345 .stock{grid-template-columns:repeat(2,minmax(0,1fr))}
#mar345 .stock button{text-align:left;line-height:1.26}
#mar345 .stock span{display:block;font-weight:450;font-size:13px;margin-top:5px}
#mar345 .track{margin-top:14px}
#mar345 .track button{flex:1;white-space:nowrap}
#mar345 [data-rec]{color:#ffd2bc;border-color:#f3a37699}
#mar345 [data-rec][aria-pressed=true]{background:#ffb494;color:#31231b}
#mar345 [role=status]{display:block;min-height:24px;color:#a6eddc;font-size:14px;margin-top:10px}
#mar345 footer{border-top:1px solid #fff3;padding-top:13px;margin-top:10px;flex-wrap:wrap}
#mar345 footer button{font-size:14px;flex:1 0 35%}
#mar345 button[data-revert]{flex-basis:100%;background:none;color:#ffdbad;border-color:transparent}
@media(max-width:820px){#mar345-open{left:auto;right:12px;top:69px;transform:none;padding:7px 14px;max-width:calc(100% - 150px);font-size:14px}}
@media(max-width:475px){#mar345{padding:14px;font-size:14px}#mar345 button{padding:8px 6px}#mar345 .pads button{font-size:13px}#mar345 .track button{font-size:13px}}
@media(max-height:480px){#mar345-open{top:63px}#mar345{padding:12px}#mar345 .pads button{min-height:45px}}
`;
export function crearEstudio({E,cam,paseo,objetos,redibujar,salaDe,avisar}){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const d=document.createElement('dialog'),button=document.createElement('button');
  d.id='mar345';d.setAttribute('aria-labelledby','mar345-title');
  button.id='mar345-open';button.hidden=true;button.type='button';button.setAttribute('aria-haspopup','dialog');
  document.body.append(button,d);
  const $=s=>d.querySelector(s),canvas=E.renderer.domElement;
  const rooms=()=>E.upperFurniture?.estudio;
  const where=()=>E.estado.corte>8&&salaDe(E.camera.position);
  const studio=()=>!!rooms()?.sea.visible,pantry=()=>!!rooms()?.hall.visible;
  const shopping=new Set(),instruments=['Drums','Bass','Synth'];
  const notes=['E','F♯','Sun','A','B','C','D','High E','High F♯'];
  let voice=0;
  const name=i=>i<9?pads[i][0]:instruments[Math.floor(i/9)]+' · '+notes[i%9];
  function select(n){
    voice=n;
    d.querySelectorAll('[data-voice]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.voice===voice));
    d.querySelectorAll('[data-pad]').forEach(b=>{b.lastChild.textContent=n?notes[+b.dataset.pad]:pads[+b.dataset.pad][0]});
  }
  let kind='',lastRoom='',previous;
  const message=s=>{if(d.open)$('[role=status]').textContent=s;else avisar(s)};
  const take=toma(sync,message);
  function sync(i){
    if(!d.open)return;
    if(kind==='despensa'){
      d.querySelectorAll('[data-stock]').forEach(b=>b.setAttribute('aria-pressed',shopping.has(+b.dataset.stock)));
      $('[data-save]').disabled=!shopping.size;
      $('[role=status]').textContent=shopping.size?shopping.size+(shopping.size===1?' group on your list':' groups on your list'):'Choose what to restock';
      return;
    }
    const record=$('[data-rec]'),play=$('[data-play]');
    record.setAttribute('aria-pressed',take.active);
    record.textContent=take.active?'Stop':take.count?'New take':'Record';
    play.disabled=take.active||!take.count;play.textContent=take.playing?'Stop':'Play';
    $('[data-midi]').disabled=$('[data-wav]').disabled=take.active||!take.count;
    $('[role=status]').textContent=(take.active?'Recording · ':take.playing?'Playing · ':'')+
      (take.count?take.count+(take.count===1?' note':' notes'):'No take')+(i!=null?' · '+name(i):'');
    if(i!=null){
      if(Math.floor(i/9)!==voice)return;
      const b=$('[data-pad="'+(i%9)+'"]');
      b.classList.add('pulse');setTimeout(()=>b.classList.remove('pulse'),135);
    }
  }
  function aim(which){
    const [id,eye,look,fov,fovMovil]={
      bateria:['roomSea',[-3.35,4.42,-2.53],[-5.75,3.92,-2.83],61,97],
      banda:['roomSea',[-3.35,4.48,-2.967],[-5.79,4.02,-2.21],69,98],
      sinte:['roomSea',[-4.134,4.51,-3.777],[-4.963,4.29,-.742],42,74],
      despensa:['roomGarden',[-5.95,4.32,3.48],[-3.5,4.12,3.38],66,94],
      cables:['roomSea',[-6.15,4.24,-1.29],[-7.16,4.053,-.754],52,74]
    }[which];
    paseo.go(id);cam.poner({modo:'pie',fijo:true,cam:eye,mira:look,fov,fovMovil});cam.pintar();redibujar();
  }
  function show(mode,stock=-1){
    if(!rooms()||d.open||document.querySelector('dialog[open]'))return;
    const food=mode==='despensa';
    kind=mode;previous=document.activeElement;
    if(document.pointerLockElement)document.exitPointerLock();
    const tag=food?'Garden · Guests':'Sea · Studio';
    const title=food?'Pantry':'Sea studio';
    const back=food?(pantry()?'Bring back the wardrobe':'Show the pantry'):(studio()?'Bring back the Sea bedroom':'Set up the drums');
    const action=food?
      '<p>Tick what you want to restock and save your list on this device. This is the pantry of the 3D house.</p>'+
      '<div class="stock">'+pantryItems.map(([name,items],i)=>'<button data-stock="'+i+'">'+name+'<span>'+items+'</span></button>').join('')+'</div>'+
      '<div class="track"><button data-save>Save list .txt</button></div>':
      '<p>Use keys 1–9 or tap the buttons. Record 30 s without a microphone and change instrument during the take. Save the audio or the notes before leaving.</p>'+
      '<div class="track">'+instruments.map((n,i)=>'<button data-voice="'+i+'">'+n+'</button>').join('')+'</div>'+
      '<div class="pads">'+pads.map(([name],i)=>'<button data-pad="'+i+'" aria-keyshortcuts="'+(i+1)+'"><kbd>0'+(i+1)+'</kbd>'+name+'</button>').join('')+'</div>'+
      '<div class="track"><button data-rec>Record</button><button data-play>Play</button></div>'+
      '<div class="track"><button data-wav>WAV · 48 kHz</button><button data-midi title="Bass 1 · Synth 2 · Drums 10 · Not quantized">MIDI · notes</button></div>';
    d.innerHTML='<div class="mar-title"><div><small>'+tag+'</small><h2 id="mar345-title">'+title+'</h2></div><button data-exit aria-label="Close">×</button></div>'+action+
      '<span role="status"></span>'+'<footer>'+
      (food?'<button data-view="despensa">See the shelves</button>':'<button data-view="bateria">See the drums</button><button data-view="sinte">See the wall</button><button data-view="cables">Audio sockets</button>')+
      '<button data-revert>'+back+'</button></footer>';
    window.dispatchEvent(new Event('house-pause'));d.showModal();if(!food)select(voice);sync();
    const focus=stock>=0?$('[data-stock="'+stock+'"]'):food?$('[data-stock]'):$('[data-pad]');
    focus?.focus({preventScroll:true});
  }
  function strike(i){
    if(take.hit(i)&&!d.open)avisar(name(i)+(take.active?' · '+take.count+(take.count===1?' note':' notes'):''));
  }
  d.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const a=b.dataset;
    if('exit' in a)d.close();
    if('voice' in a)select(+a.voice);
    if('pad' in a)strike(voice*9 + +a.pad);
    if('rec' in a)take.record();
    if('play' in a)take.play();
    if('wav' in a)take.download();
    if('midi' in a)take.download('mid');
    if('stock' in a){
      const i=+a.stock;shopping.has(i)?shopping.delete(i):shopping.add(i);sync();
    }
    if('save' in a){
      const text=['Garden · Pantry list','',...Array.from(shopping,i=>'□ '+pantryItems[i][0]+' — '+pantryItems[i][1])].join('\n');
      const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
      link.href=url;link.download='garden-pantry.txt';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),20000);
    }
    if('view' in a){d.close();aim(a.view);}
    if('revert' in a){
      const food=kind==='despensa';take.stop();
      rooms().select(food?studio():!studio(),food?!pantry():pantry());
      E.renderer.shadowMap.needsUpdate=true;lastRoom='';d.close();redibujar();
      if(food)aim('despensa');else aim('bateria');
    }
  });
  d.addEventListener('close',()=>{
    window.dispatchEvent(new Event('house-resume'));
    (previous?.isConnected&&!previous.hidden&&previous!==document.body?previous:canvas).focus({preventScroll:true});
  });
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(!d.open&&(where()!=='roomSea'||!paseo.activo||!studio()||
      !document.getElementById('panel').hidden||document.querySelector('dialog[open]')))return;
    if(d.open&&e.key==='Escape'){e.preventDefault();d.close();return}
    if(kind==='despensa'&&d.open)return;
    if(/^[1-9]$/.test(e.key)){e.preventDefault();if(!e.repeat)strike((d.open?voice*9:0)+ +e.key-1);}
  },true);
  for(const [v,x,y,z,w,h] of [[1,-5.668,1.438,-.78,.319,1.38],[2,-4.838,1.612,-.832,.67,.274]]){
    objetos.registrar('roomSea',[x,Y+y,z],[w,h,.16],'Play · '+instruments[v],()=>{voice=v;show('bateria')},4.2,studio);
  }
  pads.forEach(([name,x,y,z,w,h,depth],i)=>{
    objetos.registrar('roomSea',[x,Y+y,z],[w,h,depth],()=> 'Play · '+name,()=>strike(i),3.96,studio);
  });
  for(const s of [-1,1])objetos.registrar('roomSea',[-5.655,Y+1.755,-2.79+s*.549],[.159,.279,.163],
    'Record drums',()=>show('bateria'),3.95,studio);
  objetos.registrar('roomSea',[-7.093,Y+1.114,-.754],[.175,.258,.313],'Audio sockets · Sea',()=>show('bateria'),3.7,studio);
  for(const [i,y] of shelves.entries())objetos.registrar('roomGarden',[-3.571,Y+y+.115,3.045],[.293,.337,1.063],pantryItems[i][0],()=>show('despensa',i),3.55,pantry);
  objetos.registrar('roomGarden',[-3.512,Y+1.4,3.924],[.441,1.82,.627],'Utensils',()=>show('despensa',5),3.55,pantry);
  button.onclick=()=>show(where()==='roomGarden'?'despensa':'bateria');
  function actualizar(){
    const here=where();
    if(lastRoom===here)return;
    lastRoom=here;
    button.hidden=here!=='roomSea'&&here!=='roomGarden';
    if(!button.hidden)button.textContent=here==='roomSea'?(studio()?'Play and record':'Set up drums'):(pantry()?'Pantry':'See the pantry');
  }
  const detail=new URLSearchParams(location.search).get('detalle');
  if(['bateria','banda','sinte','despensa','cables'].includes(detail))
    addEventListener('house-ready',()=>aim(detail),{once:true});
  return {actualizar,mirar:aim,abrir:show,take};
}
