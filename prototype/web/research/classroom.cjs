/* Transparent classroom pilot. There are two development tunes, no blind
   benchmark. Compare against the same priors with and without examples. */
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
for(const f of 'harmony chorales lessons recall apprentice seminar'.split(' '))require('../dist/'+f+'.js');
const {harmony:H,apprentice:L,chorale:C,seminar:U}=globalThis.OpenJam;
const seats=['glion','net'],parts=['A','T'];
function shuffled(examples,seed){
  let z=seed;
  const out=structuredClone(examples);
  for(const part of parts){
    const group=out.filter(x=>x.part===part),notes=group.flatMap(g=>g.line);
    for(let j=notes.length-1;j>0;j--){
      z=(Math.imul(z,22695477)+1)>>>0;
      const k=Math.floor((z/4294967296)*(j+1));
      [notes[k],notes[j]]=[notes[j],notes[k]];
    }
    for(const g of group)g.line=notes.splice(0,g.line.length);
  }
  return out;
}
const round=n=>Number(n.toFixed(5));
function trial(model,seat,inspect=false){
  const result={same:0,total:0,accepted:0,flags:0,meanMark:0};
  const details=[],queries=[];
  let bits=0,n=0;
  for(let i=0;i<6;i++)for(const part of parts){
    const q=C.lesson('347',i,part);
    const {answer,tables}=seat==='rule'?{answer:H.harmonize(q.task)}:L.write(model,seat,q.task,part);
    const grade=U.mark(q,answer);
    result.same+=grade.same;result.total+=grade.total;result.accepted+=Number(grade.pass);
    result.flags+=grade.flags;result.meanMark+=grade.points;
    if(tables)for(const [column,t] of tables.entries()){
      const pitch=q.reference[part][column];
      const p=t.p[pitch-t.first];
      if(p!==undefined){bits-=Math.log2(p);n++}
      if(inspect&&seat==='glion')queries.push({part,phrase:i,column,cues:t.cues,hits:t.hits});
    }
    details.push({phrase:i+1,part,...grade,written:answer[part]});
  }
  result.meanMark=round(result.meanMark/details.length);
  assert.equal(result.total,96);
  if(n){assert.equal(n,95);result.reachable=n;result.bits=round(bits/n)}
  return inspect?{result,details,queries}:result;
}
function pilot(){
  const report={scope:'Transfer inside one development pair. BWV 269 taught, BWV 347 scored. A and T separately.',
    parameters:L.parameters,rule:trial(null,'rule'),steps:[],controls:[]};
  const results={},probes=[];
  const main=U.practice(U.fresh());
  for(let step=0;step<=6;step++){
    const m=L.teach(main.slice(0,2*step));
    const row={step,memories:m.memory.A.length*2};
    for(const seat of seats){
      const {result,details,queries}=trial(m,seat,true);
      if(!step)assert.deepEqual(row.glion||result,result);
      if(seat==='glion')probes.push({memory:m.memory,queries});
      row[seat]=result;
      if(step===0)results.before=details;
      if(step===6)results[seat]=details;
    }
    report.steps.push(row);
  }
  for(const seed of [144,7,19,36,42,99]){
    const model=L.teach(main,seed),other=L.teach(shuffled(main,seed),seed);
    const row={seed,net:trial(model,'net'),netShuffled:trial(other,'net'),glionShuffled:trial(other,'glion')};
    if(seed===144)assert.deepEqual(row.net,report.steps[6].net);
    report.controls.push(row);
  }
  return {report,results,probes};
}
function csv(r){
  const out=['series,step,memories,seat,seed,pitch_matches,open_pitches,passes,exercises,flags,mean_rule_score,reachable,local_bits'];
  function add(series,s,count,seat,seed,t){
    out.push([series,s,count,seat,seed,t.same,t.total,t.accepted,12,t.flags,t.meanMark,t.reachable,t.bits].join(','));
  }
  add('rules',0,0,'harmonizer','',r.rule);
  for(const {step,memories,glion,net} of r.steps){
    add('practice',step,memories,'glion','',glion);
    add('practice',step,0,'network',144,net);
  }
  for(const {seed,net,netShuffled,glionShuffled} of r.controls){
    add('seed',6,0,'network',seed,net);
    add('shuffled',6,0,'network',seed,netShuffled);
    add('shuffled',6,114,'glion',seed,glionShuffled);
  }
  return out.join('\n')+'\n';
}
function print(r){
  function line(label,x){const {same,accepted,flags,meanMark,bits}=x;console.log(label,same,accepted,flags,meanMark,bits??'—')}
  console.log('seat · matches /96 · passes /12 · flags · mean mark · bits / reachable note');
  line('rules',r.rule);
  for(const row of r.steps)for(const seat of seats)line(seat+' '+row.step,row[seat]);
  for(const row of r.controls)console.log(row.seed,'net / shuffled net / shuffled Glion',
    ...[row.net,row.netShuffled,row.glionShuffled].map(d=>d.same+' ('+d.bits+')'));
}
if(require.main===module){
  const {report,results,probes}=pilot();print(report);
  if(process.argv[2]){
    fs.writeFileSync(path.join(process.argv[2],'study-results.csv'),csv(report));
    for(const [name,data] of Object.entries({report,results,probes}))
      fs.writeFileSync(path.join(process.argv[2],'class-'+name+'.json'),JSON.stringify(data)+'\n');
  }
}
module.exports={trial,pilot,shuffled,csv};
