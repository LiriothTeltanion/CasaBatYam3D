// Local right-stick response. Read the browser Gamepad API only; never write to the controller.
const KEY='casa:zona-muerta-derecha', DEFAULT=22;
const $=id=>document.getElementById(id);
const percent=value=>Number.isInteger(value)&&value>=0&&value<=50?value:DEFAULT;
const filter=(v,t)=>Math.sign(v)*Math.max(0,(Math.min(Math.abs(v),1)-t)/(1-t));
function savedValue(){
  try {
    const value=localStorage.getItem(KEY);
    return value!==null&&/^\d+$/.test(value)?percent(Number(value)):DEFAULT;
  } catch { return DEFAULT; }
}

export function crearMando(){
  const slider=$('zona-derecha'),test=$('prueba-mando'),toggle=$('probar-mando');
  const meter=$('senal-mando'),status=$('estado-mando'),signal=$('lectura-mando');
  let threshold=DEFAULT/100,connected=null,last=null,lastTime=0;
  let leftHeld=false,rightHeld=false,inactive=false;

  function setZone(value,persist=true){
    const n=percent(value);
    slider.value=String(n);slider.setAttribute('aria-valuetext',n+' percent');
    $('porcentaje-derecho').textContent=n+' %';threshold=n/100;
    last=null;lastTime=0;
    if(persist){
      try{localStorage.setItem(KEY,String(n));$('memoria-mando').textContent='Saved only for this house, in this browser.'}
      catch{$('memoria-mando').textContent='Available for this session. The browser does not allow saving it.'}
    }
  }
  setZone(savedValue(),false);
  slider.oninput=()=>setZone(+slider.value);
  $('volver-22').onclick=()=>{setZone(DEFAULT);slider.focus()};

  function show(active,focus=true){
    test.hidden=!active;
    toggle.setAttribute('aria-expanded',String(active));
    toggle.textContent=active?'Back to the map':'Test gamepad';
    $('mapa').classList.toggle('probando',active);
    $('mapa-titulo').textContent=active?'Test gamepad':'Map and places';
    if(active){
      connected=last=null;lastTime=0;
      $('mapa').scrollTop=0;
      render(read(),true);
      if(focus)slider.focus();
    }else if(focus)toggle.focus();
  }
  toggle.onclick=()=>show(test.hidden);
  function read(){
    if(inactive||document.hidden)return null;
    try{return Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard'&&p.axes?.length>=4)||null}
    catch{return null}
  }
  // Filter each axis before combining it with keyboard input. A 19% offset on either
  // or both axes remains still at 22%. The full excursion still reaches 100%.
  function axis(pad,i) {
    const raw=Number(pad?.axes[i]);
    return Number.isFinite(raw)?filter(raw,i<2?.16:threshold):0;
  }
  function render(pad,force=false){
    if(test.hidden)return;
    const t=performance.now(),ok=!!pad;
    if(ok!==connected){
      connected=ok;
      status.textContent=ok?'Gamepad detected':'Press a button on a compatible gamepad to connect it.';
      signal.hidden=meter.hidden=!ok;
      last=null;
    }
    if(!ok)return;
    if(!force&&last!==null&&t-lastTime<110)return;
    lastTime=t;
    const level=Math.max(Math.abs(axis(pad,2)),Math.abs(axis(pad,3)));
    // The readout is deliberate and coarse. Do not show raw jitter or hardware identifiers.
    const n=level<.02?0:Math.max(5,Math.round(level*20)*5);
    if(n===last)return;
    last=n;meter.value=n;signal.textContent=n?'Camera turn · '+n+' %':'At rest';
  }
  function rearm(){
    leftHeld=rightHeld=true;
  }
  // A held stick may have been used to inspect the response or left off-centre while
  // focus was elsewhere. Wait for neutral independently on each side before moving.
  function motion(pad) {
    // A missing sample is not evidence that the player released a held stick.
    if(!pad)return [0,0,0,0];
    const x=axis(pad,0),z=axis(pad,1),yaw=axis(pad,2),pitch=axis(pad,3);
    if(!x&&!z)leftHeld=false;
    if(!yaw&&!pitch)rightHeld=false;
    return [leftHeld?0:x,leftHeld?0:z,rightHeld?0:yaw,rightHeld?0:pitch];
  }
  function command(i){
    if(i===2){show(test.hidden);return true}
    if(test.hidden)return false;
    if(i===1)show(false);
    if(i===14||i===15)setZone(Math.max(0,Math.min(50,+slider.value+(i===14?-1:1))));
    return true;
  }
  return {read,render,command,show,motion,rearm,get testing(){return !test.hidden},
    suspend(){inactive=true;rearm();render(null,true)},
    resume(){inactive=false;rearm()}
  };
}

