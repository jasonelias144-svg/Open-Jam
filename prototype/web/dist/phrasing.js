/* Breathing room. A score may be known in advance. The next attack isn't.
   Input times are elapsed integer ms. Events use the studio's seconds. */
(function(G){
'use strict';
const J=G.OpenJam;
const scores=['347','269','drums'];
const gestures={
  breath:[720,720,720,1650,700,710,820],
  forward:[720,720,720,578,524,560,594],
  widen:[620,620,620,753,883,996,1150],
  even:[720,720,720,720,720,720,720]
};
const names={
  start:'First cue',find:'Finding time',pulse:'In time',early:'Early',late:'Later',
  quick:'Moving faster',broad:'Broadening',return:'After a pause',link:'After a hold'
};
function score(work){
  if(!scores.includes(work))throw Error('Choose a part.');
  return work==='drums'?null:J.chorale.lesson(work,work==='347'?0:2,'A');
}
function lineOf(q){
  return q?q.original[0]:Array.from({length:32},(_,at)=>({at,len:1,n:0}));
}
const pace=x=>J.clip(Math.round(x),300,1500);
// The regular Jam detector runs unchanged. In this desk the first 360 ms
// are for the room, including the tail of the tap on Use mic. Reserve a
// lower threshold for low background levels. Never feed audio to the UI.
class CueEar extends J.Ear{
  constructor(rate,ready,attack){
    super(rate,{onHit:(t,w,flux)=>{
      if(t<this.arm)return;
      // By the time Ear confirms a candidate, we have energy readings
      // on both sides of it. Avoid counting the end of a pluck, a block
      // discontinuity or very short room noise as another score cue.
      const before=this.mean(17,24),after=this.mean(3,9);
      if(after<this.minimum||(after<1.15*before&&(flux>30||t-this.previous<.4)))return;
      this.previous=t;
      // A bright pluck can create a second apparent attack as it decays.
      // Keep the default threshold after a sharp transient, even in quiet.
      this.sensitivity=this.quiet&&flux<80?1.7:1;
      attack(t,w);
    }});
    this.previous=-Infinity;this.at=0;this.levels=new Float32Array(32);
    this.arm=Infinity;this.remaining=Math.ceil(.36*rate);
    this.n=this.remaining;this.energy=0;this.ready=ready;
  }
  measure(t){
    super.measure(t);
    this.levels[this.at++%32]=this.pr;
  }
  mean(a,z){
    let sum=0;
    for(let i=a;i<=z;i++)sum+=this.levels[(this.at-i)&31];
    return sum/(z-a+1);
  }
  push(data,t){
    if(this.remaining){
      const n=Math.min(this.remaining,data.length);
      for(let i=0;i<n;i++)this.energy+=data[i]*data[i];
      super.push(data.subarray(0,n),t);
      this.remaining-=n;
      if(this.remaining)return;
      this.arm=t+n/this.rate;
      const ambient=Math.sqrt(this.energy/this.n),quiet=ambient<.0006;
      this.minimum=Math.min(.006,1.6*ambient);
      this.quiet=quiet;this.sensitivity=quiet?1.7:1;
      this.ready(quiet);
      data=data.subarray(n);t=this.arm;
    }
    super.push(data,t);
  }
}
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
// No new harmony is forecast. The only attacks eligible for a timer are
// within the current span, e.g. the bass passing note after the first A.
class Partner{
  constructor(work){
    this.work=work;this.q=score(work);this.line=lineOf(this.q);
    this.cues=[];this.events=[];this.pending=[];this.omitted=0;this.fired=[];
    this.p=720;this.direction=0;this.now=-1;
  }
  get full(){return this.cues.length===this.line.length}
  get last(){return this.cues.at(-1)}
  get waiting(){return !this.full&&!!this.last&&this.now>=this.last.wait}
  advance(ms){
    if(!Number.isSafeInteger(ms)||ms<this.now)return;
    this.now=ms;
    if(this.pending.length&&this.pending[0].due<=ms)this.fired.push([this.last.i,ms]);
    while(this.pending.length&&this.pending[0].due<=ms){
      const {due,event}=this.pending.shift();
      // On a stalled main thread, never dump stale figures into a rest.
      if(ms-due>65||this.waiting){this.omitted++;continue}
      this.events.push({...event,time:ms/1000});
    }
  }
  // t is the estimated input onset. heard is when it became available.
  // No partner event can start before heard, including on the microphone.
  hit(t,heard=t,key=false){
    const last=this.last,i=this.cues.length;
    if(this.full||this.down||key&&(!this.q||t!==heard)||![t,heard].every(Number.isSafeInteger)||heard<this.now||
       t<0||heard>70000||t>heard||heard-t>350||(!last&&t!==0))return false;
    const gap=last?t-last.t:0;
    if(last&&(gap<220||gap>10000||heard-last.heard<110))return false;
    this.now=heard;
    this.omitted+=this.pending.length;this.pending=[];
    const lead=this.line[i],prev=this.line[i-1];
    const beats=prev?lead.at-prev.at:0,expected=Math.round(beats*this.p);
    const error=i>=2?gap-expected:null;
    let action=i?'find':'start',direction=0;
    if(last){
      const period=pace(gap/beats);
      // Only one interval so far. Don't call a new player's pace a mistake.
      if(i===1){
        if(t<last.wait)this.p=period;
        else action='return';
      }else if(t>=last.wait){
        action='return'; // keep the last pulse through a breath
      }else{
        const apart=Math.abs(error)>Math.max(54,.10*expected);
        direction=apart?Math.sign(error):0;
        const sustained=direction!==0&&direction===this.direction;
        action=!apart?'pulse':direction<0?(sustained?'quick':'early'):(sustained?'broad':'late');
        // A single displacement affects touch immediately. It takes a second
        // one in the same direction to move the inner beat appreciably.
        const weight=sustained?.58:apart?.09:.28;
        this.p=pace(this.p+(period-this.p)*weight);
      }
    }
    // A long interval may have been filled with sound. Only an actual key
    // release can support the distinction. Never infer it from mic onsets.
    if(action==='return'&&last.lift!=null&&t-last.lift<=120)action='link';
    this.direction=direction;
    this.down=key;
    const span=this.p*lead.len;
    const wait=t+(i?Math.round(span*1.48+60):1550);
    const cue={i,t,heard,gap,expected:i>=2?expected:null,error,action,p:this.p,wait};
    this.cues.push(cue);
    this.play(cue,lead,span);
    this.pending.sort((a,b)=>a.due-b.due);
    return true;
  }
  release(ms){
    if(!this.down||!Number.isSafeInteger(ms)||ms<this.now)return false;
    this.down=false;this.now=ms;
    const cue=this.last;
    cue.lift=Math.min(ms,cue.t+3000);
    this.omitted+=this.pending.length;this.pending=[];
    // Only release the notes that really started. Never back-date a change.
    for(let k=this.events.length-1;k>=0&&this.events[k].cue===cue.i;k--){
      const e=this.events[k];
      const remaining=Math.max(0,cue.lift/1000-e.time);
      e.dur=Math.min(e.dur,Math.max(.065,remaining)+.124);
    }
    return true;
  }
  play(cue,lead,span){
    const {i,t,heard,action,p}=cue;
    const back=action==='return',push=action==='early'||action==='quick';
    const wide=action==='late'||action==='broad';
    const level=action==='link'?.72:back?.78:push?.88:wide?.94:1;
    const add=(voice,n,offset,duration,vol,pan,lane)=>{
      const due=heard+Math.round(offset);
      const event={...J.event(voice,n,due/1000,duration/1000,vol*level,pan),
        lane,chorale:!!this.q,cue:i};
      if(!offset)this.events.push(event);
      else this.pending.push({due,event});
    };
    if(!this.q){
      // A dry wood tap stands in for the player's timing on replay.
      this.events.push({...J.event('rim',37,t/1000,.106,.4,.28,'guest'),lane:'Guide',cue:i});
      if(back||i%2===0)add('kick',36,0,290,back?.52:.68,0,'Kit');
      else add('snare',38,0,180,.38,-.14,'Kit');
      if(!back){
        add('hat',42,0,110,.2,.18,'Kit');
        if(!push)add('hat',42,.5*p,wide?150:96,.15,.18,'Kit');
      }
      return;
    }
    const ending=this.full;
    const length=ending?Math.max(1.86*p,span):span*.91;
    this.events.push({...J.event('piano',lead.n,t/1000,this.down?3:Math.min(3,length/1000),
      [.27,.245,.275,.31,.29,.266,.252,.21][i],.24,'guest'),lane:'Soprano',chorale:true,cue:i});
    for(let v=1;v<=3;v++){
      if(back&&v!==3)continue;
      for(const note of this.q.original[v]){
        const d=note.at-lead.at;
        if(d<0||d>=lead.len)continue;
        if(d&&push)continue;
        const touch=push?.72:wide?.99:.93;
        const length=ending?Math.max(1.93*p,span):
          Math.min(note.len*p*touch,span*1.13-d*p);
        add('piano',note.n,d*p,Math.min(3000,length),[0,.144,.131,.195][v],
          [0,.055,-.115,-.245][v],J.harmony.names[v]);
      }
    }
  }
}

// A rehearsal clock used for examples, tests and the even reference.
// The player provides only the next attack. The partner never reads dates
// to come. An attack wins a tie with an unplayed passing note.
function conduct(work,times,lifts=[]){
  const b=new Partner(work);
  for(const [i,t] of times.entries()){
    while(b.pending.length&&b.pending[0].due<t)b.advance(b.pending[0].due);
    if(!b.hit(t,t,lifts[i]!=null))throw Error('Check the cue spacing.');
    if(b.down){
      while(b.pending.length&&b.pending[0].due<lifts[i])b.advance(b.pending[0].due);
      if(!b.release(lifts[i]))throw Error('Check the release.');
    }
  }
  while(b.pending.length)b.advance(b.pending[0].due);
  return b;
}
function example(work,shape){
  const held=shape==='hold'&&work!=='drums';
  if(held)shape='breath';
  if(!Object.hasOwn(gestures,shape))throw Error('Choose an example.');
  const line=lineOf(score(work)),times=[0];
  gestures[shape].forEach((d,i)=>times.push(times[i]+Math.round(d*line[i].len)));
  const lifts=[];if(held)lifts[3]=times[4]-65;
  return conduct(work,times,lifts);
}
function clip(events,p,meter){
  const length=Math.max(...events.map(e=>e.time+e.dur))+.12;
  return {events:[...events].sort((a,b)=>a.time-b.time),length,marks:[{time:0,p:p/1000,meter,beat:0}],patch:{}};
}
function compare(b){
  if(!b.last)throw Error('Play a cue first.');
  const cues=b.cues,work=b.work;
  const periods=cues.slice(1,4).map(c=>c.gap/b.line[c.i-1].len);
  const p=Math.max(work==='269'?440:300,periods.length?pace(median(periods)):720);
  // This is an after-the-fact control. Only it can examine the opening
  // intervals in advance. Preserve every sample of the modeled lead.
  const grid=conduct(work,cues.map(c=>Math.round(b.line[c.i].at*p)));
  const top=b.events.filter(e=>e.source==='guest');
  const meter=b.q?.task.meter||4;
  const steady=clip([...top,...grid.events.filter(e=>e.source==='partner')],p,meter);
  const live=clip(b.events,p,meter);
  return {steady,live,p,...together(steady,live)};
}
function together(first,second){
  const split=first.length+.88;
  const {p,meter}=first.marks[0];
  const pair=clip(first.events.concat(second.events.map(e=>({...e,time:split+e.time}))),p*1000,meter);
  return {pair,split};
}
function fourth(work){
  const pause=example(work,'breath'),hold=example(work,'hold');
  const first=compare(pause).live,second=compare(hold).live;
  return {first,cues:pause.cues,...together(first,second)};
}
function midi(song){
  return J.midi(song.events,song.marks,'Open Jam / Breathing room',{start:0,end:song.length});
}
// A timing score can be reopened, including which subdivisions actually
// fired. It carries no audio and cannot supply arbitrary notes or code.
const format='open-jam-breath-1';
function record(b,source){
  return {format,work:b.work,source,attacks:b.cues.map(c=>[c.t,c.heard,c.lift??null]),ticks:b.fired.map(x=>[...x])};
}
function read(text){
  const check=ok=>{if(!ok)throw Error('Choose a Breathing room timing file.')};
  check(typeof text==='string'&&text.length<=8192);
  const data=JSON.parse(text);
  check(data&&Object.keys(data).sort().join(',')==='attacks,format,source,ticks,work'&&data.format===format);
  const {work,source,attacks,ticks}=data;
  const tuples=a=>Array.isArray(a)&&a.length<=64&&a.every(x=>Array.isArray(x)&&x.length===2&&x.every(Number.isSafeInteger));
  check(['example','taps','mic','file','return'].includes(source)&&tuples(ticks)&&Array.isArray(attacks));
  check(attacks.every(a=>Array.isArray(a)&&a.length===3));
  const b=new Partner(work);
  check(b.q?attacks.length===8:attacks.length>=2&&attacks.length<=32);
  let k=0;
  for(const [i,[t,heard,lift]] of attacks.entries()){
    check(['mic','file'].includes(source)?lift===null:t===heard);
    check(b.hit(t,heard,lift!==null));
    while(k<ticks.length&&ticks[k][0]===i){
      const now=ticks[k++][1];
      check(now>=b.now&&now<=72000&&b.pending.length&&now>=b.pending[0].due);
      b.advance(now);
    }
    if(lift!==null)check(lift<=t+3000&&b.release(lift));
  }
  check(k===ticks.length);
  return {b,source};
}
J.phrasing={CueEar,Partner,conduct,example,score,compare,fourth,midi,record,read,gestures,names};
})(globalThis);
