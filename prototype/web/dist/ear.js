/* Open Jam. Causal analysis, shared by the phone, the demos and the tests.
   All dates here are in the AudioContext time base. No I/O or session store. */
(function(G) {
'use strict';
const J = G.OpenJam = G.OpenJam || {};
const clip=(n,l,h)=>Math.min(h,Math.max(n,l));
const median=a=>{const s=a.slice().sort((x,y)=>x-y),i=s.length>>1;return s.length?(s[i]+s[(s.length-1)>>1])/2:0};
const freq=n=>440*Math.pow(2,(n-69)/12);
const names='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
const chordName=c=>Number.isInteger(c)&&c>=0&&c<24?names[c%12]+(c>=12?'m':''):'';
const triad=c=>[0,c>=12?3:4,7].map(i=>(c%12+i)%12);
const err=(t,p)=>t-Math.round(t/p)*p;
// Find a grid from the past alone. A regular four-stroke pickup can skip
// the slower voting path. Irregular attacks can instead vote for a common pulse.
function pulseFit(h,prior=0){
  const n=h.length;
  if(n<4)return null;
  const end=h[n-1].t;
  const recent=h.slice(-4),gaps=recent.slice(1).map((a,i)=>a.t-recent[i].t);
  const avg=(end-recent[0].t)/3;
  if(avg>=.422&&avg<=1.135&&gaps.every(v=>Math.abs(v-avg)<.103*avg)
      &&(!prior||Math.abs(1-avg/prior)<.13)) {
    const p=avg*.74+median(gaps)*.26;
    return {p,t:end+recent.reduce((s,a,i)=>s+a.t+(3-i)*p-end,0)/4,q:1};
  }
  if(n<6||end-h[0].t<1.77)return null;
  const bins=new Map();
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const dt=2*(h[j].t-h[i].t);
    for(let k=1;k<=Math.min(24,Math.floor(dt/.42));k++){
      const p=dt/k;if(p>1.13)continue;
      const w=(k%2?.78:1)/Math.sqrt(k),b=Math.round(p/.008),a=bins.get(b)||[0,0];
      a[0]+=p*w;a[1]+=w;bins.set(b,a);
    }
  }
  const choices=[...bins.values()].sort((a,b)=>b[1]-a[1]).slice(0,30).map(x=>x[0]/x[1]);
  if(prior)choices.push(prior);
  let best=null;
  for (let p of choices) for (const ref of h.slice(-9)) {
    let close=0,onbeat=0,seen=0,w=0,phase=0,support=0,total=0;
    const span=(end-h[0].t)/p,window=Math.min(.066,.107*p);
    if(span<2.8)continue;
    for(const a of h){
      const d=err(a.t-ref.t,p),power=.65+.35*a.w;
      const match=Math.max(0,1-(d/window)**2);
      const sub=Math.max(0,1-((p/2-Math.abs(d))/window)**2);
      const between=Math.max(0,1-((p/4-Math.abs(d))/(window*.83))**2);
      const align=match+sub+.58*between;
      if(match>.18){seen++;onbeat+=power*match}
      if(align>.15){phase+=err(d,p/4)*align;w+=align}
      support+=power*(match+.94*sub+.50*between);total+=power;
      close+=match;
    }
    if(seen<3||seen/span<.42||support/total<.56)continue;
    const coverage=Math.min(1,close/(span+.37));
    const q=.31*coverage+.59*support/total+.1*onbeat/total;
    const comfort=Math.exp(-4*Math.log(p/.64)**2);
    const score=q+.056*comfort+(prior?.13*Math.exp(-Math.abs(1-p/prior)*15):0);
    if(!best||score>best.score)best={score,p,t:ref.t+phase/w,q};
  }
  return best&&best.q>=(prior?.57:.675)?best:null;
}
class Pulse {
  constructor(){this.reset()}
  reset(){
    this.p=0;this.origin=0;this.q=0;this.h=[];this.last=-Infinity;this.lastBeat=-Infinity;
    this.energy=.5;this.busy=0;this.manual=false;this.large=0;this.total=0;this.revision=0;
  }
  set(t,p,manual=false){
    this.p=clip(p,.33,1.16);this.origin=this.lastBeat=t;this.manual=manual;this.q=1;
    this.large=0; this.revision++;
  }
  anchor(t,p=this.p){return this.origin+Math.round((t-this.origin)/p)*p}
  tick(t){
    if(!this.manual&&this.p&&(t-this.last>this.p*2.75||t-this.lastBeat>this.p*5.5)){
      this.p=this.q=0;this.h=[];this.revision++;this.busy=0;
    }
    if(!this.p&&t-this.last>2.1)this.h=[];
    return this.p>0;
  }
  hit(t,w=.5){
    if(!Number.isFinite(t)||!Number.isFinite(w)||t-this.last<.106)return false;
    this.tick(t); w=clip(w,0,1);
    this.h.push({t,w});this.total++;
    this.h=this.h.filter(a=>a.t>=t-5.6).slice(-26);
    this.last=t; this.energy=.7*this.energy+.3*w;
    if(!this.manual) {
      const fit=pulseFit(this.h,this.p);
      if(!this.p){
        if(fit) {this.set(fit.t+Math.round((t-fit.t)/fit.p)*fit.p,fit.p);this.q=fit.q}
      }else{
        const expected=this.anchor(t),offset=t-expected;
        let updated=this.p;
        if(fit&&Math.abs(1-fit.p/this.p)<.138){
          updated+=clip((fit.p-this.p)*.32,-this.p*.03,this.p*.03);
          this.q=.74*this.q+.26*fit.q;
        }
        if(Math.abs(offset)<.175*this.p){
          const steps=Math.round((t-this.lastBeat)/this.p);
          if(steps>0&&steps<=3){
            const d=(t-this.lastBeat)/steps-this.p;
            if(Math.abs(d)<this.p*.135)updated+=d*.105;
          }
          this.origin=expected+offset*.34;this.lastBeat=t;this.large=0;
          this.q=Math.min(1,this.q+.08)
        }else{
          this.origin=expected;
          if(Math.abs(offset)<.36*this.p){this.q*=.90;this.large++}
        }
        this.p=clip(updated,.33,1.16);
        if(this.large>=2&&this.h.length>=5){
          const alt=pulseFit(this.h.slice(-6),0);
          if(alt&&alt.q>.84&&Math.abs(alt.p/this.p-1)>.14)this.set(alt.t,alt.p)
        }
      }
    }
    if(this.p){
      const curr=this.h.filter(a=>a.t>t-3.97*this.p);
      this.busy=clip((curr.length-4)/4,0,1)
    }
    return true;
  }
  get bpm(){return this.p?60/this.p:0}
}
// Reusable radix-two spectrum. Input is windowed, never forwarded to the speakers.
class Spectrum {
  constructor(n,size){
    this.n=n; this.size=size;
    this.a=new Float32Array(n);this.b=new Float32Array(n);this.out=new Float32Array(n/2);
    this.cos=Float32Array.from(this.out,(_,i)=>Math.cos(-2*Math.PI*i/n));
    this.sin=Float32Array.from(this.out,(_,i)=>Math.sin(-2*Math.PI*i/n));
    this.win=Float32Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/size));
    this.idx=Uint16Array.from({length:n},(_,i)=>{let u=0;for(let k=n;k>1;k>>=1){u=u*2+(i&1);i>>=1}return u});
  }
  of(buf,pos){
    const {n,size,a,b,win,idx,cos,sin,out}=this;
    a.fill(0);b.fill(0);
    for(let i=0;i<size;i++)a[idx[i]]=win[i]*buf[(pos+i)%size];
    for(let k=1;k<n;k*=2){
      const step=n/(2*k);
      for(let j=0;j<n;j+=k*2){
        for(let t=0;t<k;t++){
          const q=t*step,r=j+t,m=r+k;
          const u=a[m]*cos[q]-b[m]*sin[q],v=a[m]*sin[q]+b[m]*cos[q];
          a[m]=a[r]-u;b[m]=b[r]-v;a[r]+=u;b[r]+=v;
        }
      }
    }
    for(let i=0;i<n/2;i++)out[i]=Math.sqrt(a[i]*a[i]+b[i]*b[i])/size;
    return out
  }
}
Object.assign(J,{clip,median,freq,names,chordName,triad,err,pulseFit,Pulse,Spectrum});
})(globalThis);
(function(G) {
'use strict';
const J=G.OpenJam,{Pulse,Spectrum,clip,triad,median,freq}=J;
// Sparse spectral peaks are folded into pitch classes. Require root, third
// AND fifth and a margin over the runner-up. Extended chords are ambiguous.
function recognize(spec,rate,n=4096){
  let hi=0; const peaks=[],bin=rate/n;
  for(let i=Math.floor(71/bin);i<Math.min(spec.length-1,1320/bin);i++) {
    if(spec[i]<.00015||spec[i]<=spec[i-1]||spec[i]<spec[i+1])continue;
    const x=spec[i-1],y=spec[i],z=spec[i+1];
    const f=bin*(i+.5*(x-z)/(x+z-2*y));
    const ex=69+12*Math.log2(f/440),note=Math.round(ex);
    if(Math.abs(note-ex)>.42||note<38||note>87)continue;
    hi=Math.max(hi,y);peaks.push({f,note,y});
  }
  if(hi<.00048)return null;
  const pcs=new Float32Array(12);
  let bass=null;
  for(const {f,note,y} of peaks){
    if(y<.085*hi)continue;
    const overtone=peaks.find(p=>p.f<f*.57&&p.y>=y*.58&&Math.abs(f/p.f-Math.round(f/p.f))<.035);
    if(bass==null&&y>=.16*hi)bass=note%12;
    const harmonic=overtone&&note%12!==overtone.note%12;
    const w=Math.pow(y/hi,.69)*(harmonic?.16:1)*(note>=77?.7:1);
    pcs[note%12]=Math.max(pcs[note%12],w);
  }
  const total=pcs.reduce((a,b)=>a+b,0);
  if(total<1.57)return null;
  const rank=[];
  for(let c=0;c<24;c++){
    const keys=triad(c),a=pcs[keys[0]],b=pcs[keys[1]],d=pcs[keys[2]];
    const min=Math.min(a,b,d),share=(a+b+d)/total;
    const score=share+min*.28+(bass===c%12?.043:0);
    rank.push({c,score,min,share})
  }
  rank.sort((a,b)=>b.score-a.score);
  const best=rank[0],edge=best.score-rank[1].score;
  return best.share>.70&&best.min>.195&&edge>.107?best.c:null;
}
class Ear {
  constructor(rate,{onHit=()=>{},onHarmony=()=>{},harmonic=false,sensitivity=1}={}){
    this.rate=rate;this.ds=Math.max(1,Math.round(rate/12000));
    this.sr=rate/this.ds; this.sum=0; this.count=0;
    this.f=new Spectrum(256,256);this.old=new Float32Array(128);
    this.a=new Float32Array(256);this.i=0;this.win=0;
    this.flux=[];this.t=-100;this.floor=.00009;this.hitRms=0;this.level=0;
    this.x1=0; this.y1=0;this.l0=0;this.warming=true;this.pending=null;this.l1=0;this.pr=0;this.onHit=onHit;
    this.onHarmony=onHarmony; this.sensitivity=sensitivity;
    this.setHarmony(harmonic);
  }
  setHarmony(active){
    this.harmonic=active;this.note=null;this.probation=null;
    this.lastGood=-Infinity;this.j=0;this.skip=0;this.sampleCount=0;
    this.ch=active?new Spectrum(4096,1024):null;
    this.b=active?new Float32Array(1024):null;
  }
  push(data,time){
    for(let k=0;k<data.length;k++){
      this.sum+=data[k];
      if(++this.count<this.ds)continue;
      const x=this.sum/this.ds;this.sum=0;this.count=0;
      const y=x-this.x1+.979*(this.y1||0);this.x1=x;this.y1=Number.isFinite(y)?y:0;
      const s=clip(this.y1,-1,1);
      this.a[this.i]=s;this.i=(this.i+1)%256;
      if(++this.win%64===0)this.measure(time+k/this.rate);
      if(this.harmonic&&this.win%2===0){
        this.b[this.j]=s;this.j=(this.j+1)%1024;
        if(++this.sampleCount>=1024&&this.sampleCount%384===256){
          const t=time+k/this.rate, c=recognize(this.ch.of(this.b,this.j),this.sr/2);
          if(c!==null&&c===this.probation){
            this.lastGood=t;
            if(c!==this.note){this.note=c;this.onHarmony(c,t)}
          }else if(t-this.lastGood>.29&&this.note!=null){this.note=null;this.onHarmony(null,t)}
          this.probation=c;
        }
      }
    }
  }
  measure(t){
    const a=this.f.of(this.a,this.i);
    let rms=0,flux=0;
    for(let i=0;i<256;i++)rms+=this.a[i]**2;
    rms=Math.sqrt(rms/256);
    this.level=Math.max(rms,this.level*.931);
    this.floor+= (rms-this.floor)*(rms<this.floor?.055:.00072);
    const k=1/Math.max(.000025,.013*this.floor,.002*rms);
    for(let i=1;i<114;i++){
      const l=Math.log1p(k*a[i]),d=l-this.old[i];this.old[i]=Math.max(l,.941*this.old[i]);
      if(d>0)flux+=d*d*(i<30?1.28:.74);
    }
    const av=this.flux.reduce((s,x)=>s+x,0)/Math.max(1,this.flux.length);
    const threshold=(.86+av*3.20)/this.sensitivity;
    const pass=this.l1>=flux&&this.l1>this.l0&&this.l1>threshold&&(this.win>128);
    const when=t-172/this.sr;
    if(this.pending&&when-this.pending.t>.058){
      const m=this.pending;this.pending=null;this.t=m.t;
      this.onHit(m.t,m.w,m.f);
    }
    if(pass&&when-this.t>.104&&Math.max(rms,this.pr)>.00094/this.sensitivity&&
       rms>this.floor*.78/Math.sqrt(this.sensitivity)){
      if(!this.pending||this.l1>this.pending.f)this.pending={t:when,f:this.l1,w:clip((Math.log10(rms)+3.4)/2.55,.04,1)};
      
    }
    this.l0=this.l1;this.l1=flux;this.pr=rms;
    this.flux.push(flux);if(this.flux.length>48)this.flux.shift();
  }
}
Object.assign(J,{recognize,Ear});
})(globalThis);
