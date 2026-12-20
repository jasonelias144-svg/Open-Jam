/* Deterministic regressions. No network, weights, sample downloads or real-time clock. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {jam,describe,run}=require('../research/studio.cjs');
for (let id of ['voices','readings','duet'])require('../dist/'+id+'.js');
const J=global.OpenJam;
const {triad,defaults,noise,render,event,rate,Pulse,Ear,Tap,median,lesson,setPoem}=J;
function peak(q){return q.reduce((k,v)=>Math.max(k,Math.abs(v)),0)}
const trials=[];
for(const inst of ['guitar','piano'])for(const bpm of [56,60,65,72,84,90,100,110,120,130,138,140]){
  const p=60/bpm,seq=Array.from({length:16},(_,i)=>event(inst,[50,57,65,62][i%4],.27+i*p,p*.72,.18));
  const wave=render(seq,p*16+2.4),r=run(wave,rate,defaults());
  assert.equal(r.hits.length,16);assert.equal(r.locks.length,1);
  const delta=1000*(r.events[0].time-.27-p*4);
  assert(Math.abs(delta)<20,'Entry too late or early');
  assert(Math.abs(median(r.bpm)-bpm)<.45);
  assert(r.events.at(-1).time<.27+p*17.6,'Ignored the final rest');
  trials.push({inst,bpm,delta,relative:Math.abs(median(r.bpm)/bpm-1)});
}
let counts={};
for(const instrument of ['guitar','piano']){
  const result={right:0,unsure:0,incorrect:0};
  for(let chord=0;chord<24;chord++){
    const wave=render([0,chord>=12?3:4,7].map((n,i)=>event(instrument,n+48+chord%12,.1+i*.012,1.15,.48)),1.36);
    let mic=new Ear(rate,{harmonic:true}),values=[];
    for(let i=0;i<wave.length;i+=384){
      mic.push(wave.subarray(i,i+384),i/rate);
      if(i>=rate*.35&&i<rate*.85&&mic.note!=null)values.push(mic.note);
    }
    if(!values.length)result.unsure++;
    else if(values.filter(n=>n===chord).length/values.length>.85)result.right++;
    else result.incorrect++
  }
  counts[instrument]=result;
  assert(result.incorrect===0&&result.right>=20);
}
for(const mode of ['quiet','noise','hold']){
  const r=noise(33),wave=Float32Array.from({length:12*rate},(_,i)=>mode==='quiet'?0:mode==='noise'?r()*.02:.15*Math.sin(2*Math.PI*220*i/rate));
  const test=run(wave,rate,defaults(),()=>null,1);assert.equal(test.events.length,0,mode);assert.equal(test.harmony.length,0)
}
for(const n of [3,4]){
 const r=jam(n),d=describe(r);
 assert(d.medianDistanceMs<35&&d.p90DistanceMs<58);
 assert(d.tempo[0]<89&&d.tempo[1]>92);
 assert(r.song.steps.some(x=>x.cue==='Leaving space'));
 assert(r.song.steps.some(x=>x.cue==='Answering'));
 assert(r.song.events.length>145);assert(r.song.events.every(x=>x.time>0&&x.n>=0&&x.n<128));
 console.log('Written lead '+n+'/4',JSON.stringify(d))
}
const m=new Tap();assert.equal(m.push(0),0);
assert.equal(m.push(.6),0);assert.equal(m.push(1.2),0);assert.equal(m.push(1.8),.6);
assert.equal(m.push(1.89),0);assert.equal(m.push(4),0);
const p=new Pulse();assert(!p.hit(NaN));assert(p.hit(.02));assert(!p.hit(.09));
p.set(0,.6,true);p.tick(15);assert.equal(p.bpm,100);p.reset();assert(!p.p);
for(let c=0;c<24;c++)for(const i of [0,1,2]){
 const q=J.inversion(c,i);assert.equal(q[0]%12,J.triad(c)[i]);
 assert.deepEqual(q.map(n=>n%12).sort((a,b)=>a-b),J.triad(c).sort((a,b)=>a-b))
}
for(const v of ['kick','snare','hat','rim','open','tom','piano','organ','harpsichord','synth','guitar']){
const b=J.source(v,55);assert(b.every(Number.isFinite));assert(peak(b)<1.4&&peak(b)>.025);
}
const cu=lesson(defaults(),138,.84);
assert.equal(cu.cue.tempo,128);assert(cu.context.busy);assert.equal(lesson(defaults(),0,.3),null);
assert.equal(lesson({...defaults(),drums:false},88,.4),null);
assert.equal(J.midi([],[]),null);
let combinations=0;
for(const scene of J.scenes){
 assert.equal(scene.upper[1].by,'Qwen2.5 3B');assert.equal(scene.lower[1].by,'LFM2 1.2B');
 assert.equal(scene.lower.at(-1).by,'TwIL 8B');
 for(const u of scene.upper)for(const l of scene.lower){
   const q=setPoem(u,l);
   assert.deepEqual([...new Set(q.events.map(e=>e.lane))].sort(),['Alto','Bass','Soprano','Tenor']);
   assert(q.events.every(e=>e.dur>0&&e.time>=0&&e.time+e.dur<q.length));
   assert.deepEqual(q.events.filter(e=>e.lane==='Soprano').slice(0,4).map(e=>e.n),[74,76,77,81]);
   assert.deepEqual(q.events.filter(e=>e.lane==='Tenor').slice(0,4).map(e=>e.n),[50,52,55,57]);
   for(const [side,other] of [['Soprano','Tenor'],['Tenor','Soprano']]){
     const change=v=>({...v,gesture:v.gesture==='rise'?'fall':'rise'});
     const alt=side==='Soprano'?setPoem(change(u),l):setPoem(u,change(l));
     const voice=(o,v,before=false)=>o.events.filter(n=>n.lane===v&&(!before||n.time<16*q.p));
     assert.deepEqual(voice(q,side),voice(alt,side));
     assert.deepEqual(voice(q,other,true),voice(alt,other,true));
     assert.notDeepEqual(voice(q,other),voice(alt,other));
   }
   const midi=Buffer.from(J.midi(q.events,q.marks,'Duet'));
   assert.equal(midi.subarray(0,4).toString(),'MThd');assert.equal(midi.readUInt16BE(10),5);assert.equal(midi.readUInt16BE(12),480);
   combinations++;
 }
}
// Processor must forward a 512-sample local block but deliver silence at the output.
let registry,blocks=[];
const work={currentFrame:1280,sampleRate:48000,AudioWorkletProcessor:class {constructor(){this.port={postMessage:d=>blocks.push(d)}}},
  registerProcessor:(name,ctor)=>{assert.equal(name,'openjam-tap');registry=ctor}};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/capture.js'),'utf8'),work);
const tap=new registry();
for(let i=0;i<4;i++){
 const out=new Float32Array(128).fill(.9);assert(tap.process([[new Float32Array(128).fill(.125)]],[[out]]));
 assert(out.every(x=>x===0));work.currentFrame+=128;
}
assert.equal(blocks.length,1);assert.equal(blocks[0].t,1280/48000);assert.equal(blocks[0].v.length,512);assert(blocks[0].v.every(v=>v===.125));
console.log(JSON.stringify({curatedPairings:combinations,syntheticPulses:trials.length,maxFirstBeatErrorMs:Math.max(...trials.map(t=>Math.abs(t.delta))),
maxRelativeTempoError:Math.max(...trials.map(t=>t.relative)),noBeatControls:3,chordWindows:counts}));

require('../dist/score.js');
let exchanges=0;
for(const scene of J.scenes)for(const upper of scene.upper)for(const lower of scene.lower){
  for(const one of ['upper','lower','both']){
    const data=J.shareScore(scene.key,one,k=>({upper,lower})[k]);
    const q=J.parseScore(data);
    assert.deepEqual(Object.keys(q.parts),one==='both'?['upper','lower']:[one]);
    for(const [key,v] of Object.entries(q.parts)){
      const r={upper,lower}[key];
      assert.deepEqual(v,{lines:r.lines,gesture:r.gesture});
    }
    if(one==='both')assert.deepEqual(setPoem(q.parts.upper,q.parts.lower),setPoem(upper,lower));
    exchanges++;
  }
}
const ok={lines:['Rain falls.','One word.'],gesture:'rise'};
const accept={format:'melopoetics-score-1',scene:'glass',parts:{upper:ok}};
const bad=[{},null,{...accept,scene:'__proto__'},{...accept,format:'next'},
  {...accept,parts:{}},{...accept,parts:{either:ok}},{...accept,parts:{upper:{...ok,by:'a'}}},
  {...accept,token:1},...['jump','line','',{},false].map(gesture=>({...accept,parts:{upper:{...ok,gesture}}})),
  ...[['x'],['',''],[' A','B'],['x','y','z'],['x'.repeat(106),'y'],['y','z '.repeat(11)+'z'],['a\nb','x']].map(lines=>({...accept,parts:{upper:{...ok,lines}}}))];
for(const o of bad)assert.throws(()=>J.parseScore(JSON.stringify(o)));
for(const s of ['{',''.padStart(4100),'{"__proto__":1}'])assert.throws(()=>J.parseScore(s));
console.log(JSON.stringify({exchanges,malformed:bad.length+3}));
