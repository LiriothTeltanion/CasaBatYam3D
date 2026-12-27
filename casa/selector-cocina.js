/* The existing walk controls still own the canvas, joystick and E key. */
export function selectorCocina(app,zones,api){
 const root=document.createElement('section')
 root.id='by-cuisine';root.hidden=true;root.setAttribute('aria-label','Kitchenware')
 root.innerHTML=`<style>
 #by-cuisine{position:fixed;top:80px;right:max(16px,env(safe-area-inset-right));z-index:5;color:#fff5dc;font:500 14px/1.25 system-ui,sans-serif;text-align:right;max-width:calc(100vw - 24px);pointer-events:auto}
 #by-cuisine[hidden],#by-cuisine [hidden],.foto #by-cuisine,body:has(dialog[open]) #by-cuisine,body:has(#panel:not([hidden])) #by-cuisine{display:none}
 #by-cuisine button,#by-cuisine article{box-sizing:border-box;margin:0;border:1px solid #ffe8ba5e;border-radius:24px;background:#16343b;color:inherit;box-shadow:0 3px 16px #18180f42,inset 0 1px #ffefbf21}
 #by-cuisine button{cursor:pointer;min-height:42px;font:inherit;font-weight:600;padding:8px 13px;touch-action:manipulation}
 #by-cuisine button:focus-visible{outline:3px solid #ffdb8d;outline-offset:1px}
 #by-cuisine article{padding:12px;margin-top:7px;width:min(340px,calc(100vw - 30px));max-height:calc(100dvh - 200px);overflow:auto;text-align:left;overscroll-behavior:contain}
 #by-cuisine article div{display:grid;grid-template-columns:1fr 1fr;gap:5px}
 #by-cuisine article button{border-radius:12px;background:#102b3275;font-size:13px;padding:7px;box-shadow:none}
 #by-cuisine article p{margin:12px 4px 8px;font-size:13px}
 #by-cuisine [aria-pressed=true],#by-cuisine button:hover{color:#102f36;background:#f4d497}
 #by-cuisine [data-item][aria-pressed=true]{color:#f3fff4;background:#2e685e}
 @supports(backdrop-filter:blur(10px)){@media(prefers-reduced-transparency:no-preference){
 #by-cuisine>button,#by-cuisine article{background:#112e36df;backdrop-filter:blur(17px) saturate(1.2)}
 }}
 @media(max-width:600px){#by-cuisine{top:116px;right:12px}#by-cuisine button{min-height:44px}#by-cuisine>button{padding-inline:9px;font-size:13px}}
 @media(max-width:365px){#by-cuisine{top:173px}#by-cuisine article{max-height:calc(100dvh - 245px)}}
 @media(max-height:520px){#by-cuisine{top:60px}#by-cuisine article{max-height:calc(100dvh - 130px)}}
 </style>
 <button hidden type="button" data-back>Back</button>
 <button hidden type="button" data-close>Close all</button>
 <button type="button" data-menu aria-controls="by-storage" aria-expanded="false">Drawers</button>
 <article id="by-storage" hidden aria-label="Explore the kitchen">
 <div data-zones></div><p>Choose what to look at closely</p><div data-trays></div></article>`
 document.body.append(root)
 const get=s=>root.querySelector(s),panel=get('article'),toggle=get('[data-menu]'),back=get('[data-back]'),close=get('[data-close]')
 let current='isla',inspecting=false
 function show(value){
  panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value))
 }
 function button(holder,text,kind,id,fn){
  const b=document.createElement('button')
  b.type='button';b.dataset[kind]=id;b.textContent=text;b.onclick=fn;holder.append(b)
  return b
 }
 const items=new Map(),areas=new Map()
 for(const [key,z] of Object.entries(zones)){
   areas.set(key,button(get('[data-zones]'),z.label,'zone',key,()=>{
     current=key;inspecting=false;api.mirar(key);update()
   }))
 }
 for(const u of api.estado){
  items.set(u.id,button(get('[data-trays]'),u.title,'item',u.id,()=>{
   inspecting=true;show(false);api.inspeccionar(u.id);update();toggle.focus()
  }))
 }
 function update(){
  const state=api.estado
  close.hidden=!state.some(u=>u.open)
  back.hidden=!inspecting
  for(const [key,b] of areas)b.setAttribute('aria-pressed',String(current===key))
  for(const u of state){
   const b=items.get(u.id);b.hidden=u.zone!==current;b.setAttribute('aria-pressed',String(u.open))
  }
 }
 back.onclick=()=>{inspecting=false;show(false);api.mirar(current);update()}
 close.onclick=()=>{api.cerrar();if(inspecting)back.click();show(false);toggle.focus()}
 toggle.onclick=()=>show(panel.hidden)
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!root.contains(e.target))show(false)},true)
 root.addEventListener('keydown',e=>{
   if(e.key==='Escape'){show(false);toggle.focus();e.stopPropagation()}
 })
 function visible(){
  const {x,y,z}=app.escena.camera.position
  const here=app.paseo.activo?y<2.75&&x>-.78&&x<4.3&&z>1&&z<4.15:location.hash==='#cocina'
  if(root.hidden===here){root.hidden=!here;if(!here)show(false)}
 }
 visible();update();setInterval(visible,250)
 return {update}
}
