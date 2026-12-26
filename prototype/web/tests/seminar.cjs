/* The third chair, cross-voice effects, controlled inputs and persistence.
   Run after node research/classroom.cjs build. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const f of 'ear sound band player phrases mix harmony chorales lessons recall apprentice seminar'.split(' '))require('../dist/'+f+'.js');
const J=globalThis.OpenJam,{chorale:C,harmony:H,seminar:U,apprentice:L}=J;
const dir=process.argv[2]||'build',get=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const report=get('class-report.json'),results=get('class-results.json');
const seats=['glion','net'],parts=['A','T'];
const plan=U.fresh(),cold=L.teach([]),q=C.lesson('347',0,'A'),pair=C.lesson('347',0,'AT');
const demo=U.experiment();
assert.equal(L.parameters,840);
assert.equal(report.parameters,L.parameters);
assert.equal(report.rule.same,62);
assert.deepEqual(report.steps.map(r=>r.glion.same),[56,58,57,61,64,61,64]);
assert.deepEqual(report.steps.map(r=>r.net.same),[56,56,58,57,59,58,62]);
assert.deepEqual(report.steps.map(r=>r.net.accepted),[12,12,12,10,12,10,12]);
assert.deepEqual(report.steps.map(r=>r.glion.accepted),[12,12,11,11,11,11,11]);
assert.deepEqual(report.controls.map(r=>r.net.same),[62,63,62,63,60,62]);
assert.deepEqual(report.controls.map(r=>r.netShuffled.same),[31,29,31,31,32,31]);
assert.deepEqual(report.controls.map(r=>r.glionShuffled.same),[46,54,53,51,49,55]);
for(const r of report.steps)for(const k of seats){
  assert.equal(r[k].reachable,95);assert.equal(r[k].total,96);
}
const poison=()=>{throw Error('Unexpected access to the transfer score')};
const source=Object.getOwnPropertyDescriptor(J.chorales,'347');
let model;
try{
  Object.defineProperty(J.chorales,'347',{get:poison,configurable:true});
  model=U.train(plan);
  for(const seat of seats)for(const l of [q,pair]){
    const masked=U.write(model,seat,{open:l.open,task:l.task,get reference(){return poison()}});
    assert.equal(H.check(l.task,masked),l.size);
  }
}finally{Object.defineProperty(J.chorales,'347',source)}
assert.deepEqual(model,U.train(plan));
assert.equal(model.memory.A.length,57);assert.equal(model.memory.T.length,57);
assert.equal(model.w.length,840);assert(model.w.every(Number.isFinite));
assert(model.w.some((v,i)=>v!==cold.w[i]));
const copy=structuredClone(model);
for(let j=0;j<12;j++){
  const e=U.ear(j),k=e.k,l=e.q;
  assert.deepEqual(U.write(cold,'glion',l),U.write(cold,'net',l));
  const suggested=[];
  for(const seat of seats){
    const snapshot=structuredClone(l.task),{answer,tables}=L.write(model,seat,l.task,k);
    assert.deepEqual(snapshot,l.task);
    assert.deepEqual(answer[k],results[seat][j].written);
    for(const id of H.parts)if(id!==k)assert.deepEqual(answer[id],l.task.voices[id]);
    assert(answer[k].every(n=>Number.isInteger(n)));
    for(const t of tables){
      assert.equal(t.p.length,20);
      assert(t.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1));
      assert(Math.abs(t.p.reduce((a,b)=>a+b)-1)<1e-10);
    }
    suggested.push(answer[k][e.i]);
  }
  assert(suggested.includes(e.wrong[k][e.i]));
  assert.equal(e.right[k].filter((v,i)=>v!==e.wrong[k][i]).length,1);
  for(const flip of [true,false]){
    const z=U.ear(j,flip),a=U.earMusic(z,'A'),b=U.earMusic(z,'B');
    const solution=U.earMusic(z,'answer'),all=U.earMusic(z,'all');
    assert.equal(a.events.length,3);
    assert.equal(a.length,b.length);assert.equal(a.length,all.length);
    assert.deepEqual(solution,flip?a:b);assert.notDeepEqual(a,b);
    assert.deepEqual(solution.events,all.events.filter(x=>x.lane===solution.events[0].lane));
  }
}
assert.deepEqual(model,copy);
for(const seat of seats){
  const locked=structuredClone(q.task);
  locked.voices.A[2]=60;
  assert.equal(L.write(model,seat,locked,'A').answer.A[2],60);
  locked.voices.A[2]=75;
  assert.throws(()=>L.write(model,seat,locked,'A'),/outside/);
  assert.throws(()=>L.write(model,seat,pair.task,'T'),/three/);
  assert.throws(()=>L.write(model,seat,q.task,'S'),/three/);
  assert.throws(()=>L.duet(model,C.lesson('347',0,'B').task,seat),/outer/);
}
assert.throws(()=>U.replace(plan,q,q.reference.A),/practice/);
assert.throws(()=>U.replace(plan,demo.q,[null]),/Finish/);
assert.throws(()=>L.teach(U.practice(plan).concat(U.practice(plan))),/plan/);
assert.throws(()=>L.teach(U.practice(plan),-1),/plan/);
assert.throws(()=>L.write(model,'bach',q.task,'A'),/learner/);
assert.throws(()=>U.ear(12));
const glion=U.write(model,'glion',q),net=U.write(model,'net',q);
assert.deepEqual(glion.A,[64,66,66,66,66,64,63,59]);
assert.deepEqual(net.A,[64,66,64,66,66,64,62,59]);
assert.equal(U.mark(q,glion).same,7);assert.equal(U.mark(q,net).same,7);
glion.A[2]=net.A[2];
assert.deepEqual(glion,q.reference);
assert.equal(demo.q.reference.A[6],59);assert.equal(demo.answer.A[6],60);
const modified=U.train(demo.plan);
assert.equal(modified.memory.A.filter((e,i)=>e.fromBass!==model.memory.A[i].fromBass).length,1);
assert.deepEqual(modified.memory.T,model.memory.T);
assert.notDeepEqual(modified.w,model.w);
const trace=U.trace(model,modified),totals={toward:0,away:0,other:0};
assert.deepEqual(trace.counts,{glion:2,net:5});
for(const t of trace.notes){
  assert.equal(t.part,t.seat==='glion'?'A':'T');
  const pitch=C.lesson('347',t.phrase,t.part).reference[t.part][t.column];
  totals[t.later===pitch?'toward':t.earlier===pitch?'away':'other']++;
}
assert.deepEqual(totals,{toward:2,away:3,other:2});
assert.deepEqual(U.trace(model,model),{counts:{glion:0,net:0},notes:[]});
for(const p of [plan,{...plan,step:0},demo.plan,{...demo.plan,step:0}]){
  const m=U.train(p),data=U.pack(p,m),load=U.unpack(data);
  assert.deepEqual(load,{plan:p,model:m});assert.equal(U.pack(load.plan,load.model),data);
}
for(const f of [x=>x.step=7,x=>x.identity='person',x=>x.practice='347',x=>x.weights.pop(),
                x=>x.weights[8]+=1,x=>x.weights[0]=null,x=>x.memory.A[0].cues.pop(),
                x=>x.memory.T.reverse(),x=>x.lines[0][3]=null,x=>x.lines[0][6]=59]){
  const data=JSON.parse(U.pack(demo.plan,modified));f(data);
  assert.throws(()=>U.unpack(JSON.stringify(data)));
}
for(const bad of ['{}','null','',U.pack(plan,model)+' '.repeat(98304)])assert.throws(()=>U.unpack(bad));
for(const first of seats){
  const r=U.recital(model,{first}),ref=C.full('347');
  assert.equal(r.takes.length,6);assert.deepEqual(r.marks,ref.marks);
  assert.equal(r.takes[3].answer.T.at(-1),first==='net'?62:63);
  assert.equal(r.takes[3].answer.B.at(-1),47);
  for(const [i,t] of r.takes.entries()){
    if(i)assert.notEqual(t.alto,r.takes[i-1].alto);
    assert.deepEqual(t.answer,U.write(model,t.alto,t.q));
  }
  for(const lane of ['Soprano','Bass'])assert.deepEqual(r.events.filter(e=>e.lane===lane),ref.events.filter(e=>e.lane===lane));
  for(const k of parts){
    const lane=H.names[H.parts.indexOf(k)],guide=U.rehearse(r,k,'solo',false);
    const all=U.rehearse(r,k,'all'),minus=U.rehearse(r,k,'minus'),backing=U.rehearse(r,k,'minus',false);
    assert.equal(all.length,minus.length);assert.equal(guide.events.length,48);
    assert.equal(minus.events[0].n,guide.events[0].n);
    assert.deepEqual(minus.events.slice(0,3).map(e=>e.voice),['piano','rim','rim']);
    assert(!minus.events.some(e=>e.lane===lane));
    assert.equal(minus.marks[3].time,2.5);
    assert.deepEqual(guide.events,r.events.filter(e=>e.lane===lane));
    assert.deepEqual(backing.events,r.events.filter(e=>e.lane!==lane));
    for(const m of guide.marks){
      const e=guide.events.find(e=>e.time<=m.time+1e-8&&e.time+e.dur>m.time+1e-8);
      assert.equal(e.n,m.n);
    }
  }
}
assert.throws(()=>U.recital(model,{first:'unknown'}));
assert.throws(()=>U.rehearse(null,'B','minus'));
assert(U.rehearse(U.recital(model,{bpm:54}),'T','minus').length<90);
console.log('Classroom passed. Transfer protected, 12 real foils, 7 changed answers, 2 role orders, 4 backing parts and checked class files.');
