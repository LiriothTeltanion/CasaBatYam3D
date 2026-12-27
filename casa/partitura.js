// Type 0 SMF. At 120 BPM and 500 PPQN a tick lasts 1 ms.
// Align the first hit to the WAV origin and keep every subsequent interval.
// Channel 10, General MIDI percussion. No quantisation or synthetic groove.
const keys=[36,38,50,47,41,42,49,51,55];
// The rack uses two melodic channels. Keep a repeated note on one
// instrument from cutting off the same pitch on another.
const scale=[0,2,3,5,7,8,10,12,14];
export const tone=i=>i<9?keys[i]:(i<18?28:52)+scale[i%9];
export function partitura(hits) {
  if(!hits.length)throw new Error('Empty drum take');
  const notes=[],last=new Map(),origin=hits[0].ms;
  for (const {i,ms} of hits) {
    const channel=i<9?9:i<18?0:1, pitch=tone(i),prior=last.get(i);
    const start=Math.max(ms-origin,prior?prior.start+1:0);
    if(prior)prior.end=Math.min(prior.end,start);
    const note={start,end:start+(i<9?72:i<18?315:550),pitch,channel};
    notes.push(note);last.set(i,note);
  }
  const sorted=notes.flatMap(n=>[[n.start,0x90+n.channel,n.pitch,100],[n.end,0x80+n.channel,n.pitch,0]])
    .sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const track=[0,255,81,3,7,161,32,0,255,88,4,4,2,24,8];
  if(hits.some(h=>h.i>=9))track.push(0,192,33,0,193,89);
  let clock=0;
  for(const [t,on,key,v] of sorted){
    let delta=t-clock;clock=t;
    const vlq=[delta&127];
    while((delta>>>=7)>0)vlq.unshift((delta&127)|128);
    track.push(...vlq,on,key,v);
  }
  track.push(0,255,47,0);
  const n=track.length;
  return new Blob([new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,244,
    77,84,114,107,n>>>24,n>>>16,n>>>8,n,...track])],{type:'audio/midi'});
}

