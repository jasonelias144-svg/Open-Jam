/* Live desk. The archived study still uses Pulse and Band alone. This layer
   adds the Study V phase test, a player's baton and two optional musicians.
   Times are in seconds on the audio clock. Nothing here asks for I/O. */
(function(G){
'use strict';
const J=G.OpenJam;
class PlayerClock extends J.Pulse {
  reset(){
    super.reset();
    this.returning=null;
    this.room='off';
    this.holding=false;
  }
  set(t,p,manual=false){
    super.set(t,p,manual);
    if(manual){this.holding=true;this.returning=null;this.room='off'}
  }
  hit(t,w=.5){
    const before=this.revision;
    const expected=this.p?this.anchor(t):t;
    if(!super.hit(t,w))return false;
    if(this.returning){
      this.returning.steady=this.steady;
      this.returning.hit(t,w);
    }
    if(!this.p||this.manual||before!==this.revision)return true;
    // Four displaced strikes must agree with the old period. A new tempo,
    // an isolated syncopation, or both halves being played are different.
    const p=this.p,tail=this.h.slice(-4);
    if(tail.length===4&&Math.abs(t-expected)>.29*p&&
      tail.every(({t:u},i)=>Math.abs(J.err(u-expected,p))>.265*p&&Math.abs((t-u)-(3-i)*p)<.083*p)){
      const fit=J.pulseFit(this.h,p);
      if(fit&&fit.q>.95&&Math.abs(fit.p/p-1)<.055){
        if(this.steady)this.lastBeat=expected;
        else this.set(tail.reduce((s,a,i)=>s+a.t+(3-i)*p,0)/4,p);
      }
    }
    return true;
  }
  hold(){
    if(!this.p)return false;
    this.returning=null;
    this.manual=this.holding=true;
    return true;
  }
  follow(){
    if(this.holding&&!this.returning)this.returning=new PlayerClock();
  }
  // Manual time keeps sounding while the second tracker listens. Transfer at a
  // bar line only. No queued step is rescheduled and no intervening beat is lost.
  transfer(band,now,until){
    const r=this.returning;
    if(!r||!r.tick(now)||r.q<.78||now-r.last>1.4*r.p||this.room!=='off'||
       band.step!==0||band.next>until||band.next<now+.01)return false;
    let t=r.anchor(band.next);
    if(t<now+.025)t+=r.p;
    this.set(t,r.p);
    this.h=r.h;this.last=r.last;this.lastBeat=r.lastBeat;this.busy=r.busy;
    this.q=r.q;this.energy=r.energy;
    this.returning=null;this.holding=false;
    band.next=t;band.ver=this.revision;
    return true;
  }
  makeRoom(){
    if(!this.p||this.room==='open')return false;
    this.room=this.room==='armed'?'off':'armed';
    this.manual=this.holding||this.room!=='off';
    return true;
  }
  boundary(){
    if(this.room==='armed'){this.room='open';return 'open'}
    if(this.room==='open'){this.room='return';return 'return'}
    return '';
  }
  release(t){
    // Hold through the return downbeat. In Follow mode the ordinary timeout
    // applies again so that silence does not turn into an endless drum loop.
    this.room='off';this.manual=this.holding;
    if(!this.manual)this.lastBeat=t;
  }
}
function setup(){
  return {bass:'off',answer:'off',chart:[],steady:false,
    patch:{shape:'triangle',cut:2400,attack:9,decay:160,sustain:48,release:110}};
}
const voices=['piano','organ','harpsichord','synth'];
function readChart(value){
  const input=value.replaceAll('♭','b').replaceAll('♯','#').trim().split(/[\s,|]+/);
  if(input.length>16)throw Error('Use at most 16 bars.');
  return input.map((x,i)=>{
    if(x==='-')return null;
    const m=/^([a-gA-G])([#b]?)(m?)$/.exec(x);
    if(!m)throw Error('Check bar '+(i+1)+'. Try C, F#m, Bb or a dash for a rest.');
    const root='C D EF G A B'.indexOf(m[1].toUpperCase());
    return (12+root+(m[2]==='#'?1:m[2]==='b'?-1:0))%12+(m[3]?12:0);
  });
}
// Record only the attack positions in the last bar. In a mic-free rehearsal
// the response can take its rhythm from the written kick and snare instead.
function pattern(h,start,end,meter,swing){
  const hits=new Array(meter*2).fill(0),p=(end-start)/meter;
  if(p<.28||p>1.35)return hits;
  for(const {t,w}of h){
    const u=(t-start)/p;
    if(u<-.12||u>=meter-.12)continue;
    const b=Math.floor(u),f=u-b,s=swing?.647:.5;
    const j=b*2+(f<s/2?0:f<(1+s)/2?1:2);
    if(j>=0&&j<hits.length)hits[j]=Math.max(hits[j],w);
  }
  return hits;
}
class Ensemble {
  constructor(){this.hits=[];this.previous=null;this.echo=[];this.oldBeat=[]}
  hear(t,w){this.hits.push({t,w:J.clip(w,.18,1)});if(this.hits.length>80)this.hits.shift()}
  play(m,clock,opt,mix,instrumental){
    if(m.step===0){
      const a=this.previous;
      this.echo=!a||a.meter!==m.meter||m.bar!==a.bar+1?[]:
        instrumental?this.oldBeat:pattern(this.hits,a.time,m.time,a.meter,a.swing);
      this.previous={bar:m.bar,time:m.time,meter:m.meter,swing:opt.feel==='swing'};
      this.oldBeat=[];this.index=0;
      this.hits=this.hits.filter(h=>h.t>=m.time-.12*m.p);
      m.boundary=clock.boundary();
    }
    if(clock.room==='open'){
      m.notes=[];m.silent=true;m.cue='Your bar';
      return;
    }
    if(m.boundary==='return'){m.cue='Together';clock.release(m.time)}
    const kick=m.notes.some(e=>e.voice==='kick'),strong=kick||m.notes.some(e=>['snare','rim'].includes(e.voice));
    this.oldBeat[m.step]=strong?.62:!opt.drums&&!m.off?.45:0;
    if(m.scale<=0)return;
    const chord=m.chord,known=Number.isInteger(chord);
    if(mix.bass!=='off'&&known&&!m.off){
      const walking=mix.bass==='walk';
      if(m.beat===0||kick||walking&&m.busy<.68){
        const interval=walking&&m.beat===1?(chord>=12?3:4):walking&&m.beat===2?7:walking&&m.beat===3?12:0;
        const n=32+(chord%12+4)%12+interval;
        m.notes.push(J.event('bass',n,m.time+.004,m.p*(walking?.72:1.25),m.scale*(m.beat===0?.46:.36),-.09));
      }
    }
    // For a busy lead leave space. Without a chord an unpitched, quiet
    // answer is possible, except on an explicit rest in a chart.
    const accent=this.echo[m.step];
    if(mix.answer==='off'||!accent||m.busy>.62||mix.chart.length&&!known)return;
    const n=this.index++;
    if(n>=4)return;
    const e=known?
      J.event(mix.answer,60+chord%12+[0,7,chord>=12?3:4,0][n],m.time+.012,m.p*(n===3?.84:.53),.32,-.33):
      J.event('tom',45,m.time+.012,Math.min(m.p*.5,.31),.29,-.33);
    e.lane='Answer';e.vol*=m.scale*(.62+.38*accent);
    m.notes.push(e);m.reply=true;
  }
}
// Band-limited additive waves. Generate once per pitch and colour, separate
// from the gain envelope so an articulation change need not rebuild a sample.
function tone(n,shape,cut){
  const f=J.freq(n),a=new Float32Array(3*J.rate),tau=2*Math.PI/J.rate;
  const bass=shape==='bass';
  const count=Math.min(bass?6:24,Math.floor(.45*J.rate/f));
  let level=0;
  for(let k=1;k<=count;k++){
    const g=shape==='sine'?+(k===1):bass?[1,.51,.22,.14,.08,.06][k-1]:
      shape==='square'?k%2/k:shape==='triangle'?k%2*(k%4===1?1:-1)/(k*k):1/k;
    if(!g)continue;
    const amp=g/Math.sqrt(1+(f*k/cut)**4),angle=tau*f*k;
    level+=amp*amp;
    // A rotating vector gives one sine wave per partial.
    const c=Math.cos(angle),s=Math.sin(angle);
    let x=amp,y=0;
    for(let i=0;i<a.length;i++){
      a[i]+=y;
      const u=x*c-y*s;y=x*s+y*c;x=u;
    }
  }
  const gain=(bass?.54:.41)/Math.max(.62,Math.sqrt(level));
  for(let i=0;i<a.length;i++)a[i]*=gain*(bass?Math.min(1,i/145)*Math.exp(-2.8*i/J.rate):1);
  return a;
}
function envelope(d,patch){
  const a=Math.max(.002,patch.attack*.001),r=Math.max(.003,patch.release*.001),b=patch.decay*.001;
  const k=Math.min(1,d/(a+r+b));
  return [[0,0],[a*k,1],[(a+b)*k,patch.sustain/100],[Math.max((a+b)*k,d-r*k),patch.sustain/100],[d,0]];
}
Object.assign(J,{PlayerClock,setup,voices,readChart,pattern,Ensemble,tone,envelope});
})(globalThis);
