/* Open Jam. Player and accompaniment roles speak in timed notes, not audio files.
   A suggested part cannot take the baton. No network operations or storage here. */
(function(G){
'use strict';
const J=G.OpenJam,{event,clip,median,triad}=J;
function defaults(){
  return {feel:'pocket',drums:true,keys:'off',amount:.52,shift:0,figure:0,fixed:null,keysLevel:.7};
}
function beats(opt){return opt.feel==='waltz'?3:4}
function inversion(c,degree){
  const a=[48+c%12,48+c%12+(c>=12?3:4),55+c%12];
  for(let i=0;i<degree;i++)a.push(a.shift()+12);
  if(a[0]>=58)for(let k=0;k<3;k++)a[k]-=12;
  return a;
}
function rhythm(beat,off,bar,bpm,quiet,busy,feel,amount){
  const w=feel==='waltz',end=beat===(w?2:3),bare=feel==='hush',swing=feel==='swing';
  const add=[],k=bar%4;
  const hit=(v,n,vol,d,pan=0,delay=0)=>add.push([v,n,vol,d,pan,delay]);
  if(!off){
    if(beat===0||!w&&!bare&&beat===2&&k!==2)hit('kick',36,beat===0?.61:.47,.45,0);
    if(w?beat!==0:beat%2===1){
      if(bare||w||busy>.52||amount<.39)hit('rim',37,.37,.11,-.11,.009);
      else hit('snare',38,beat===1?.55:.58,.32,-.11,swing?.018:.01);
    }
    if(!bare&&(amount>.18||beat===0))hit('hat',42,beat===0?.34:.24,.127,.28,.002)
  }else{
    if(!bare&&amount>.34&&busy<.78&&(!end||!quiet)){
      if(end&&bar%2&&amount>.6)hit('open',46,.24,.32,.32,.003);
      else hit('hat',42,swing?.31:.195,.135,.25,.002);
    }
    if((beat===1||end)&&!bare&&busy<.6&&amount>.64&&k===2&&!w&&!quiet)hit('kick',36,.39,.345);
    if(quiet&&amount>.34&&!bare&&busy<.75&&end)hit('tom',45,.34,.31,.08,.008);
    if(quiet&&!end&&!bare&&amount>.62&&beat>0)hit('rim',37,.26,.106,-.08,.007);
  }
  return add
}
class Band {
  constructor(clock,opt){
    this.clock=clock;this.opt=opt;this.ver=-1;this.next=0;
    this.step=0;this.bar=0;this.index=0;this.prev=null;this.lastScheduled=-1;
    this.shift=0;this.dry=false;this.cue='Listening';this.meter=beats(opt);
  }
  align(now){
    const c=this.clock;
    this.next=c.anchor(now);
    if(this.next<now+.017)this.next+=c.p;
    while(this.next<=this.lastScheduled+.15*c.p)this.next+=c.p;
    this.ver=c.revision;this.step=0;this.bar=0;this.prev=null;this.meter=beats(this.opt);
  }
  // Read the player's most recent accents. Only decide close to the target beat.
  advance(now,until,harmony,emit){
    const c=this.clock,o=this.opt;
    if(!c.p||!Number.isFinite(now)||until<now)return;
    if(this.ver!==c.revision||now-this.next>.12)this.align(now);
    const p=c.p;
    if(this.step%2===0){
      const move=c.anchor(this.next)-this.next;
      this.next+=clip(move,-.047*p,.047*p)
    }
    for(let loop=0;loop<6&&this.next<=until;loop++){
      const off=this.step%2,beat=this.step>>1,bar=this.bar;
      if(this.step===0)this.meter=beats(o);
      const at=this.next,elapsed=(at-c.last)/p;
      const quiet=!c.manual&&elapsed>1.18;
      const strength=clip(.66+c.energy*.48,.61,1.1);
      const tail=c.manual?1:clip((2.35-elapsed)/.69,0,1);
      const busy=c.manual?.3:c.busy;
      const scale=tail*strength*(1-.34*busy);
      const chord=harmony(at,bar);
      const notes=[];
      if(o.drums&&scale>0){
        for(const [v,n,vv,d,pan,dt] of rhythm(beat,off,bar,c.bpm,quiet,busy,this.meter===3?'waltz':o.feel,o.amount)){
          notes.push(event(v,n,at+dt,d,vv*scale,pan))
        }
      }
      if(o.keys!=='off'&&Number.isInteger(chord)&&chord>=0&&chord<24&&scale>0){
        const a=inversion(chord,o.figure);
        const add=(i,oct,d,v,delay=0)=>{
          const shift=oct*12,n=a[i]+shift;
          notes.push(event(o.keys,n,at+delay,Math.min(2.8,d*p),
            v*scale*o.keysLevel*(o.keys==='organ'?.63:1),.22+i*.06));
        };
        if(!off&&(beat===0||this.prev!==chord)){
          add(0,-1,1.55,.33);add(1,0,1.3,.33,.007);add(2,0,1.27,.33,.013);
          this.prev=chord;
        }else if(quiet&&off&&busy<.68&&o.amount>.27){
          add((bar+beat)%3,1,.57,.45,.005)
        }else if(!off&&beat===2&&busy<.78&&o.amount>.28){
          add(2,0,.85,.26);add(0,1,.79,.27,.014)
        }else if(off&&beat===1&&o.amount>.79&&busy<.41)add(1,1,.48,.28)
      }else if(chord==null||o.keys==='off')this.prev=null;
      this.cue=tail===0?'Resting':quiet?'Answering':busy>.51?'Leaving space':c.manual?'Keeping time':'Following';
      if(at>=now-.022){
        emit({time:at,p,bar,beat,off,chord,cue:this.cue,notes,scale,busy,meter:this.meter,step:this.step});
        this.lastScheduled=at;
      }
      const swing=o.feel==='swing'?.647:.5;
      this.next=at+p*(off?1-swing:swing);
      if(++this.step>=this.meter*2){this.step=0;this.bar++}
    }
  }
}
class Tap {
  constructor(){this.times=[]}
  push(t){
    const a=this.times;
    if(a.length){
      const g=t-a.at(-1);
      if(g<.227)return 0;
      if(g>1.35)a.length=0;
    }
    a.push(t);if(a.length>6)a.shift();
    if(a.length<4)return 0;
    const int=a.slice(1).map((v,i)=>v-a[i]),p=median(int);
    if(p<.33||p>1.16||int.slice(-3).some(n=>Math.abs(n-p)>p*.23)){
      this.times=[a.at(-1)];return -1
    }
    return p;
  }
}
function lesson(opt,bpm,activity){
  if(!Number.isFinite(bpm)||bpm<=0||(!opt.drums&&opt.keys==='off'))return null;
  const scope=opt.drums?['percussion','circle']:[];
  if(opt.keys!=='off')scope.push('keys');
  return {format:'maestro-lesson-1',
    context:{entry:true,dance:opt.feel==='swing'||opt.feel==='waltz',ending:false,busy:activity>.5},
    cue:{scope,tempo:clip(Math.round(bpm),64,128),style:opt.feel==='hush'?'light':opt.feel==='swing'?'swell':opt.feel==='waltz'?'sing':'pulse',
      level:Math.round(27+57*opt.amount),attack:opt.feel==='hush'?128:87,release:opt.feel==='swing'?117:92,tone:Math.round(18*opt.amount-11),cents:0}};
}
const midiPrograms={guitar:[1,24],piano:[2,0],organ:[3,19],harpsichord:[4,6],synth:[5,89],bass:[8,32]};
const partnerChannels={piano:0,organ:1,harpsichord:6,synth:7};
// Format 1. Timestamp ticks use a fixed physical scale and a tempo map so rests,
// swings and expressive pace changes all survive as score time.
function midi(events,marks,title='Open Jam',bounds=null){
  if(!events.length&&!bounds)return null;
  const be=(n,l)=>Array.from({length:l},(_,i)=>(n>>(8*(l-i-1)))&255);
  const str=s=>Array.from(s,x=>x.charCodeAt(0)&127);
  const varlen=x=>{let a=[x&127];while(x>>=7)a.unshift(128|(x&127));return a};
  const chunk=(label,a)=>[...str(label),...be(a.length,4),...a];
  const basis=bounds?.start??events.reduce((n,e)=>Math.min(n,e.time),Infinity);
  const m=marks.filter(a=>a.p>0&&Number.isFinite(a.time)).sort((a,b)=>a.time-b.time);
  const first=m.filter(a=>a.time<=basis+.001).at(-1)||m[0]||{p:60/90,meter:4};
  const map=[{time:basis,tick:0,p:first.p,meter:first.meter||4}];
  for(const a of m){
    const last=map.at(-1);
    if(a.time<=basis+.001||Math.abs(a.p-last.p)<(bounds?.0000001:.0005)&&a.meter===last.meter)continue;
    map.push({time:a.time,p:a.p,meter:a.meter||4,tick:last.tick+(a.time-last.time)*480/last.p})
  }
  function wall(t){
    let lo=0,hi=map.length;
    while(lo+1<hi){const mid=(lo+hi)>>1;if(map[mid].time<=t)lo=mid;else hi=mid}
    return Math.max(0,Math.round(map[lo].tick+(t-map[lo].time)*480/map[lo].p));
  }
  function track(label,a){
    const name=str(label);let b=[0,255,3,...varlen(name.length),...name],last=0;
    for(const [t,data] of a.sort((x,y)=>x[0]-y[0])){
      b.push(...varlen(t-last),...data);last=t;
    }
    const tail=bounds?Math.max(0,wall(bounds.end)-last):0;
    b.push(...varlen(tail),255,47,0);return chunk('MTrk',b)
  }
  let meter=0,tempo=[];
  for(const m of map){
    const t=Math.round(m.tick);
    if(m.meter!==meter){meter=m.meter;tempo.push([t,[255,88,4,meter,2,24,8]])}
    tempo.push([t,[255,81,3,...be(Math.round(1e6*m.p),3)]]);
  }
  const tracks=[track(title,tempo)],groups=new Map();
  const duet=events.some(e=>e.lane==='Bass');
  const choraleChannels={Soprano:3,Alto:4,Tenor:2,Bass:7};
  // A plucked string can keep sounding when struck again. Plain MIDI has
  // just one active key per pitch/channel. End its old note before retriggering.
  // Give the piano and organ in the bass separate channels from the upper desks.
  for(const e of [...events].sort((a,b)=>a.time-b.time)){
    const [base,program]=midiPrograms[e.voice]||[9,0];
    const channel=e.chorale&&Object.hasOwn(choraleChannels,e.lane)?choraleChannels[e.lane]:
      e.lane==='Bass'?(e.voice==='organ'?7:6):
      e.lane==='Answer'&&base!==9?base+8:e.lane==='Pencil'?14:e.lane==='Partner'?(duet?base+8:partnerChannels[e.voice]):base;
    const id=e.lane||channel;
    if(!groups.has(id))groups.set(id,{label:e.lane||(channel===9?'Drums':e.voice),lines:[],init:new Set(),ends:new Map()});
    const g=groups.get(id);
    if(e.lane==='Pencil'&&g.instrument!==program){
      g.instrument=program;g.lines.push([wall(e.time),[192+channel,program]]);
    }else if(channel!==9&&e.lane!=='Pencil'&&!g.init.has(channel)){
      g.init.add(channel);g.lines.push([0,[192+channel,program]])
    }
    const tick=wall(e.time),until=Math.max(tick+1,wall(e.time+e.dur)),key=channel*128+e.n;
    const prev=g.ends.get(key);
    if(prev&&prev.start===tick){prev.off[0]=Math.max(prev.off[0],until);continue}
    if(prev&&prev.off[0]>tick)prev.off[0]=tick;
    const off=[until,[128+channel,e.n,0]];
    g.lines.push([tick,[144+channel,e.n,clip(Math.round(e.vol*181),1,120)]],off);
    g.ends.set(key,{start:tick,off});
  }
  for(const {label,lines} of groups.values())tracks.push(track(label,lines));
  return Uint8Array.from([ ...chunk('MThd',[0,1,...be(tracks.length,2),1,224]),...tracks.flat()]);
}
Object.assign(J,{defaults,beats,inversion,rhythm,Band,Tap,lesson,midi});
})(globalThis);
