// Bat Yam, coast centre. All civil times belong to Israel, including on a
// phone used abroad. Use the dated observation first, then a NOAA estimate.
const local = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Jerusalem', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
const parts = value => Object.fromEntries(local.formatToParts(value).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));
const stamp = p => Date.UTC(p.year,p.month-1,p.day);
const civil = t => { const p=parts(t); return p.hour*60+p.minute; };
const rad=Math.PI/180, lat=32.02*rad, lon=34.74;
let cache;
export function solLocal(fecha=new Date()) {
  const p=parts(fecha), day=stamp(p);
  if(cache?.day===day) return cache;
  const base=Date.UTC(p.year,0,1);
  const g=2*Math.PI*(day-base)/(Date.UTC(p.year+1,0,1)-base), {sin,cos,tan,acos}=Math;
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
  const half=4*acos(cos(90.833*rad)/(cos(lat)*cos(decl))-tan(lat)*tan(decl))/rad;
  const noon=720-4*lon-eq, time=t=>civil(day+Math.round(t)*60000);
  return cache={day,salida:time(noon-half),puesta:time(noon+half)};
}
// A simulated dial moves the Moon as well. Resolve UTC using the offset
// at the requested instant, not a hardcoded winter or summer offset.
export function instanteLocal(min, fecha=new Date()) {
  const target=stamp(parts(fecha))+min*60000;
  let ms=target;
  for(let k=0;k<2;k++) {
    const p=parts(ms);
    ms+=target-stamp(p)-(p.hour*60+p.minute)*60000;
  }
  return new Date(ms);
}
export function luzLocal(obs,fecha=new Date()) {
  const approx=solLocal(fecha);
  const read=s=>{
    if(typeof s!=='string')return NaN;
    if(/[Zz]|[+-]\d{2}:?\d{2}$/.test(s)){
      const t=Date.parse(s);
      return Number.isFinite(t)&&stamp(parts(t))===approx.day?civil(t):NaN;
    }
    const m=/^(?:(\d{4}-\d\d-\d\d)[T ])?(\d{1,2}):(\d\d)(?::\d\d)?$/.exec(s);
    if(!m || (m[1] && Date.parse(m[1])!==approx.day)||+m[2]>23||+m[3]>59)return NaN;
    return +m[2]*60 + +m[3];
  };
  const salida=read(obs?.sunrise),puesta=read(obs?.sunset);
  return Math.abs(approx.salida-salida)<55 && Math.abs(approx.puesta-puesta)<55 ?
    {salida,puesta,estimado:false}:{salida:approx.salida,puesta:approx.puesta,estimado:true};
}
// WMO codes are categorical. The visual rain factor is dimensionless,
// never reported as measured millimetres. Precipitation has its own field.
const precipitation={51:.13,53:.22,55:.3,56:.25,57:.4,61:.32,63:.57,65:.92,66:.35,67:.65,80:.34,81:.57,82:1,95:.76,96:.84,97:1,99:1};
const bounded=(x,lo,hi,def=null)=>x!=null && x!=='' && Number.isFinite(+x)?Math.min(hi,Math.max(lo,+x)):def;
export function meteoLocal(c) {
  const code=Number(c?.weatherCode),mm=bounded(c?.precipitation??c?.rain,0,250);
  const lluvia=Math.max(precipitation[code]??0,Math.min(1,Math.sqrt((mm??0)/6)));
  return {lluvia,precipitacion:mm,direccion:bounded(c?.windDirection,0,360),rafaga:bounded(c?.windGusts,0,230),
    visibilidad:bounded(c?.visibility,100,100000),niebla:code===45||code===48};
}
