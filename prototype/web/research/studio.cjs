/* Feed actual samples to the tracker with an onset lag and a 92 ms lookahead.
   The demo lead knows its chords. Only chord selection can see the written chart.
   Neither pulse, groove nor dynamics can see the score. */
const fs=require("node:fs");
for(const s of ['ear','sound','band'])require('../dist/'+s+'.js');
const J=globalThis.OpenJam;
function run(wave,rate,opt,chord=()=>null,input=0){
  const c=new J.Pulse(),part=new J.Band(c,opt);
  const hits=[],harmony=[],steps=[],events=[],locks=[],bpm=[];
  const ear=new J.Ear(rate,{harmonic:input===1,onHit:(t,w)=>{
    let p=c.p;
    if(c.hit(t,w)){hits.push({t,w});if(!p&&c.p)locks.push({time:t,bpm:c.bpm})}
  },onHarmony:(value,t)=>harmony.push({value,t})});
  const block=Math.round(rate*.016);
  for(let i=0;i<wave.length;i+=block){
    const now=(i+block)/rate;
    ear.push(wave.subarray(i,i+block),i/rate);c.tick(now);
    if(c.p)bpm.push(c.bpm);
    part.advance(now,now+.092,t=>input?ear.note:chord(t),m=>{steps.push(m);events.push(...m.notes)});
  }
  return {hits,harmony,steps,events,locks,bpm};
}
function jam(beats=4){
  const lead=J.guitarTake(beats),options=J.defaults();
  options.feel=beats===3?'waltz':'pocket';options.keys='piano';
  const song=run(lead.wave,J.rate,options,t=>lead.bars.filter(a=>a.time<t+.061).at(-1)?.c??null);
  const events=[...lead.events,...song.events];
  return {lead,song,events}
}
function mix(events,length,room=.1){
  let raw=J.render(events,length,true),peak=0,ss=0;
  const taps=[[.043,.62],[.059,.49],[.087,.42],[.143,.3],[.233,.23]].map(([s,v])=>[Math.round(J.rate*s)*2,v*room]);
  for(let i=0;i<raw.length;i++){
    let z=raw[i]; for(let [d,w] of taps)if(i>=d)z+=raw[(i-d)^1]*w;
    raw[i]=Math.tanh(z*1.49);
    peak=Math.max(peak,Math.abs(raw[i]));ss+=raw[i]**2;
  }
  for(let i=0;i<raw.length;i++)raw[i]=raw[i]*.86/peak;
  return raw
}
function describe(t){
 const {lead,song}=t,down=song.steps.filter(a=>!a.off&&a.notes.length);
 const phase=down.map(a=>Math.min(...lead.rows.map(b=>Math.abs(a.time-b.t)))).sort((a,b)=>a-b);
 return {seconds:+lead.length.toFixed(2),firstAttack:+song.hits[0].t.toFixed(3),firstReply:+song.events[0].time.toFixed(3),
   attacks:song.hits.length,starts:song.locks.length,meter:lead.beats,replies:song.events.length,points:phase.length,
   medianDistanceMs:+(J.median(phase)*1000).toFixed(2),p90DistanceMs:+(phase[Math.floor(.9*phase.length)]*1000).toFixed(2),
   tempo:[Math.min(...song.bpm),Math.max(...song.bpm)].map(a=>+a.toFixed(1))};
}
if(require.main===module){
 const [mode,beats,output]=process.argv.slice(2),t=jam(Number(beats||4));
 const {song,lead,events}=t;
 if(mode==='sound')process.stdout.write(Buffer.from(mix(events,lead.length).buffer));
 else if(mode==='score')fs.writeFileSync(output,J.midi(events,song.steps.filter(m=>!m.off),'Open Jam / The Empty Chair'));
 else if(mode==='details')console.log(song.steps.filter(f=>!f.off).map(m=>[m.time.toFixed(2),(60/m.p).toFixed(1),m.cue,m.chord,m.notes.map(n=>n.voice).join(' ')].join(' ')).join('\n'));
 else console.log(JSON.stringify(describe(t)));
}
module.exports={run,jam,mix,describe};
