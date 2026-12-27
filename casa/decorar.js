// A local decoration notebook for the virtual house only.
// Keep room and fixture identifiers stable when adding more lights.
import { wallPrints, printNames, finishesGLSL, lightGLSL } from './estampas.js';

import { createSamples, materials, sampleHeader, sampleShader, schemes } from './muestras.js';

import {upstairs,spots} from './planta.js';
import {suites} from './suites.js';
const storage='casa-decoracion-v1';
// Index 2 is reserved for the closed private room. It is never offered as a choice.
const sealed=2, open=(_,i)=>i!==sealed;
const rooms=['Living room','Kitchen','','Bedroom','Office','Guest bathroom','Garage'];
const zones=['salon','salon','sealed','dorm','norte','bano','garaje'];
for(const [id,[name]] of Object.entries(upstairs)){zones.push(id);rooms.push(name)}
for(const {id,name} of suites){zones.push(id);rooms.push(name)}
const shades=[['Lime','#fff8ec'],['Sand','#e4c199'],['Coral','#df806b'],['Sage','#87b097'],['Lagoon','#367b85'],['Indigo','#3b507a'],['Blackberry','#83557c']];
shades.push(['Snow','#f6faff'],['Oat','#d8cdb8'],['Ochre','#ce9448'],['Eucalyptus','#659996'],['Sky','#90bed0'],['Mist','#afb3cb'],['Pink','#d39aac'],
            ['Graphite','#414850'],['Cocoa','#704638'],['Clay','#a55038'],['Fern','#395a49'],['Petrol','#174051'],['Midnight','#222d48'],['Wine','#76334b']);
const bulbs=[['Sun','#ffba65'],['Linen','#fff4dd'],['Mint','#6affb7'],['Ice','#59dfff'],['Lilac','#9769ff'],['Pink','#ff5ea4'],['Coral','#ff674d']];
bulbs.push(['Candle','#ff9657'],['Amber','#ffd463'],['Lime green','#cdfc6b'],['Turquoise','#3deada'],['Blue','#547eff'],['Orchid','#df7aff'],['Peach','#ffa694']);
const seasons=[
  ['Current',[1,1,1]],['Spring',[1.2,1.32,.98],29,13],['Summer',[1.38,1.08,.74],6,10],
  ['Autumn',[2.8,.83,.38],46,19],['Winter',[.78,.94,1.30],77,23]
];
const validColor=value=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value);
const validIndex=(value,n)=>Number.isInteger(value)&&value>=0&&value<n;

// Coordinates of the actual recessed spots in the plaster and the garage strips.
const ceiling=[
  [[-6.3,3.5],[-4.4,3.5],[-6.3,.2],[-4.4,.2],[-2.6,3.5],[-2.6,-.3]],
  [[.9,-.3],[2.5,-.3],[2.3,3.6],[3.9,3.6],[3.9,2.4],[1,3.6]],
  [],
  [[-2.3,-2.3],[-2.3,-4.5],[-.2,-2.3],[-.2,-4.5]],
  [[1.7,-2.2],[1.7,-4.3],[3.6,-2.2],[3.6,-4.3]],
  [[3.6,.2],[4.3,.2],[4,-.92]],[[6.9,.4],[6.9,-1.6]]
];

