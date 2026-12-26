/* Development signals only. The microphone path gets blocks of samples,
   never the source score, pitch, future hits or the expected answer. */
const assert=require('node:assert/strict');
for(const file of ['ear','sound','band','mix','phrases','harmony','chorales','lessons','phrasing'])
  require('../dist/'+file+'.js');
const J=globalThis.OpenJam,B=J.phrasing,rate=J.rate;
const parts=['347','269'],voices=['guitar','piano','harpsichord','organ'];
const shapes=Object.keys(B.gestures);
let seed=345;
function room(wave,level){
  if(level)for(let i=0;i<wave.length;i++){
    seed=(1664525*seed+1013904223)>>>0;
    wave[i]+=level*((seed/4294967296-.5)*1.5+.25*Math.sin(2*Math.PI*60*i/rate));
  }
  return wave;
}
function listen(work,signal,block=256){
  let base,now=0,soft=null;
  const b=new B.Partner(work),onsets=[];
  const ear=new B.CueEar(rate,v=>{soft=v},t=>{
    base??=t;
    onsets.push(t);
    b.hit(Math.round((t-base)*1000),Math.round((now-base)*1000));
  });
  for(let i=0;i<signal.length;i+=block){
    const chunk=signal.subarray(i,i+block);
    now=(i+chunk.length)/rate;ear.push(chunk,i/rate);
    if(base!==undefined)b.advance(Math.round((now-base)*1000));
  }
  assert.notEqual(soft,null);
  return {b,onsets,soft};
}
function measure(work,shape,voice,level,octave,noise=0,offset=.8){
  const ref=B.example(work,shape),lead=ref.events.filter(e=>e.source==='guest');
  const events=lead.map(e=>({...e,n:e.n+octave,time:e.time+offset,voice,vol:e.vol*level}));
  const signal=room(J.render(events,B.compare(ref).live.length+1.25),noise);
  const {b,onsets,soft}=listen(work,signal);
  assert.equal(soft,noise<.001);
  const errors=events.map((e,i)=>onsets[i]==null?Infinity:Math.abs(e.time-onsets[i]));
  const max=Math.max(...errors);
  // Every trigger, including extras after the last cue, counts.
  const correct=b.full&&onsets.length===8&&max<.055;
  if(correct){
    const saved=B.read(JSON.stringify(B.record(b,'mic'))).b;
    assert.deepEqual(saved.events,b.events);
    assert(b.cues.every(c=>c.heard>c.t));
    assert(b.events.every(e=>e.source==='guest'||e.time*1000+.00001>=b.cues[e.cue].heard));
    assert.deepEqual(b.cues.map(c=>c.action==='return'),ref.cues.map(c=>c.action==='return'));
  }
  return {correct,max,got:onsets.length};
}
let peak=0,success=0,tests=0;
for(const work of parts)for(const voice of voices)for(const shape of shapes){
  for(const offset of [.5,.8])for(const level of [.15,.6,1])for(const octave of [0,-12]){
    const {correct,max}=measure(work,shape,voice,level,octave,0,offset);
    tests++;success+=Number(correct);peak=Math.max(peak,max);
  }
}
console.log('Cue detector · '+success+'/'+tests+' clean synthetic lines, max onset error '+(peak*1000).toFixed(2)+' ms.');
assert.equal(success,tests);
for(const noise of [.00028,.003,.008]){
  let correct=0,count=0,extra=0;
  const silent=listen('347',room(new Float32Array(6*rate),noise));
  assert.equal(silent.onsets.length,0);
  for(const voice of voices)for(const shape of shapes){
    const r=measure('347',shape,voice,.7,0,noise);
    count++;correct+=Number(r.correct);extra+=Math.max(0,r.got-8);
  }
  console.log('Room scale '+noise+' · '+correct+'/'+count+' cleanly recovered lines, '+extra+' excess attacks, 0 attacks in six seconds of noise alone.');
  // Keep the misses visible. This is a regression floor on generated inputs,
  // not evidence about a particular instrument or room.
  assert(correct>=14&&extra<=1);
}
