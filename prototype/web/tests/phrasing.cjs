/* Causality, musical decisions and replay fidelity of the live partner.
   No devices, recorded performances, models, data splits or network. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const file of ['ear','sound','band','mix','phrases','harmony','chorales','lessons','phrasing'])
  require('../dist/'+file+'.js');
const J=globalThis.OpenJam,B=J.phrasing,dir=process.argv[2];
const parts=(a,i)=>a.events.filter(e=>e.cue===i&&e.source==='partner');
const top=a=>a.events.filter(e=>e.source==='guest');
const dates=a=>a.cues.map(c=>c.t);
const acts=a=>a.cues.map(c=>c.action);
const track=(key,shape)=>B.example(key,shape);
function roundTrip(b,source){
  const data=B.record(b,source);
  const copy=B.read(JSON.stringify(data));
  assert.equal(copy.source,source);
  assert.deepEqual(b.events,copy.b.events);
  assert.deepEqual(b.cues,copy.b.cues);
  return data;
}
const hold=track('347','hold'),breath=track('347','breath');
assert.deepEqual(dates(breath),dates(hold));
assert.deepEqual(dates(breath),[0,720,1440,2160,3810,4510,5220,6040]);
assert.equal(breath.cues[4].action,'return');
assert.equal(hold.cues[4].action,'link');
assert.deepEqual(parts(breath,4).map(e=>[e.lane,e.n]),[['Bass',51]]);
assert.deepEqual(parts(hold,4).map(e=>e.lane),['Alto','Tenor','Bass']);
assert.deepEqual(parts(breath,5),parts(hold,5));
assert(top(breath)[3].dur<.7&&top(hold)[3].dur>1.65);
assert.deepEqual(top(hold).filter(e=>e.cue!==3),top(breath).filter(e=>e.cue!==3));
assert(parts(breath,3).every(e=>e.time+e.dur<3.01));
assert.deepEqual(acts(track('347','forward')).slice(4,6),['early','quick']);
assert.deepEqual(acts(track('347','widen')).slice(4),['late','broad','broad','broad']);
assert.deepEqual(acts(track('269','even')).slice(2),Array(6).fill('pulse'));
assert.equal(track('269','even').cues[5].expected,1080);
assert.equal(track('269','even').cues[6].expected,360);
const section=track('drums','breath');
assert.deepEqual(parts(section,4).map(e=>e.voice),['kick']);
assert.equal(parts(section,5).length,3);

// Freeze every fact available to the accompanist before note five.
// Different fifths, including a 9.9 s pause, leave the same prefix.
let probes=0;
for(const part of ['347','269','drums']){
  const prefix=[0,640,1280,1920];
  const prior=B.conduct(part,prefix);
  for(const gap of [231,330,440,620,632,640,750,930,1650,9900]){
    const probe=B.conduct(part,prefix.concat(1920+gap));
    const before=e=>e.time<(1920+gap)/1000;
    assert.deepEqual(probe.cues.slice(0,4),prior.cues);
    assert.deepEqual(prior.events.filter(before),probe.events.filter(before));
    assert(probe.events.every(e=>e.time*1000+.00001>=probe.cues[e.cue].heard));
    probes++;
  }
}
const online=new B.Partner('347');
assert(!online.hit(12));assert(online.hit(0));
for(const t of [NaN,-4,0,150,219,10001,Infinity])assert(!online.hit(t));
assert(!online.hit(350,349));assert(!online.hit(350,725));
assert(online.hit(280)); // the G sharp after A never sounded
assert.equal(online.omitted,1);assert(!online.events.some(e=>e.n===56));
online.advance(1210);assert(online.waiting);assert(!online.hit(900));
const noMore=online.events.length;online.advance(4200);assert.equal(online.events.length,noMore);
assert(online.hit(4234));assert.equal(online.last.action,'return');
const stalled=new B.Partner('347');
stalled.hit(0);stalled.advance(427);assert.equal(stalled.omitted,1);
assert.equal(parts(stalled,0).length,3);
const short=new B.Partner('347');
assert(short.hit(0,0,true));assert(!short.hit(330));assert(!short.release(-1));
assert(short.release(120));assert(!short.release(125));short.advance(440);
assert.equal(short.omitted,1);assert(short.events.every(e=>e.dur<.25));
const impatient=B.conduct('347',[0,720,1440,2160,2710,3530,4240,4960]);
assert(impatient.cues[4].p>690&&impatient.cues[5].p<730);
const tiny=B.conduct('269',Array.from({length:8},(_,i)=>i*220));
assert(B.compare(tiny).p>=440);

// Receipt validation and bounding. Neither audio nor new score events can
// be supplied in a timing file.
const timing=roundTrip(hold,'taps'),bad=x=>assert.throws(()=>B.read(JSON.stringify(x)));
bad({...timing,pcm:[0]});bad({...timing,work:'other'});bad({...timing,source:'mic'});
bad({...timing,ticks:[[7,7800]]});
bad({...timing,attacks:timing.attacks.slice(1)});
for(const a of [[0,0,-1],[0,0,3999],[0,501,null],[2,2,null],[0,null,null],['0',0,null]]){
  bad({...timing,attacks:[a,...timing.attacks.slice(1)]});
}
assert.throws(()=>B.read(' '.repeat(8193)));
const compressed=B.conduct('drums',Array.from({length:32},(_,i)=>i*2180));
assert(compressed.full&&!compressed.hit(69000));
assert(B.compare(compressed).live.length<90&&B.compare(compressed).pair.length>90);
roundTrip(compressed,'taps');
const rows={};
for(const part of ['347','269','drums']){
  const examples=Object.keys(B.gestures);
  if(part!=='drums')examples.push('hold');
  for(const shape of examples){
    const b=track(part,shape),{live,steady,pair,split}=B.compare(b);
    roundTrip(b,'example');
    assert.deepEqual(top(live),top(steady));
    assert(live.events.every(e=>e.dur>0&&e.vol>0&&e.time>=0&&e.time+e.dur<=live.length));
    // Match the guide waveforms independently of partner timing and volume.
    const length=Math.max(live.length,steady.length);
    // Compared sample by sample: assert.deepEqual on these long arrays runs
    // out of memory instead of reporting a difference.
    const guide=J.render(top(live),length,true),other=J.render(top(steady),length,true);
    assert(guide.length===other.length&&guide.every((v,i)=>Object.is(v,other[i])),'guide render differs: '+part+' '+shape);
    if(shape==='even')assert.deepEqual(live.events,steady.events);
    const name=part+'-'+shape;
    rows[name]={split,length:pair.length,events:live.events.map(e=>[e.lane,e.n,e.time])};
    if(dir){
      fs.writeFileSync(path.join(dir,name+'.mid'),B.midi(live));
      if(shape==='breath')fs.writeFileSync(path.join(dir,name+'.wav'),J.phraseWav(pair));
    }
  }
}
if(dir)fs.writeFileSync(path.join(dir,'expected.json'),JSON.stringify(rows));
assert.equal(probes,30);
console.log('Breathing room · '+probes+' matching prefixes, 14 matched leads, holds, rests, early cuts and replay checks passed.');
