/* No UI, network, microphone, training, or recorded music. This is a
   regression suite for the exercise contract, not independent adjudication. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const H=require('../dist/harmony.js');
const save=(file,content)=>{if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],file),content)};
function problem(s,tonic=0,approach='dominant'){
  const key={tonic,mode:'major'},blank=()=>s.map(()=>null);
  return {key,meter:4,pickup:0,hold:1,cadence:{...key,approach},figures:null,
    voices:{S:s,A:blank(),T:blank(),B:blank()}};
}
const clone=structuredClone;
const has=(r,code)=>r.issues.some(i=>i.code===code&&!i.fixed);
const hear=(...stacks)=>{
  const a=H.lines(stacks);return H.review(problem(a.S),a);
};
// Hand-written two-chord controls. No score library is loaded at this point.
const given=problem([71,72]),good=[[71,62,55,43],[72,64,55,48]];
const ok=hear(...good);
assert.equal(ok.pass,true);
assert.equal(ok.score,100);
assert.deepEqual(ok.chords,['G','C']);
assert.equal(Object.values(H.weights).reduce((x,y)=>x+y),100);
assert.equal(hear([71,67,62,43],[72,67,64,48]).pass,true);
const disagree=H.compare(given,H.lines(good),H.lines([[71,67,62,43],[72,67,64,48]]));
assert.deepEqual(disagree.pitch,{matches:2,total:6});
assert.deepEqual(disagree.chord,{matches:2,total:2});
assert.deepEqual(disagree.bass,{matches:2,total:2});
assert(has(hear([67,64,55,48],[69,65,57,50]),'fifths'));
assert(has(hear([67,64,55,48],[69,65,57,50]),'octaves'));
assert(!has(hear([67,64,55,48],[69,65,57,38]),'fifths')); // Opposite motion between compound fifths.
assert(!has(hear([67,64,55,48],[67,64,55,48]),'octaves'));
assert(has(hear([72,64,60,48],[77,69,65,53]),'octaves'));
assert(has(hear([67,60,60,48],[69,62,62,50]),'octaves'));
const single=hear([71,67,55,43],[72,64,60,48]);
assert.equal(single.issues.some(x=>x.code==='octaves'&&x.blocking),true);
assert.equal(single.pass,false);
assert(single.score>=80); // A single veto can be decisive.
assert(has(hear([71,62,55,43],[72,76,55,48]),'crossing'));
assert(has(hear([71,62,55,43],[72,54,55,48]),'range'));
assert(has(hear([71,62,55,43],[72,55,52,48]),'wide'));
assert(has(hear([71,62,55,43],[72,64,55,43]),'inversion'));
assert(has(hear([71,62,55,43],[69,64,60,45]),'arrival'));
assert(has(hear([69,65,60,41],[72,64,55,48]),'approach'));
assert(has(hear([71,62,59,43],[72,64,55,48]),'doubleLead'));
assert(has(hear([71,62,55,43],[67,64,60,48]),'leading'));
assert(!has(hear([74,71,55,43],[76,67,60,48]),'leading'));
assert(has(hear([71,65,62,43],[72,67,64,48]),'seventh'));
assert(!has(hear([71,65,62,43],[72,64,55,48]),'seventh'));
assert(has(hear([71,62,55,43],[72,64,55,31]),'range'));
assert(has(hear([71,62,55,43],[72,64,55,30]),'leap'));
assert(has(hear([72,66,59,48],[72,64,55,48]),'colour'));
const immovable=problem([67,69]);
immovable.voices.B=[48,50];
const r0=H.review(immovable,immovable.voices);
assert(r0.issues.some(x=>x.code==='fifths'&&x.fixed&&x.points===0&&!x.blocking));
assert.equal(r0.score,null);assert.equal(r0.pass,null);assert.equal(r0.missing,4);
const alone=H.harmonize(given);H.check(given,alone);
assert.throws(()=>H.harmonize(problem([])));
assert.throws(()=>H.harmonize(problem(Array(65).fill(67))));
assert.throws(()=>H.harmonize(problem([null])));
assert.throws(()=>H.harmonize(problem([67.5])));
assert.throws(()=>H.harmonize({...given,reference:alone}));
for(const bad of [{key:null},{cadence:given.key},{meter:5},{pickup:4},{hold:0},{figures:['6','6']}]){
  assert.throws(()=>H.harmonize({...given,...bad}));
}
for(const bad of [{S:[72,71]},{A:[null]},{T:[97,65]},{B:[42,NaN]},{A:[,60]},{T:'voice'}]){
  assert.throws(()=>H.review(given,{...alone,...bad}));
}
assert.throws(()=>H.compare(given,alone,given.voices));
for(const k of ['ear','sound','band','player','offbeat','phrases','mix','chorales','lessons'])require('../dist/'+k+'.js');
const J=globalThis.OpenJam,C=J.chorale;
const times=(x,y)=>assert(Math.abs(x-y)<.00002,[x,y].join(' vs '));
let locked=0,plays=0;
const list=[],buckets={};
for(const w of ['269','347','bass']){
  const bass=w==='bass';
  if(!bass){
    const size=w==='269'?63:52,song=C.full(w,{colour:'quartet',bpm:60});
    assert.equal(song.marks.length,size);
    times(song.length,size+6*.6);
    assert.equal(song.events.length,w==='269'?223:229);
    assert.equal(song.marks.filter(m=>m.p>1).length,6);
    assert.equal(song.marks[0].beat,w==='269'?2:3);
    assert.equal(song.marks[1].beat,0);
    const straight=C.full(w,{bpm:60,breath:false});
    times(straight.length,size);
    for(const [v,lane] of H.names.entries()){
      const events=straight.events.filter(e=>e.lane===lane);
      let end=0;
      for(const [j,[pitch,len]] of J.chorales[w].parts[v].entries()){
        const e=events[j];assert.equal(e.n,pitch);times(e.time,end);times(e.dur,len/4);
        end+=len/4;
      }
      times(end,size);
    }
    save('BWV-'+w+'.mid',C.midi(song));
  }
  for(let i=0;i<(bass?2:6);i++)for(const k of bass?['SAT']:C.exercises){
    const q=C.lesson(w,i,k),t=q.task,initial=clone(t);
    assert.equal(H.check(t),q.size);
    assert.equal(H.review(t,t.voices).missing,q.size*k.length);
    const a=H.harmonize(t),r=H.review(t,a),m=H.compare(t,a,q.reference);
    assert.deepEqual(t,initial);assert.equal(r.missing,0);
    assert.equal(r.pass,true,[w,i,k,JSON.stringify(r.issues)].join(' '));
    assert.deepEqual(a,H.harmonize(clone(t)));
    assert.equal(m.pitch.total,q.size*k.length);
    assert.equal(m.bass.total,k.includes('B')?q.size:0);
    assert.equal(m.chord.total,q.size);
    const same=H.compare(t,q.reference,q.reference);
    assert.equal(same.pitch.matches,m.pitch.total);
    assert.equal(same.chord.matches,q.size);
    const test=clone(t);
    test.voices[k[0]][0]=k[0]==='B'?42:60;
    const constrained=H.harmonize(test);
    H.check(test,constrained);
    assert.equal(constrained[k[0]][0],test.voices[k[0]][0]);locked++;
    const state=C.state(q);
    state.answer[k[0]][0]=a[k[0]][0];state.assisted[k[0]][0]=true;
    const saved=C.pack(q,state),draft=JSON.parse(saved).draft;
    assert.deepEqual(Object.keys(draft),[...k]);assert.deepEqual(C.unpack(saved),{q,s:state});
    const free=C.phrase(q,a,72),compiled=J.compile(free);
    const straight=C.reading(q,a,{breath:false,bpm:72,colour:'quartet'});
    const pad=bass?0:t.meter-1;
    assert.equal(free.bars.length,Math.ceil((q.size-1+t.hold+pad)/t.meter));
    assert.equal(compiled.events.length,straight.events.length);
    for(const [j,e] of compiled.events.entries()){
      const f=straight.events[j];assert.equal(e.n,f.n);assert.equal(e.lane,f.lane);
      times(e.time,f.time+pad*60/72);times(e.dur,f.dur);
    }
    const voices=C.reading(q,a,{read:'given'});
    assert(voices.events.every(e=>!k.includes(e.lane[0])));
    const missing=C.reading(q,a,{listen:'open'});
    assert.equal(missing.events.length,k.length*q.size);
    assert.equal(straight.events.length,voices.events.length+missing.events.length);
    assert(C.reading(q,t.voices,{listen:'open'}).events.length===0);
    const b=C.reading(q,a,{listen:'B',bpm:54});
    assert(b.events.every(e=>e.lane==='Bass'&&e.dur>0&&e.time+e.dur<=b.length+1e-6));
    times(b.length,(q.size-1+t.hold+.6)*60/54);
    const pair=C.pair(q,a,0);
    assert.equal(pair.marks.length,4);
    assert.equal(pair.marks[0].read,'draft');assert.equal(pair.marks[2].read,'source');
    times(pair.marks[2].time,pair.marks[1].time+pair.marks[1].p+.85);
    if(bass)assert(!r.issues.length);
    const bucket=buckets[k]??={tasks:0,passes:0,referencePasses:0,heldPasses:0,
      matches:0,notes:0,chords:0,beats:0,basses:0,openBass:0};
    bucket.tasks++;bucket.passes+=+r.pass;bucket.referencePasses+=+H.review(t,q.reference).pass;
    bucket.matches+=m.pitch.matches;bucket.notes+=m.pitch.total;
    bucket.chords+=m.chord.matches;bucket.beats+=m.chord.total;
    bucket.basses+=m.bass.matches;bucket.openBass+=m.bass.total;
    if(!bass){
      const still=clone(t.voices);
      for(const v of k)still[v].fill({A:62,T:55,B:43}[v]+(w==='347'?2:0));
      bucket.heldPasses+=+H.review(t,still).pass;
    }
    list.push({work:w,phrase:i+1,open:k,score:r.score,pass:r.pass,reference:H.review(t,q.reference),agreement:m});
    plays++;
  }
}
save('harmonic-check.json',JSON.stringify({buckets,list},null,2)+'\n');
assert.equal(plays,62);
assert.equal(locked,plays);
assert.equal(buckets.AT.beats,105);
assert.equal(buckets.ATB.notes,315);
assert(buckets.AT.matches<210);assert(buckets.ATB.heldPasses<12);
// Same melody, same request, two different answers by Bach. No page
// number or access to reference data can distinguish these requests.
const [p,q]=[1,5].map(i=>C.lesson('269',i,'ATB'));
assert.deepEqual(p.original[0],q.original[0]);assert.deepEqual(p.task,q.task);
assert.notDeepEqual(p.reference.B,q.reference.B);
assert(H.review(p.task,p.reference).pass&&H.review(q.task,q.reference).pass);
const baseline=H.harmonize(p.task),db=J.chorales;
try{
  Object.defineProperty(J,'chorales',{configurable:true,get(){throw Error('Reference was opened')}});
  assert.deepEqual(H.harmonize(q.task),baseline);assert(H.review(q.task,baseline).pass);
}finally{Object.defineProperty(J,'chorales',{configurable:true,writable:true,value:db})}
const twins=C.twins({bpm:72,listen:'S'});
assert.equal(twins.marks.length,18);assert.equal(twins.events.length,12);
assert.deepEqual(twins.events.slice(0,6).map(e=>e.n),twins.events.slice(6).map(e=>e.n));
const lesson=C.lesson('347',5),check=H.review(lesson.task,lesson.reference);
assert(check.issues.some(z=>z.code==='octaves'&&z.column===8&&z.voices.join('')==='ST'));
const finer=C.octaves({bpm:60});
assert(finer.events.every(e=>['Soprano','Tenor'].includes(e.lane)));
assert(!finer.events.some(e=>e.n===66&&e.time<5));assert(finer.events.some(e=>e.n===66&&e.time>6));
const readings=C.variants({bpm:60});
const [a1,a2]=[0,5.85].map(t=>readings.events.filter(e=>t<=e.time&&e.time<t+5).map(e=>[e.lane,e.n]));
assert.equal(a1.length,a2.length);
assert.deepEqual(a1.filter((v,j)=>v[1]!==a2[j][1]),[['Tenor',57]]);
assert.deepEqual(a2.filter((v,j)=>v[1]!==a1[j][1]),[['Tenor',59]]);
assert.equal(C.lesson('269',3,'T').reference.T[2],57);
const minor=C.lesson('bass',1,'SAT');
const miss=clone(minor.reference);miss.S[1]=70;miss.T[1]=52;
assert.equal(H.review(minor.task,miss).chords[1],'B♭°/C♯');
assert(has(H.review(minor.task,miss),'figure')); // B-flat diminished re-spelled above C-sharp
const natural=clone(minor.reference);natural.A[6]=60;
assert(has(H.review(minor.task,natural),'figure'));
assert(H.review(minor.task,minor.reference).pass);
assert.equal(H.review(minor.task,H.harmonize(minor.task)).chords[1],'A/C♯');
const sample=C.lesson(),s=C.state(sample);s.answer=H.harmonize(sample.task);
const goodDraft=JSON.parse(C.pack(sample,s));
for(const change of [
  o=>o.work='0',o=>o.format='open-jam-phrase-1',o=>o.phrase=6,o=>o.phrase=-1,o=>o.open='S',
  o=>o.source={},o=>o.draft.B=[],o=>o.draft.A.pop(),o=>o.draft.A[0]=[63,1],o=>o.draft.T[1]=[80,false,null],
  o=>o.draft.T[2]=[99,false],o=>o.draft.T[1]=[64.1,false],o=>o.draft.A=null,o=>o.draft.A[0]='64'
]){
  const bad=clone(goodDraft);change(bad);assert.throws(()=>C.unpack(JSON.stringify(bad)));
}
assert.throws(()=>C.unpack(' '.repeat(8193)));
assert.throws(()=>C.full('bass'));assert.throws(()=>C.lesson('bass',0,'A'));
assert.throws(()=>C.pair(sample,s.answer,-1));
for(const options of [{from:-1},{to:99},{listen:'choir'},{colour:'noise'},{bpm:1},{read:'unknown'}]){
  assert.throws(()=>C.reading(sample,s.answer,options));
}
const example=C.reading(sample,s.answer,{colour:'quartet',bpm:72});
save('chorale-269.mid',C.midi(example));save('chorale-269.wav',J.phraseWav(example));
console.log('Chorale desk passed · 60 Bach assignments, 2 bass studies, 62 locked-note repeats, 2 full scores, pairs and draft validation.');
console.log('Pilot classroom diagnostics (shared rules, no blind test)',JSON.stringify(buckets));
