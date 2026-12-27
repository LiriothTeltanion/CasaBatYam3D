// A local event recorder, using the same synthesized mono
// samples for monitored hits, take playback and PCM export. No device input.
import {partitura,tone} from './partitura.js';
const rate=48000,pi=Math.PI;
// A pick attack with decaying harmonics, and a slow, detuned pad.
// Generate each requested pitch once and reuse its PCM for the export.
function melodic(i) {
  const bass=i<18, duration=bass?1.38:2.05, base=440*2**((tone(i)-69)/12);
  const pcm=new Float32Array(Math.ceil(duration*rate));
  let phase=0;
  for(let j=0;j<pcm.length;j++){
    const t=j/rate;
    phase+=2*pi*base*(1+(bass?.011*Math.exp(-55*t):.0018*Math.sin(2*pi*4*t)))/rate;
    const fade=Math.min(1,t/(bass?.003:.042),(duration-t)/.075);
    const wave=bass?Math.sin(phase)+.61*Math.sin(phase*2)*Math.exp(-2*t)+
       .23*Math.sin(phase*3.002)*Math.exp(-4*t)+.27*Math.sin(phase*11.1)*Math.exp(-40*t):
       .74*Math.sin(phase)+.43*Math.sin(phase*1.004)+.3*Math.sin(phase*1.995)+.22*Math.sin(phase*3.003)*Math.exp(-2*t);
    pcm[j]=.28*fade*wave*Math.exp(-t*(bass?3.6:1.81));
  }
  return pcm;
}
function sample(id){
  if(id>=9)return melodic(id);
  const length=[.86,.48,.72,.81,.9,.17,1.76,2.1,.66][id];
  const pcm=new Float32Array(Math.ceil(rate*length));
  let phase=0,seed=id+1997,prev=0,smooth=0;
  for(let i=0;i<pcm.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    smooth+=.47*(white-smooth);
    const edge=white-prev;prev=white;
    if(id<5){
      const root=[53,179,143,117,86][id];
      const pitch=root*(1+Math.exp(-t*(id===0?39:24))*(id===0?2.9:.29));
      phase+=pitch*2*pi/rate;
      const ring=Math.sin(phase)+.28*Math.sin(phase*1.539)+.085*Math.sin(phase*2.53);
      const body=ring*Math.exp(-t*(id===1?22:8.2));
      pcm[i]=.47*body+smooth*.66*Math.exp(-116*t)+(id===1?.39*(white-smooth*.24)*Math.exp(-14*t):0);
    }else{
      // Inharmonic partials above the filtered stick noise.
      const f=2*pi*t*[0,0,0,0,0,3670,1521,1120,2530][id];
      const metal=Math.sin(f)+Math.sin(f*1.387)+Math.sin(f*2.397)+Math.sin(f*3.018);
      pcm[i]=(.135*edge+.096*white+.029*metal)*Math.exp(-6.7*t/length)
        +.24*white*Math.exp(-115*t);
    }
    pcm[i]*=Math.min(1,i/20);
  }
  return pcm;
}
function wav(samples){
  const raw=new ArrayBuffer(44+samples.length*2),view=new DataView(raw);
  const text=(offset,s)=>Array.from(s).forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
  const u16=(p,v)=>view.setUint16(p,v,true),u32=(p,v)=>view.setUint32(p,v,true);
  text(0,'RIFF');u32(4,raw.byteLength-8);text(8,'WAVEfmt ');u32(16,16);
  u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
  text(36,'data');u32(40,samples.length*2);
  for(let i=0;i<samples.length;i++)view.setInt16(44+2*i,Math.round(32767*Math.max(-1,Math.min(1,samples[i]))),true);
  return new Blob([raw],{type:'audio/wav'});
}
export function toma(change,report){
  const samples=[],buffers=[],voices=new Set();
  let ac,master,active=false,events=[],previous=[],zero=0,timeout,playback;
  const get=i=>samples[i]??=sample(i);
  function start(){
    try{
      if(!ac){
        ac=new AudioContext({latencyHint:'interactive'});
        master=ac.createGain();master.gain.value=.63;master.connect(ac.destination);
      }
      if(ac.state==='suspended')ac.resume().catch(()=>report('The browser paused the audio. Tap again.'));
      return true;
    }catch{report('Audio is not available in this browser');return false;}
  }
  function asBuffer(pcm){
    const b=ac.createBuffer(1,pcm.length,rate);
    b.getChannelData(0).set(pcm);return b;
  }
  function sound(buffer){
    const source=ac.createBufferSource();source.buffer=buffer;source.connect(master);
    if(voices.size>=24)voices.values().next().value.stop();
    voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();if(playback===source){playback=null;change()}};
    source.start();return source;
  }
  function finish(){
    clearTimeout(timeout);active=false;
    if(!events.length)events=previous;
    previous=[];change();
  }
  function stop(){
    if(playback){playback.stop();playback=null}
    if(active)finish();
    change();
  }
  function record(){
    if(active){finish();return;}
    if(!start())return;
    stop();previous=events;events=[];active=true;zero=performance.now();
    timeout=setTimeout(finish,30000);change();
  }
  function hit(i){
    if(!start())return false;
    if(active){
      const ms=Math.round(performance.now()-zero);
      if(ms<=30000&&events.length<384)events.push({i,ms});
      else finish();
    }
    sound(buffers[i]??=asBuffer(get(i)));change(i);return true;
  }
  function mix(){
    const origin=events[0].ms;
    const plan=events.map(({i,ms})=>[get(i),Math.floor((ms-origin)*rate/1000)]);
    const audio=new Float32Array(Math.max(...plan.map(([a,t])=>a.length+t)));
    for(const [a,t] of plan)for(let j=0;j<a.length;j++)audio[j+t]+=a[j];
    for(let i=0;i<audio.length;i++)audio[i]=Math.tanh(audio[i]);
    return audio;
  }
  function play(){
    if(playback){stop();return;}
    if(active||!events.length||!start())return;
    playback=sound(asBuffer(mix()));change();
  }
  function download(format='wav'){
    if(active||!events.length)return;
    const a=document.createElement('a'),url=URL.createObjectURL(format==='mid'?partitura(events):wav(mix()));
    a.href=url;a.download='bat-yam-sea-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+format;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop();for(const source of voices)source.stop();}
  });
  return {record,hit,play,stop,download,bus:()=>start()?master:null,get count(){return events.length},
    get active(){return active},get playing(){return !!playback},get context(){return ac?.state||'idle'}};
}
