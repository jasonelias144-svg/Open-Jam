/* The instrument shelf. Everything is synthesized on demand. No sound fonts. */
(function(G){
'use strict';
const J=G.OpenJam,{freq,clip}=J;
const rate=24000, TAU=2*Math.PI;
function noise(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/2147483648-1}}
function string(n,bright=false){
  // A struck, damped loop with a fractional delay and two fixed body modes.
  const f=freq(n),z=rate/f-.5,k=Math.floor(z),mix=z-k;
  const r=noise(n*314+31),a=new Float32Array(Math.ceil(2.6*rate));
  const q=new Float32Array(k+2);let x=0,avg=0;
  for(let i=0;i<q.length;i++){x=.54*x+.46*r();q[i]=x;avg+=x}
  for(let i=0;i<q.length;i++)q[i]-=avg/q.length;
  let j=0,sm=0,peak=0;
  for(let i=0;i<a.length;i++){
    const t=i/rate,w=(j+2)%q.length,u=(j+1)%q.length;
    const x=q[w]*(1-mix)+q[u]*mix;
    const y=q[u]*(1-mix)+q[j]*mix;
    q[j]=(x+y)*.5*Math.exp(-(bright?3.4:2.4)/f);
    j=(j+1)%q.length;
    sm+=.32*(x-sm);
    const attack=(1-Math.exp(-t*1100));
    a[i]=attack*(.57*x+.45*sm+.043*Math.sin(TAU*f*t)*Math.exp(-t*2.9)
      +.038*(Math.sin(TAU*99*t)+.68*Math.sin(TAU*204*t))*Math.exp(-t*41)
      +.048*r()*Math.exp(-t*173));
    peak=Math.max(peak,Math.abs(a[i]))
  }
  for(let i=0;i<a.length;i++)a[i]*=.78/peak;
  return a;
}
function percuss(id,n){
  const length={kick:.51,snare:.32,hat:.17,open:.39,rim:.115,tom:.45}[id];
  const a=new Float32Array(Math.floor(rate*length)),r=noise(n*8191+17);
  let low=0,mid=0,last=0;
  for(let i=0;i<a.length;i++){
    const t=i/rate, z=r();
    low+=.18*(z-low);mid+=.67*(z-mid);
    const h=(z-last)*.7;last=z;
    if(id==='kick')a[i]=.81*Math.sin(TAU*(54*t+1.46*(1-Math.exp(-80*t))))*Math.exp(-11.7*t)+.09*h*Math.exp(-111*t);
    else if(id==='snare')a[i]=.68*(mid-low)*Math.exp(-16*t)+(.32*Math.sin(TAU*(188*t+.4*(1-Math.exp(-92*t))))+.15*Math.sin(TAU*325*t))*Math.exp(-33*t);
    else if(id==='rim')a[i]=.46*(Math.sin(TAU*439*t)+.43*Math.sin(TAU*1232*t)+.54*h)*Math.exp(-69*t);
    else if(id==='tom')a[i]=.69*Math.sin(TAU*(freq(n)*t+.69*(1-Math.exp(-75*t))))*Math.exp(-10*t)+.14*mid*Math.exp(-53*t);
    else a[i]=(.27*h+.045*(Math.sin(TAU*6175*t)+Math.sin(TAU*7550*t)+Math.sin(TAU*8983*t)))*Math.exp((id==='hat'?-43:-14)*t);
    a[i]*=Math.min(1,i/11,(a.length-1-i)/82)
  }return a
}
const bank=new Map();
function source(id,n){
  const key=id+'_'+n;if(bank.has(key))return bank.get(key);
  let a;
  if(id==='guitar')a=string(n);
  else if(['kick','snare','hat','rim','tom','open'].includes(id))a=percuss(id,n);
  else {
    a=new Float32Array(rate*3);
    const f=freq(n),r=noise(n*14567),m=id==='piano',h=id==='harpsichord',o=id==='organ';
    const gains=m?[.69,.27,.16,.092,.064,.026,.025]:h?[.59,.31,.06,.2,.18,.055,.11,.1,.038]:o?[.61,.28,.036,.16,.079,.02]:[.57,.12,.14,.04,.042];
    for(let k=1;k<=gains.length;k++){
      const partial=TAU*f*k*(m?Math.sqrt(1+.00015*k*k):1)/rate;
      if(partial>2.76)continue;
      const slope=m?(1.58+.5*k):h?(3.1+.45*k):o?.04:.32+k*.26;
      const ratio=Math.exp(-slope/rate);
      let level=gains[k-1]*.60;
      for(let i=0;i<a.length;i++,level*=ratio){
        const angle=i*partial;
        a[i]+=level*(Math.sin(angle)+
          (k<3?(o?.11:m?.245:h?.08:.38)*Math.sin(angle*(o?1.001:m?.9987:h?1.002:1.003)):0));
      }
    }
    for(let i=0;i<a.length;i++){
      const t=i/rate;
      a[i]=(a[i]+(h?.092:m?.034:.006)*r()*Math.exp(-96*t))*
        (1-Math.exp(-(o?38:h?1700:m?650:17)*t));
    }
  }
  if(bank.size>=74)bank.delete(bank.keys().next().value);
  bank.set(key,a);return a;
}
function event(voice,n,time,dur,vol,pan=0,source='partner'){
  return {voice,n,time,dur,vol,pan,source}
}
function fade(e){
  return Math.min(e.dur*.46,{guitar:.097,organ:.079,piano:.124,harpsichord:.037,synth:.207}[e.voice]||.04);
}
function render(events,length,stereo=false){
  const samples=Math.ceil(rate*length),out=new Float32Array(samples*(stereo?2:1));
  for(const e of events){
    const x=source(e.voice,e.n),start=Math.round(rate*e.time),num=Math.min(x.length,Math.ceil(rate*e.dur),samples-start);
    const f=fade(e)*rate,pl=Math.sqrt((1-e.pan)/2),pr=Math.sqrt((1+e.pan)/2);
    for(let i=Math.max(0,-start);i<num;i++){
      const v=e.vol*x[i]*Math.min(1,(num-i-1)/f);
      if(stereo){out[(start+i)*2]+=pl*v;out[(start+i)*2+1]+=pr*v}
      else out[start+i]+=v;
    }
  }return out;
}
// Original miniature, played on the same dry path the detector receives.
// Offset from the first pluck, in actual seconds. The drummer cannot see this score.
function guitarTake(beats=4){
  const shapes={
    14:[50,57,62,65],10:[46,53,58,62,65],5:[41,48,53,57,60,65],0:[48,52,55,60,64],
    19:[43,50,55,58,62,67],9:[45,52,57,61,64],21:[45,52,57,60,64]
  };
  const chords=[14,14,10,5,0,19,9,14,10,5,0,14,19,14,9,14];
  const pace=[88,88,88,89,90,91,92,93,94,94,93,92,91,90,89,88];
  const rows=[],events=[],bars=[],r=noise(1214);
  let now=.23;
  chords.forEach((c,i)=>{
    const s=shapes[c],sec=60/pace[i];bars.push({time:now,c,sec});
    const pluck=(n,b,h,v)=>{
      const time=now+sec*b+(b>0?.004*r():0);
      events.push(event('guitar',n,time,h*sec,v,.09*r()-.18,'guest'));
    };
    const strum=(b,v,back=false,count=8,dur=1.39)=>{
      const notes=back?s.slice().reverse():s;
      notes.slice(0,count).forEach((note,k)=>pluck(note,b+k*.007/ sec,dur,(k===0?.94:.64)*v*(1+r()*.105)))
    };
    for(let j=0;j<beats;j++)rows.push({t:now+j*sec,bar:i,beat:j,c,sec});
    const phrase=[62,64,65,69,67,65,64,62];
    const top=[69,65,62,69,67,70,69,65,70,69,67,69,70,65,64,62][i];
    if(i===0||i===12){
      for(let j=0;j<beats;j++)strum(j,.34-j*.023,false,8,.95);
    } else if(i===15){
      strum(0,.39,false,7,3.8);pluck(69,.08,2.5,.18);
    } else {
      const thick=[3,4,8,9,10].includes(i);
      strum(0,.33,false,8,1.42);
      if(thick)pluck(s[1],.5,.6,.37);
      pluck(i===1?phrase[0]:top,1,1.04,.44);
      if(thick||i===1)pluck(i===1?phrase[1]:s.at(-1),1.5,.59,.33);
      if(i===5)pluck(62,2.62,1.26,.33);
      if(![5,11].includes(i)){
        if(i===1)pluck(phrase[2],2,1,.45); else strum(2,.275,true,3);
        if(i===1)pluck(69,2.5,1.36,.47);
        if(thick)pluck(top,2.5,.6,.42);
        if(beats===4&&![1,6,7,12,14].includes(i)) {
          pluck(s[0]+(i===4?2:0),3,.74,.42);
          if(i%3)strum(3.52,.19,true,3,.47);
        }
      }
    }
    now+=beats*sec;
  });
  const length=now+.88;
  return {events,rows,bars,beats,length,wave:render(events,length)};
}
Object.assign(J,{rate,noise,source,event,fade,render,guitarTake});
})(globalThis);