export function crearDecoracion({T,E,lamps,target,say,draw,zone,cleanup}) {
  const {texture,samples}=wallPrints(T,E.calidad==='baja');
  const studio=createSamples(T,E.scene,rooms);
  const kitchen=E.scene.getObjectByName('Kitchen · tea by the sea')?.userData;
  cleanup.push(()=>texture.dispose());
  ceiling.forEach((points,room)=>points.forEach(([x,z],index)=>{
    const strip=room===6, pos=[x,strip?2.51:room<2?2.77:2.73,z];
    lamps.push({pos,p:pos,size:[strip?1.60:.28,.25,.28],room,name:(strip?'Bar ':'Spotlight ')+(index+1),width:strip?.73:0});
  }));
  // Append to keep every previously saved lamp ID stable.
  if(kitchen?.water){
    target('salon',[4.39,1.13,4.12],[.31,.47,.38],()=>kitchen.running?'Close the filter':'Pour filtered water',()=>{
      kitchen.water(!kitchen.running);say(kitchen.running?'Filtered water · kitchen':'Filter closed');draw();
    },5.9);
    cleanup.push(()=>kitchen.water(false));
    for(const [name,pos,width] of [['Hood light',[4.43,1.85,2.36],0],['Tea shelf',[2.9,1.24,1.15],0],['Island plinth',[1.88,.08,2.398],.85]]){
      lamps.push({pos,p:pos,size:width?[1.75,.14,.08]:[.18,.1,.48],room:1,name,width,kitchen:true});
    }
  }
  for(const [id,x,y,z,name] of spots){
    const p=[x,y,z];lamps.push({room:zones.indexOf(id),name,pos:p,p,size:[.48,.46,.48]});
  }
  for(const {id,x} of suites)for(const sign of [-1,1]){
    const p=[x+sign*.399,1.595,-7.116];
    lamps.push({room:zones.indexOf(id),name:sign<0?'Left mirror':'Right mirror',pos:p,p,size:[.15,.43,.18]});
  }
  const walls=rooms.map(()=>new T.Vector4(1,1,1,-1));
  const positions=lamps.map(()=>new T.Vector4()),dyes=lamps.map(()=>new T.Vector4()),count={value:0};
  const roomOf=()=>{
    const view=document.documentElement.classList.contains('andando')?'':location.hash.slice(1);
    if(view==='garage')return 6;
    if(zone()==='salon')return view==='cocina'||(view!=='living'&&E.camera.position.x>-.55)?1:0;
    return zones.indexOf(zone());
  };
  let room=0, lampId=0, season=0, tab='pared', slot=0, canSave=true;
  // Saved independently from the old room indices, so adding furniture never
  // changes an existing lamp, fabric or wall. The meshes arrive after this UI.
  E.upperSelection={};
  let furnitureRoom='salaAlta',lastFurniture=null;
  const paint=rooms.map(()=>null), lights=lamps.map(()=>null);
  // Untrusted saved data is validated per field. No strings from storage enter markup.
  try{
    const saved=JSON.parse(localStorage.getItem(storage)||'null');
    paint.forEach((_,i)=>{
      const v=saved?.paint?.[i];
      if(validColor(v?.color)&&validIndex(v.pattern,printNames.length))paint[i]={color:v.color,pattern:v.pattern};
    });
    lights.forEach((_,i)=>{
      const v=saved?.lights?.[i];
      if(validColor(v?.color)&&typeof v.on==='boolean')lights[i]={color:v.color,on:v.on};
    });
    studio.restore(saved?.materials);
    for(const [key,value] of Object.entries(saved?.furniture||{})){
      if(/^[a-zA-Z-]{1,30}$/.test(key)&&validIndex(value,3))E.upperSelection[key]=value;
    }
    if(validIndex(saved?.season,seasons.length))season=saved.season;
  }catch{ /* malformed data or a browser with storage blocked */ }
  function persist(){
    try{localStorage.setItem(storage,JSON.stringify({paint,lights,season,materials:studio.values,furniture:E.upperSelection}));canSave=true}
    catch{canSave=false}
  }

  // The demo weather, clocks and UI remain untouched. Only the values
  // passed to the sky renderer change for a manual seasonal preview.
  const outdoor=E.entorno(), applyOriginal=outdoor.aplicar;
  const copies=new WeakMap();
  let foliage;
  function leaves(){
    foliage=outdoor.grupo?.children?.at(-1);
    outdoor.grupo?.traverse(o=>{
      if(!o.isInstancedMesh||!o.name.endsWith('-hojas'))return;
      const attr=o.geometry.attributes.aTinte;if(!attr)return;
      if(!copies.has(attr))copies.set(attr,attr.array.slice());
      const original=copies.get(attr),tint=seasons[season][1];
      for(let k=0;k<original.length;k++)attr.array[k]=original[k]*tint[k%3];
      attr.needsUpdate=true;
    });
  }
  if(outdoor&&applyOriginal){
    outdoor.aplicar=function(q){
      const [,,nubes,viento]=seasons[season];
      return applyOriginal.call(this,season?{...q,nubes,viento}:q);
    };
    cleanup.push(()=>{outdoor.aplicar=applyOriginal});
    leaves();
  }
  // Ultra swaps its plant group asynchronously, after the first frame.
  function update(){if(outdoor?.grupo?.children?.at(-1)!==foliage)leaves();
    if(tab==='muebles'&&E.upperFurniture&&find('upper').disabled)renderFurniture();
  }
  function climate(){
    if(outdoor)leaves();
    window.casa?.luz(true);
  }

  function sync(){
    studio.sync();
    kitchen?.lighting?.(lamps.map((l,i)=>l.kitchen?lights[i]:undefined).filter(v=>v!==undefined),lights[1],lights[2]);
    paint.forEach((v,i)=>{
      const c=new T.Color(v?.color||'#ffffff');
      walls[i].set(c.r,c.g,c.b,v?.pattern??-1);
    });
    let j=0;
    lamps.forEach(({pos,sprite,halo,width},i)=>{
      const change=lights[i];
      if(sprite)sprite.visible=!!change?.on;
      if(!change)return;
      const c=new T.Color(change.color);
      if(halo)halo.material.color.copy(c);
      positions[j].set(...pos,change.on?1:-1);
      dyes[j++].set(c.r,c.g,c.b,width||0);
    });
    count.value=j;draw();
  }
  function patch(shader,wall){
    Object.assign(shader.uniforms,studio.uniforms,{uWallStyle:{value:walls},uPrints:{value:texture},
      uActiveCount:count,uFixture:{value:positions},uDye:{value:dyes}});
    const declare=sampleHeader+`
      // Keep spill on the correct side of each partition. The salon and
      // kitchen are an open plan, so light can travel between those spaces.
      int lightZone(vec3 p) {
        int zone = p.x>2.83 && p.z<.78 ? 5 : 0;
        if(p.z < -1.35) zone = p.x < -3.25 ? 2 : p.x < .85 ? 3 : 4;
        if(p.x>5.) zone = 6;
        if(p.y>2.91||p.z< -5.16) zone = surfaceRoom(p);
        return zone;
      }
    `+'uniform int uActiveCount; uniform vec4 uFixture['+lamps.length+'],uDye['+lamps.length+'];\n';
    let src=shader.fragmentShader.replace('irradiance = (hA * uCielo + hB * uLamp) * PI;',lightGLSL);
    src=src.replace('bool agua =',sampleShader+'\nbool agua =');
    if(wall)src='uniform vec4 uWallStyle['+rooms.length+'];uniform sampler2DArray uPrints;\n'+src.replace('bool agua =',finishesGLSL+'\nbool agua =');
    shader.fragmentShader=declare+src;
  }

  const panel=document.getElementById('panel'), openButton=document.getElementById('abrir');
  const style=document.createElement('style');
  style.textContent=`
    #panel.dec-active>:not(#dec-editor),#dec-editor[hidden],#dec-editor [hidden]{display:none!important}
    #panel.dec-active{padding:14px;width:min(324px,calc(100vw - 24px));max-height:calc(100dvh - 194px);overscroll-behavior:contain;scrollbar-width:thin}
    #panel.dec-active #dec-editor{display:grid;gap:12px;min-width:0;font-size:14px}
    #dec-editor>div:not([hidden]){display:grid;gap:10px;min-width:0}
    #panel #dec-editor .dec-row,#dec-launch{display:flex;align-items:center;justify-content:space-between;gap:6px}
    #dec-editor h2{margin:0;font-size:19px;font-weight:650;letter-spacing:-.4px}
    #dec-editor button,#dec-editor select,#dec-editor input{border:1px solid var(--raya);border-radius:12px;min-height:42px;min-width:0;background:var(--papel2);color:inherit;font:inherit;padding:4px 8px}
    #dec-editor select{width:100%;font-weight:600}
    #dec-editor input[type=color]{width:54px;height:42px;cursor:pointer}
    #dec-editor button:hover{border-color:currentColor}
    #dec-editor button[aria-pressed=true]{background:var(--act);color:var(--act-t)}
    #dec-editor .dec-row button{flex:1;font-size:13px}
    #dec-editor #dec-close{font-size:22px;flex:0 0 42px}
    #dec-editor .dec-palette{display:grid;grid-template-columns:repeat(7,1fr);gap:1px}
    #dec-editor .dec-palette button{padding:0;background:transparent;border:0;display:grid;place-items:center;min-height:42px}
    #dec-editor .dec-palette span{display:block;width:28px;aspect-ratio:1;border-radius:50%;box-shadow:inset 0 0 0 1px #142d3a3b,inset 0 3px 6px #ffffff38}
    #dec-editor .dec-palette [aria-pressed=true] span{outline:2px solid var(--act);outline-offset:2px}
    #dec-editor .dec-prints{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
    #dec-editor .dec-prints button{padding:4px;font-size:11px}
    #dec-editor .dec-prints i{display:block;border-radius:7px;height:38px;background:#aca590 center/62px;margin-bottom:4px}
    #dec-editor .dec-seasons{display:grid;grid-template-columns:1fr 1fr;gap:6px}
    #dec-editor .dec-seasons button:first-child{grid-column:1/-1}
    #dec-editor .dec-seasons button:before{content:"";display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:50%;background:var(--season)}
    #dec-editor button:focus-visible,#dec-editor select:focus-visible,#dec-editor input:focus-visible{outline:3px solid var(--act);outline-offset:2px}
    #dec-editor .dec-note{font-size:12px;line-height:1.35}
    #dec-launch kbd{font:inherit;font-size:12px;border:1px solid var(--raya);padding:1px 6px;border-radius:6px}
    @supports (backdrop-filter:blur(10px)){
      #panel.dec-active{background:linear-gradient(155deg,#ffffffa8,transparent 35%),#f2f4ecda;backdrop-filter:blur(24px) saturate(1.25);border:1px solid #ffffffb3;box-shadow:0 12px 40px #08273338,inset 0 1px #fff8}
      .noche #panel.dec-active{background:linear-gradient(155deg,#84c8ff24,transparent 36%),#081c27dc;border-color:#c9f3ff63}
    }
    @media(prefers-reduced-transparency:reduce),(forced-colors:active){#panel.dec-active,.noche #panel.dec-active{background:var(--papel2);backdrop-filter:none}}
    @media(max-width:560px){#panel.dec-active{max-height:calc(100dvh - 202px);padding:12px;width:min(296px,calc(100vw - 24px))}#panel #dec-editor{gap:8px}}
    @media(max-width:560px) and (min-height:521px){
      #panel.dec-active{position:fixed;top:auto;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));width:calc(100vw - 24px);max-height:min(56dvh,420px);padding:10px}
      #panel.dec-active #dec-editor,#panel.dec-active #dec-editor>div:not([hidden]){gap:6px}
      #panel.dec-active #dec-editor{grid-template-columns:1fr 42px}
      #dec-editor>div,#dec-editor>p{grid-column:1/-1}
      #dec-editor>div.dec-row:first-child{grid-column:2;grid-row:1}
      #dec-editor>div.dec-row:nth-child(2){grid-column:1;grid-row:1}
      #dec-editor h2,#dec-editor [data-pane=pared] strong,#dec-editor [data-pane=luz]>label{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
      #dec-editor [data-pane=pared],#dec-editor [data-pane=luz]{grid-template-columns:1fr 52px}
      #dec-editor [data-pane=pared] :is(.dec-palette,.dec-prints,button#dec-wall-reset),#dec-editor [data-pane=luz] :is(.dec-palette,button#dec-toggle,button#dec-light-reset,p){grid-column:1/-1}
      #dec-editor .dec-row label{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
      body:has(#panel.dec-active) #rotulo{visibility:hidden}
      .andando #panel.dec-active{bottom:calc(182px + env(safe-area-inset-bottom));max-height:clamp(148px,calc(100dvh - 470px),43dvh)}
      .andando body:has(#panel.dec-active) :is(#accion,#puntos,#guia){visibility:hidden}
    }
    @media(max-height:520px){#panel.dec-active{max-height:calc(100dvh - 150px)}}
  `;
  style.textContent+=`
    #panel #dec-editor [data-tab]{padding:4px 3px;flex:auto;font-size:12px}
    #panel #dec-editor [data-scheme]{padding:4px 1px;font-size:12px}
    #panel #dec-editor [role="group"]{gap:3px}
    #dec-editor .dec-materials{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    #dec-editor .dec-materials button{padding:4px;line-height:1.25;font-size:12px}
    #dec-editor .dec-materials i{display:block;height:32px;border-radius:8px;margin-bottom:4px;box-shadow:inset 0 0 0 1px #0002;background:var(--sample)}
    #dec-editor .dec-materials button[data-wood] i{background:repeating-linear-gradient(100deg,#99530d28,transparent 2px,#fffbca25 4px),var(--sample)}
    #dec-editor .dec-materials button[data-weave] i{background:repeating-linear-gradient(90deg,#391e102f,transparent 2px),repeating-linear-gradient(0deg,#ffffff2b,transparent 2px),var(--sample)}
    #dec-editor .dec-materials button[data-leaf] i{background:repeating-linear-gradient(40deg,#fff2,transparent 2px,transparent 6px),var(--sample)}
    #dec-editor :is(select,option){background-color:var(--papel2)}
    #dec-editor .dec-note{margin:0}
    #dec-editor .dec-prints button{font-size:11px;padding:3px}
    #dec-editor .dec-prints i{height:30px;margin:0 0 3px}
    #dec-editor .dec-palette button{min-height:38px}
    @media(max-width:370px){#panel #dec-editor [data-tab]{font-size:11px;padding:4px 1px}}
    @media(max-width:560px) and (min-height:521px){
      #dec-editor [data-pane=material]{grid-template-columns:1fr 1fr}
      #dec-editor [data-pane=material]>*:not(select){grid-column:1/-1}
    }`;
  style.textContent+=`
    #panel.dec-active #dec-editor [role="group"]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
    #panel.dec-active #dec-editor [data-tab=material],#panel.dec-active #dec-editor [data-tab=clima]{grid-column:span 1}
    #panel.dec-active #dec-editor [data-tab=luz]{grid-column:1/2}
    #panel.dec-active #dec-editor [data-tab=clima]{grid-column:2/4}
    #dec-editor #dec-models{display:grid;gap:10px}
    #dec-editor #dec-models fieldset{margin:0;padding:0;min-width:0;border:0}
    #dec-editor #dec-models legend{font-weight:620;font-size:13px;padding:0 0 5px}
    #dec-editor #dec-models fieldset div,#dec-editor .dec-row:has([data-scheme]){display:grid;gap:5px;grid-template-columns:repeat(3,minmax(0,1fr))}
    #dec-editor #dec-models button{display:grid;gap:4px;align-items:center;justify-items:center;padding:7px 2px;font-size:12px;line-height:1.12;min-height:48px}
    #dec-models svg{width:44px;height:22px;stroke:currentColor;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.5}
    #dec-editor button:disabled{opacity:.48;cursor:default}
    #dec-editor [data-pane="muebles"]>label{font-size:13px;font-weight:650}
    #dec-editor #dec-tour{font-size:13px;background:var(--act);color:var(--act-t)}
    #panel.dec-active{box-shadow:0 12px 45px #10212726,inset 0 1px #ffffff57}
    @media(max-width:820px){
      body:has(#panel.dec-active) :is(#nv-open,#nv-walk){display:none!important}
      #panel.dec-active #dec-editor [role="group"]{display:flex;flex-wrap:wrap}
      #panel.dec-active #dec-editor [data-tab]{flex:1 1 28%;min-height:37px}
      #panel.dec-active:has([data-pane=muebles]:not([hidden])){bottom:max(12px,env(safe-area-inset-bottom));top:auto;max-height:48dvh}
      .andando body:has(#panel.dec-active) :is(#movimiento,#puntos,#guia,#accion,#toque){visibility:hidden}
    }
    @media(prefers-reduced-transparency:reduce){#panel.dec-active{background:var(--papel2);backdrop-filter:none}}
  `;
  document.head.append(style);
  const launch=document.createElement('button'),editor=document.createElement('section');
  const title=openButton.title;
  openButton.title=title+' · Decorate the house (B)';
  cleanup.push(()=>{openButton.title=title});
  launch.type='button';launch.id='dec-launch';launch.className='boton';
  launch.setAttribute('aria-controls','dec-editor');launch.setAttribute('aria-keyshortcuts','B');
  launch.innerHTML='Decorate the house <kbd>B</kbd>';
  editor.id='dec-editor';editor.hidden=true;editor.setAttribute('aria-labelledby','dec-title');
  panel.prepend(launch,editor);
  const palette=(colors,type)=>'<div class="dec-palette">'+colors.map(([name,c])=>
    '<button data-'+type+'="'+c+'" title="'+name+'" aria-label="'+name+'"><span style="background:'+c+'"></span></button>').join('')+'</div>';
  editor.innerHTML=`
    <div class="dec-row"><h2 id="dec-title">Decorate the house</h2><button id="dec-close" aria-label="Close decoration">×</button></div>
    <div class="dec-row" role="group" aria-label="Decoration options">
      <button data-tab="pared">Walls</button><button data-tab="material">Materials</button><button data-tab="muebles">Furniture</button><button data-tab="luz">Lights</button><button data-tab="clima">Season</button>
    </div>
    <div data-pane="pared">
      <select id="dec-room" aria-label="Room to decorate">${[...rooms,'Whole house'].map((r,i)=>open(r,i)?'<option value="'+i+'">'+r+'</option>':'').join('')}</select>
      <div class="dec-row"><label for="dec-paint">Wall colour</label><input id="dec-paint" type="color"></div>
      ${palette(shades,'swatch')}
      <strong>Wallpaper</strong>
      <div class="dec-prints">${printNames.map((r,i)=>'<button data-print="'+i+'"><i style="'+(i?'background-image:url('+samples[i-1]+')':'')+'"></i>'+r+'</button>').join('')}</div>
      <button id="dec-wall-reset">Reset walls</button>
    </div>
    <div data-pane="material">
      <select id="dec-space" aria-label="Room for the materials">${[...rooms,'Whole house'].map((r,i)=>open(r,i)?'<option value="'+i+'">'+r+'</option>':'').join('')}</select>
      <select id="dec-layer" aria-label="Surface or item">${materials.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
      <div class="dec-row" id="dec-tools" hidden><button data-detail="filter">See the water filter</button><button data-detail="coffee">See the coffee maker</button></div>
      <div class="dec-materials"  id="dec-finish"></div>
      <button id="dec-natural">Original finish</button>
      <strong>Combine materials</strong>
      <div class="dec-row">${schemes.map(([name],i)=>'<button data-scheme="'+i+'">'+name+'</button>').join('')}</div>
      <p class="dec-note" id="dec-tip"></p>
      <button id="dec-material-reset">Reset materials</button>
    </div>
    <div data-pane="muebles">
      <label for="dec-upper">Upstairs · Choose a room</label>
      <select id="dec-upper">${Object.entries(upstairs).map(([id,[label]])=>'<option value="'+id+'">'+label+'</option>').join('')}</select>
      <button id="dec-tour">See this room</button>
      <div id="dec-models"></div>
      <p class="dec-note" id="dec-guide">Change the model with one tap. Combine colours and fabrics under Materials.</p>
      <div class="dec-row"><button id="dec-revert">Undo</button><button id="dec-defaults">Initial design</button></div>
    </div>
    <div data-pane="luz">
      <label for="dec-lamp">Single lamp</label>
      <select id="dec-lamp">${rooms.map((r,i)=>!open(r,i)?'':'<optgroup label="'+r+'">'+lamps.map((l,k)=>l.room===i?'<option value="'+k+'">'+r+' · '+l.name+'</option>':'').join('')+'</optgroup>').join('')}</select>
      <div class="dec-row"><label for="dec-bulb">Light colour</label><input type="color" id="dec-bulb"></div>
      ${palette(bulbs,'bulb')}
      <button id="dec-toggle"></button>
      <button id="dec-light-reset">Reset this lamp</button>
      <p class="dec-note">Tap a lamp to turn it on or off. The main dimmer stays active.</p>
    </div>
    <div data-pane="clima">
      <strong>The garden and the sky</strong>
      <div class="dec-seasons">${seasons.map(([name],i)=>'<button data-season="'+i+'" style="--season:'+['#7caabe','#a2d083','#ffd979','#dc8652','#a2c6ee'][i]+'">'+name+'</button>').join('')}</div>
      <p class="dec-note">Try other foliage colours, clouds and wind. The time of day is kept.</p>
    </div>
    <div class="dec-row"><button id="dec-back">Settings</button><button id="dec-reset">Reset all</button></div>
    <p class="dec-note" role="status" id="dec-status"></p>
  `;
  const find=id=>editor.querySelector('#dec-'+id);
  const press=(key,value)=>editor.querySelectorAll('[data-'+key+']').forEach(btn=>btn.setAttribute('aria-pressed',String(String(value)===btn.dataset[key])));
  const wall=()=>paint[room===rooms.length?0:room]||{color:'#fff8ec',pattern:0};
  const light=()=>lights[lampId]||{on:true,color:lamps[lampId].color||'#ffba65'};
  function renderSamples(){
    const list=find('finish');
    if(list.dataset.slot!==String(slot)){
      list.dataset.slot=slot;
      list.innerHTML=materials[slot][1].map(([name,color,id],i)=>{
        const surface=slot===4?'data-leaf':slot>1?'data-weave':[3,4,5].includes(id)?'data-wood':'';
        const wood=id===5?'#72452b':id===4&&color==='#ffead2'?'#dcb07f':color;
        return '<button data-finish="'+(i+1)+'" '+surface+'><i style="--sample:'+wood+'"></i>'+name+'</button>';
      }).join('');
    }
    const value=room===rooms.length?(studio.values.every(row=>row[slot]===studio.values[0][slot])?studio.values[0][slot]:-1):studio.values[room][slot];
    press('finish',value);find('natural').setAttribute('aria-pressed',String(value===0));
    find('tools').hidden=room!==1||!kitchen?.water||document.documentElement.classList.contains('andando');
    find('space').value=room;find('layer').value=slot;
    find('tip').textContent=slot===3?'Rugs in the house, including the lounge and the rooms upstairs.':'Sets change the five surfaces available in the chosen room.';
  }
  // Small line drawings give each choice a silhouette even in high contrast.
  const shapes={
    bench:['M3 10Q3 6 7 6H37Q41 6 41 10V14H3ZM8 15V20M36 15V20M12 9h1M22 9h1M32 9h1',
      'M4 8Q4 4 9 4H35Q40 4 40 8V19H4ZM4 10H40M13 4V19M31 4V19M21 10V13H23V10',
      'M3 9H41V13H3ZM6 13V20M38 13V20M9 9V13M15 9V13M21 9V13M27 9V13M33 9V13'],
    bed:['M5 18V10Q5 4 10 7Q14 1 19 5Q22 0 25 5Q30 1 34 7Q39 4 39 10V18ZM5 15H39',
      'M5 5H39V18H5ZM6 9H39M6 14H39M15 5V18M29 5V18M22 5V18',
      'M5 5H39V18H5ZM10 5V18M16 5V18M22 5V18M28 5V18M34 5V18'],
    seat:['M14 19L16 12H30L32 19M15 12L12 3H16L18 10H30V12',
      'M12 8Q22 3 32 8V17Q22 21 12 17ZM12 10Q22 14 32 10',
      'M12 8H32V11H12ZM17 11L14 20M27 11L30 20M16 16H28'],
    table:['M4 5Q22 1 40 5V9H4ZM10 9V18H17V9M27 9V18H34V9',
      'M3 5H41V8H3ZM10 8L7 19M34 8L37 19M9 15H35',
      'M4 5Q22 1 40 5V8H4ZM13 8V18H31V8M18 8V18M22 8V18M26 8V18'],
    seating:['M3 16V11Q3 8 7 10V7Q11 2 20 5L22 8Q27 1 37 6V10Q41 9 41 12V16ZM8 12H36',
      'M3 17V9H7V5H37V9H41V17ZM8 13H36M22 5V13M13 9H14M30 9H31',
      'M4 16V9H8V5H36V9H40V16ZM8 9V15M36 9V15M8 12H36M16 5V12M28 5V12'],
    tabletop:['M3 3H41V19H3ZM20 11a6 6 0 1 0 0 .1M34 6L29 14H27M14 11H15',
      'M7 8H26V12Q25 19 17 19Q7 19 7 12ZM27 9Q36 7 31 13L26 15M14 5V2M20 5V2',
      'M4 4Q15 2 22 6Q29 2 40 4V18Q28 16 22 20Q15 16 4 18ZM22 6V20M8 9H17M8 12H17'],
    bath:['M3 6H41V9H3ZM8 9V19M36 9V19M8 16H36M12 6V9M20 6V9M28 6V9',
      'M4 5H40V10H4ZM7 10V19H14V10M30 10V19H37V10',
      'M4 5H40V8H4ZM8 8V19M36 8V19M10 8V19M34 8V19']
  };
  const chooseRoom=id=>{
    if(!Object.hasOwn(upstairs,id))return;
    furnitureRoom=id;room=zones.indexOf(id);
    lampId=Math.max(0,lamps.findIndex(v=>v.room===room));
  };
  function renderFurniture(){
    const group=E.upperFurniture,host=find('models');
    for(const name of ['tour','defaults','upper'])find(name).disabled=!group;
    if(!group){find('revert').disabled=true;return}
    find('upper').value=furnitureRoom;
    if(host.dataset.room!==furnitureRoom){
      host.dataset.room=furnitureRoom;
      host.innerHTML=group.groups.filter(v=>v.room===furnitureRoom).map(({key,title,labels})=>{
        const paths=shapes[key.split('-').at(-1)];
        return '<fieldset><legend>'+title+'</legend><div>'+labels.map((label,n)=>
          '<button type="button" data-piece="'+key+'" data-model="'+n+'"><svg viewBox="0 0 44 22" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'+label+'</button>'
        ).join('')+'</div></fieldset>';
      }).join('');
    }
    host.querySelectorAll('[data-piece]').forEach(b=>b.setAttribute('aria-pressed',String((E.upperSelection[b.dataset.piece]||0)===Number(b.dataset.model))));
    find('revert').disabled=!lastFurniture;
    const note='Combine colours and fabrics under Materials.';
    find('guide').textContent=furnitureRoom==='salaAlta'
      ? ['Close the panel and tap the record to hear Sea Breeze.',
        'Close the panel and tap the teapot to make tea.',note][E.upperSelection.tabletop||0] : note;
  }
  function viewPiece(key){
    const api=window.casa;
    if(!api?.paseo)return;
    chooseRoom(furnitureRoom);
    api.paseo.go(furnitureRoom);
    const nearTable=key==='tabletop', bathroom=key==='bath';
    if(nearTable||bathroom){
      api.camara.poner({modo:'pie',fijo:true,cam:nearTable?[.55,4.4,1.14]:[3.35,4.32,1.95],
        mira:nearTable?[-.96,3.79,3.12]:[1.94,3.74,3.02],fov:nearTable?57:63,fovMovil:84});
      api.refrescar();
    }
    // The first transition into walking mode closes Settings. Keep editing.
    if(panel.hidden)openButton.click();
    show('muebles');
    const focus=key?find('models').querySelector('[data-piece="'+key+'"][aria-pressed=true]'):find('tour');
    focus?.focus({preventScroll:true});
    if(key)focus?.scrollIntoView({block:'nearest'});
  }
  function useFurniture(values){
    E.upperSelection=values;E.upperFurniture?.select(values);
    E.renderer.shadowMap.needsUpdate=true;save();
  }
  find('upper').onchange=e=>{chooseRoom(e.target.value);viewPiece()};
  find('tour').onclick=()=>viewPiece();
  find('models').onclick=e=>{
    const b=e.target.closest('[data-piece]');if(!b)return;
    const {piece,model}=b.dataset;
    if((E.upperSelection[piece]||0)!==Number(model)){
      lastFurniture={values:E.upperSelection,piece,room:furnitureRoom};
      useFurniture({...E.upperSelection,[piece]:Number(model)});
    }
    viewPiece(piece);
  };
  find('revert').onclick=()=>{
    if(!lastFurniture)return;
    const {values,piece,room:id}=lastFurniture;lastFurniture=null;
    chooseRoom(id);useFurniture(values);viewPiece(piece);
  };
  find('defaults').onclick=()=>{
    if(!E.upperFurniture)return;
    const values={...E.upperSelection};
    lastFurniture={values:E.upperSelection,room:furnitureRoom};
    for(const g of E.upperFurniture.groups)if(g.room===furnitureRoom)delete values[g.key];
    useFurniture(values);viewPiece();
  };
  function render(){
    if(tab==='muebles')renderFurniture();
    renderSamples();
    editor.querySelectorAll('[data-pane]').forEach(el=>el.hidden=tab!==el.dataset.pane);
    press('tab',tab);press('season',season);press('swatch',wall().color);press('print',wall().pattern);press('bulb',light().color);
    find('room').value=room;find('lamp').value=lampId;
    find('paint').value=wall().color;find('bulb').value=light().color;
    find('toggle').textContent=light().on?'Turn lamp off':'Turn lamp on';
    find('toggle').setAttribute('aria-pressed',String(light().on));
    const status=tab==='luz'?(light().on?'On':'Off'):'Virtual house';
    find('status').textContent=status+(canSave?' · Saved here':' · This session only');
  }
  // Offset only the editing camera on narrow phones. The world coordinates,
  // walking position and the lens after closing the drawer stay unchanged.
  let shifted=false;
  function frame(){
    if(!panel.hidden&&!editor.hidden&&tab==='muebles'&&innerWidth<=820&&innerHeight>520){
      const dy=Math.round((innerHeight-panel.getBoundingClientRect().top)*.48);
      E.camera.setViewOffset(innerWidth,innerHeight,0,dy,innerWidth,innerHeight);
      shifted=true;draw();
    }else if(shifted){
      E.camera.clearViewOffset();shifted=false;draw();
    }
  }
  window.addEventListener('resize',frame);
  cleanup.push(()=>window.removeEventListener('resize',frame));
  function show(next='pared'){
    if(panel.hidden)openButton.click();
    panel.classList.add('dec-active');editor.hidden=false;tab=next;
    panel.scrollTop=0;render();frame();
  }
  function enter(){
    const here=roomOf();room=here===-1?rooms.length:here;
    lampId=Math.max(0,lamps.findIndex(l=>l.room===room));
    show();find('room').focus({preventScroll:true});
  }
  function leave(){
    panel.classList.remove('dec-active');editor.hidden=true;frame();
  }
  const observer=new MutationObserver(()=>{if(panel.hidden)leave()});
  observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
  launch.onclick=enter;
  // Changing view should never leave the previous room selected by accident.
  const navigation=document.getElementById('espacios');
  const onNavigate=()=>{if(!editor.hidden&&!panel.hidden){leave();openButton.click()}};
  navigation.addEventListener('click',onNavigate);
  cleanup.push(()=>navigation.removeEventListener('click',onNavigate));
  const shortcut=e=>{
    if(e.code!=='KeyB'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
       e.target.closest?.('input,select,textarea,[contenteditable]')||document.querySelector('dialog[open]'))return;
    e.preventDefault();
    if(!editor.hidden&&!panel.hidden)find('close').click();else enter();
  };
  window.addEventListener('keydown',shortcut);
  cleanup.push(()=>{observer.disconnect();window.removeEventListener('keydown',shortcut);leave();style.remove();launch.remove();editor.remove()});
  find('close').onclick=()=>{leave();openButton.click();openButton.focus()};
  find('back').onclick=()=>{leave();launch.focus()};
  function save(){sync();persist();render()}
  function setWall(props){
    paint.forEach((value,i)=>{
      if(i===room||room===rooms.length)paint[i]=props?{color:'#fff8ec',pattern:0,...value,...props}:null;
    });
    save();
  }
  function setLight(props){lights[lampId]=props?{...light(),...props}:null;save()}
  find('room').onchange=e=>{room=+e.target.value;lampId=Math.max(0,lamps.findIndex(v=>v.room===room));render()};
  find('space').onchange=find('room').onchange;
  find('layer').onchange=e=>{slot=+e.target.value;render()};
  find('natural').onclick=()=>{studio.apply(room,slot,0);save()};
  find('material-reset').onclick=()=>{studio.apply(room,'all');save()};
  find('lamp').onchange=e=>{lampId=+e.target.value;room=lamps[lampId].room;render()};
  find('paint').oninput=e=>setWall({color:e.target.value});
  find('bulb').oninput=e=>setLight({color:e.target.value,on:true});
  find('toggle').onclick=()=>setLight({on:!light().on});
  find('wall-reset').onclick=()=>setWall(null);
  find('light-reset').onclick=()=>setLight(null);
  find('reset').onclick=()=>{paint.fill(null);lights.fill(null);studio.apply(rooms.length,'all');kitchen?.water?.(false);season=0;lastFurniture=null;useFurniture({});climate();say('Original decoration')};
  editor.addEventListener('click',event=>{
    const d=event.target.closest('button')?.dataset;if(!d)return;
    if(d.tab==='muebles'&&Object.hasOwn(upstairs,zones[room]))furnitureRoom=zones[room];
    if(d.tab)show(d.tab);
    if(d.detail&&window.casa&&!window.casa.paseo?.activo){
      const water=d.detail==='filter',cam=water?[3.44,1.34,3.46]:[3.68,1.35,2.265],mira=water?[4.337,1.12,4.185]:[4.53,1.118,1.675];
      find('close').click();
      window.casa.ir('cocina',true);
      window.casa.camara.poner({modo:'pie',nombre:water?'Filter':'Coffee maker',cam,mira,fov:42,fovMovil:59});
      window.casa.refrescar();say(water?'Tap the filter to pour water':'Tap the coffee maker to brew');
    }
    if(d.finish){studio.apply(room,slot,+d.finish);save()}
    if(d.scheme){studio.apply(room,'set',+d.scheme);save()}
    if(d.swatch)setWall({color:d.swatch});
    if(d.print)setWall({pattern:+d.print});
    if(d.bulb)setLight({color:d.bulb,on:true});
    if(d.season){season=+d.season;save();climate();say(season?'Simulated season · '+seasons[season][0]:'Demo weather')}
  });
  lamps.forEach(({room:r,name,p,size},id)=>{
    target(zones[r],p,size,()=>(lights[id]?.on===false?'Turn on · ':'Turn off · ')+name,()=>{
      lampId=id; room=r; setLight({on:!light().on});
      // The live status below follows both direct clicks and colour swatches.
      show('luz');
    },5.4);
  });
  sync(); if(season)climate();
  function preview(key){
    const option=E.upperFurniture?.groups.find(v=>v.key===key);
    if(!option)return;
    chooseRoom(option.room);viewPiece(option.key);
  }
  return {patch,update,enter,preview,get season(){return seasons[season][0]}};
}
