/* Two inner-voice learners with the same fixed musical support. The only
   score data seen here are the masked task and deliberate examples. */
(function(G){
'use strict';
const {harmony:H,recall}=G.OpenJam;
const inputs=58,width=14,stride=inputs+2,parameters=width*stride;
const pc=n=>(n%12+12)%12, range=n=>Array.from({length:n},(_,i)=>i);
const inner=['A','T'],types=['glion','net'];
function voice(task,part){
  H.check(task);
  if(!inner.includes(part)||H.parts.some(k=>k!==part&&task.voices[k].includes(null)))
    throw Error('Give the other three voices.');
}
function rng(seed){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
}
function init(seed){
  const next=rng(seed);
  return Float64Array.from({length:parameters},(_,i)=>i%stride===inputs+1?0:(next()-.5)*.52);
}
function readout(w,x,h){
  let score=0;
  for(let i=0;i<width;i++){
    const k=i*stride;
    let z=w[k+inputs];
    for(let j=0;j<inputs;j++)z+=w[k+j]*x[j];
    h[i]=Math.tanh(z);
    score+=w[k+inputs+1]*h[i];
  }
  return score;
}
function normalize(logits){
  const max=Math.max(...logits),shift=logits.map(v=>Math.exp(v-max));
  const sum=shift.reduce((a,b)=>a+b,0);
  return shift.map(v=>v/sum);
}
// One softmax over 20 possible sung pitches. Differentiate the shared
// candidate scorer once per column. The base logit is constant.
function gradient(w,candidates,target,grad){
  grad.fill(0);
  const p=normalize(candidates.map(c=>c.base+readout(w,c.x,c.h)));
  for(let j=0;j<candidates.length;j++){
    const {x,h,pitch}=candidates[j];
    const err=p[j]-(pitch===target?1:0);
    for(let u=0;u<width;u++){
      const k=u*stride;
      grad[k+inputs+1]+=err*h[u];
      const amount=err*w[k+inputs+1]*(1-h[u]*h[u]);
      grad[k+inputs]+=amount;
      for(let t=0;t<inputs;t++)grad[k+t]+=amount*x[t];
    }
  }
  return -Math.log(p[candidates.findIndex(c=>c.pitch===target)]);
}
function* fit(rows,seed){
  const w=init(seed),grad=new Float64Array(parameters);
  const order=range(rows.length),next=rng(seed+17);
  // Rebuild from the same starting point each time. A revisited example
  // replaces its predecessor. No update is ever made during listening.
  for(let epoch=0;epoch<8;epoch++){
    for(let j=order.length-1;j>0;j--){
      const k=Math.floor(next()*(j+1));
      [order[k],order[j]]=[order[j],order[k]];
    }
    let count=0;
    for(const j of order){
      gradient(w,rows[j].candidates,rows[j].target,grad);
      for(let i=0;i<parameters;i++)w[i]-=.044/(1+.25*epoch)*(grad[i]+.001*w[i]);
      if(++count%24===0)yield;
    }
  }
  return w;
}
const harmonies=new Map();
for(const intervals of [[0,4,7],[0,3,7],[0,3,6],[0,4,7,10],[0,3,7,10],[0,4,7,11],[0,3,6,10],[0,3,6,9]]){
  for(let t=0;t<12;t++)harmonies.set(intervals.reduce((b,i)=>b|1<<pc(i+t),0),{root:t,size:intervals.length});
}
function context(task,k,i){
  const {S,A,T,B}=task.voices;
  const mid=k==='A'?T:A,top=S[i],other=mid[i],bass=B[i],root=task.key.tonic;
  const up=k==='A'?top:other,lo=k==='A'?other:bass;
  const last=i===B.length-1;
  const cues=['sop_'+pc(top-bass),'inner_'+pc(other-bass),'span_'+pc(top-other),
    'degree_'+pc(bass-root),'approach_'+(i?Math.sign(B[i]-B[i-1]):'start'),
    'depart_'+(last?'end':Math.sign(B[i+1]-B[i])),
    'figure_'+(i<task.pickup?'upbeat':(i-task.pickup)%task.meter===0?'strong':'weak')];
  return {top,other,bass,root,up,lo,last,cues};
}
function choices(task,k,ctx){
  const {top,other,bass,root,up,lo,last}=ctx;
  const [min,max]=H.limits[k==='A'?1:2];
  const scale=task.key.mode==='major'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10,11];
  const bits=1<<pc(top)|1<<pc(other)|1<<pc(bass);
  return range(max-min+1).map(j=>{
    const n=min+j,a=up-n,b=n-lo,d=pc(n-root);
    const chord=harmonies.get(bits|1<<pc(n)),outside=Number(!scale.includes(d));
    const wide=Math.max(0,a-12)+(k==='A'?Math.max(0,b-12):0);
    const repeat=Number(a===0||b===0);
    const centre=(2*j/(max-min)-1);
    const base=-.32*centre**2-(a<0||b<0?13:0)-1.4*wide-.75*repeat-.72*outside+
      (chord?(chord.size===3?1.35:.6):0)+(last&&chord?.root===task.cadence.tonic ? .95 : 0);
    const x=new Float64Array(inputs);
    x[pc(n-bass)]=x[12+pc(top-n)]=x[24+pc(n-other)]=x[36+d]=1;
    x.set([k==='A'?1:-1,centre,Math.min(1,Math.abs(a)/12),Math.min(1,Math.abs(b)/12),
      repeat,outside,Number(chord?.size===3),Number(chord?.size===4),Number(!!(bits&1<<pc(n))),Number(last)],48);
    return {pitch:n,base,x,h:new Float64Array(width)};
  });
}
function* steps(examples,seed=144){
  if(!Array.isArray(examples)||examples.length>12||!Number.isInteger(seed)||seed<0||seed>4294967295)
    throw Error('Check the lesson plan.');
  const memory={A:[],T:[]},items=[];
  for(const [phrase,{task,part:k,line}] of examples.entries()){
    voice(task,k);
    const [lo,hi]=H.limits[k==='A'?1:2];
    if(!Array.isArray(line)||line.length!==task.voices.S.length||Array.from(line).some(n=>!Number.isInteger(n)||n<lo||n>hi))
      throw Error('Teach a complete line inside the singing range.');
    H.check(task,{...task.voices,[k]:line});
    for(let i=0;i<line.length;i++){
      const ctx=context(task,k,i);
      items.push({candidates:choices(task,k,ctx),target:line[i]});
      memory[k].push({phrase,cues:ctx.cues,fromBass:line[i]-ctx.bass,fromTop:ctx.top-line[i]});
    }
  }
  const w=yield* fit(items,seed);
  return {seed,w,memory};
}
function teach(examples,seed=144){
  const iterator=steps(examples,seed);
  for(;;){const v=iterator.next();if(v.done)return v.value}
}
// Each returned Glion memory votes for its interval over the bass and
// its spacing below the soprano. The cap keeps one memory from repeating
// its vote via both a direct association and a composite recollection.
function votes(records,ctx,hits){
  const ids=[...new Set(hits.flatMap(h=>h.ids))];
  const vote=ids.map(id=>{
    const m=records[id],same=m.cues.filter(k=>ctx.cues.includes(k)).length;
    return {m,weight:(same/ctx.cues.length)**3};
  });
  return n=>{
    let total=0;
    for(const {m,weight} of vote){
      const d=(n-ctx.bass)-m.fromBass;
      total+=weight*((d===0?1.6:pc(d)===0?1:0)+(ctx.top-n===m.fromTop ? .8 : 0));
    }
    return 1.3*Math.log1p(total);
  };
}
function distance(a,b,p,q){
  const change=b-a,leap=Math.abs(change);
  let cost=.22*leap+.31*Math.max(0,leap-4)+(leap===6 ? .55 : 0);
  for(const key of ['top','other','bass']){
    if((q[key]-p[key])*change<=0)continue;
    const interval=Math.abs(p[key]-a)%12;
    if((interval===0||interval===7)&&interval===Math.abs(q[key]-b)%12)cost+=3;
  }
  return cost;
}
// Solve a whole line. 'p' is the local pitch distribution before the
// shared transition cost. A locked pitch is a hard constraint.
function write(model,type,task,part){
  voice(task,part);
  if(!types.includes(type))throw Error('Choose a learner.');
  const memory=model.memory[part],tables=[];
  let prev=null;
  for(const [i,locked] of task.voices[part].entries()){
    const ctx=context(task,part,i),options=choices(task,part,ctx);
    const hits=type==='glion'?recall(memory,ctx.cues):[];
    const bonus=votes(memory,ctx,hits);
    const logits=options.map(c=>c.base+(type==='net'?readout(model.w,c.x,c.h):bonus(c.pitch)));
    const p=normalize(logits);
    tables.push({first:options[0].pitch,p,hits,cues:ctx.cues});
    const layer=[];
    for(let j=0;j<options.length;j++){
      const pitch=options[j].pitch;
      if(locked!==null&&locked!==pitch)continue;
      let best=null,value=prev?-Infinity:0;
      if(prev)for(const m of prev){
        const v=m.value-distance(m.pitch,pitch,m.ctx,ctx);
        if(v>value){value=v;best=m}
      }
      layer.push({pitch,value:value+logits[j],back:best,ctx});
    }
    if(!layer.length)throw Error('A locked note lies outside the singing range.');
    prev=layer;
  }
  const line=[];
  for(let m=prev.reduce((a,b)=>a.value>=b.value?a:b);m;m=m.back)line.push(m.pitch);
  const answer={...task.voices,[part]:line.reverse()};
  H.check(task,answer);
  return {answer,tables};
}
// For two gaps use the existing rule-based harmonizer to supply a
// provisional partner. Alternate two passes. All originally given notes
// stay in place. Only the given parts and the current draft enter each pass.
function duet(model,task,alto='glion'){
  H.check(task);
  if(!types.includes(alto)||task.voices.S.includes(null)||task.voices.B.includes(null))throw Error('Keep both outer parts.');
  const tenor=types.find(t=>t!==alto);
  let answer=H.harmonize(task);
  for(let j=0;j<2;j++)for(const [k,type] of [['A',alto],['T',tenor]]){
    const q={...task,voices:{...answer,[k]:task.voices[k]}};
    answer=write(model,type,q,k).answer;
  }
  H.check(task,answer);return answer;
}
G.OpenJam.apprentice={teach,steps,write,duet,parameters,inputs,width};
})(globalThis);
