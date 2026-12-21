/* Score export. A bounded dry mono mix, separate from live Web Audio playback.
   Only the score supplies events. There is no input or microphone argument. */
(function(G){
'use strict';
const J=G.OpenJam;
function mixPhrase(song){
  const rate=J.rate,frames=Math.round(rate*song.length);
  if(!Number.isSafeInteger(frames)||frames<=0||frames>rate*90)throw Error('Choose up to 90 seconds for one WAV.');
  const data=new Float32Array(frames),bank=new Map();
  for(const e of song.events){
    const start=Math.round(e.time*rate),count=Math.min(frames-start,Math.round(e.dur*rate));
    const custom=e.voice==='synth',bass=e.voice==='bass',shape=bass?'bass':song.patch.shape;
    const key=e.voice+':'+e.n;
    if(!bank.has(key)){
      if(bank.size>=48)bank.delete(bank.keys().next().value);
      bank.set(key,custom||bass?J.tone(e.n,shape,bass?1200:song.patch.cut):J.source(e.voice,e.n));
    }
    const pcm=bank.get(key),end=(custom||e.voice==='organ')?count:Math.min(count,pcm.length);
    const f=J.freq(e.n),loop=Math.round(rate*Math.floor(1.75*f)/f),wrap=Math.round(.56*rate)+loop;
    const env=custom?J.envelope(e.dur,song.patch):null,fade=Math.max(1,rate*J.fade(e));
    let segment=1;
    for(let j=0;j<end;j++){
      let gain;
      if(env){
        const t=j/rate;
        while(segment<4&&t>=env[segment][0])segment++;
        const a=env[segment-1],b=env[segment];
        gain=a[1]+(b[1]-a[1])*J.clip((t-a[0])/Math.max(1e-8,b[0]-a[0]),0,1);
      }else gain=Math.min(1,(end-1-j)/fade);
      const index=count>pcm.length&&j>=wrap&&(custom||e.voice==='organ')?wrap-loop+(j-wrap)%loop:j;
      data[start+j]+=pcm[index]*gain*e.vol;
    }
  }
  return data;
}
function phraseWav(song){
  const data=mixPhrase(song),out=new Uint8Array(44+data.length*2),v=new DataView(out.buffer);
  const tag=(at,s)=>{for(let i=0;i<s.length;i++)out[at+i]=s.charCodeAt(i)};
  const u16=(k,x)=>v.setUint16(k,x,true),u32=(k,x)=>v.setUint32(k,x,true);
  tag(0,'RIFF');u32(4,out.length-8);tag(8,'WAVEfmt ');u32(16,16);u16(20,1);
  u16(22,1);u32(24,J.rate);u32(28,J.rate*2);u16(32,2);u16(34,16);
  tag(36,'data');u32(40,out.length-44);
  let peak=.27;
  for(const sample of data)peak=Math.max(peak,Math.abs(sample));
  for(let i=0;i<data.length;i++)v.setInt16(44+2*i,Math.round(30000*data[i]/peak),true);
  return out;
}
Object.assign(J,{mixPhrase,phraseWav});
})(globalThis);
