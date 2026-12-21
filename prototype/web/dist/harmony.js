/* A small, score-only SATB exercise. No book, audio, DOM, clock, random
   choices or stored answers. Supplied pitches are constraints, never hints.
   The harness can require this file on its own. See docs/chorales.md. */
(function(G){
'use strict';
const parts=['S','A','T','B'],names=['Soprano','Alto','Tenor','Bass'];
const limits=[[60,81],[55,74],[48,67],[40,60]];
const pc=n=>(n%12+12)%12;
const spell='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
const note=n=>n===null?'—':spell[pc(n)]+(Math.floor(n/12)-1);
const weights={independence:28,spacing:16,harmony:18,resolution:16,line:10,cadence:12};
const figures=['5/3','6','6/4','5/♯3'];
const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
const integer=(n,a,b)=>Number.isInteger(n)&&a<=n&&n<=b;
function fields(o,keys){
  return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
}
function requireThat(test,message){if(!test)throw Error(message)}
function check(task,answer=task?.voices){
  requireThat(fields(task,['key','meter','pickup','hold','cadence','figures','voices']),'Check the exercise fields.');
  const tonal=x=>integer(x.tonic,0,11)&&['major','minor'].includes(x.mode);
  requireThat(fields(task.key,['tonic','mode'])&&tonal(task.key)&&
    fields(task.cadence,['tonic','mode','approach'])&&tonal(task.cadence)&&
    ['open','dominant'].includes(task.cadence.approach),'Check the key and cadence.');
  requireThat([3,4].includes(task.meter)&&integer(task.pickup,0,task.meter-1)&&integer(task.hold,1,task.meter),
    'Use a quarter pulse in three or four.');
  const v=task.voices;
  requireThat(fields(v,parts)&&fields(answer,parts)&&Array.isArray(v.S)&&integer(v.S.length,1,64),'Use four parts and 1–64 columns.');
  const n=v.S.length;
  for(const id of parts){
    requireThat([v[id],answer[id]].every(a=>Array.isArray(a)&&a.length===n),'Line lengths must agree.');
    for(let i=0;i<n;i++){
      const given=v[id][i],pitch=answer[id][i];
      requireThat(pitch===null||integer(pitch,24,96),'Use MIDI pitches 24–96 or an open place.');
      requireThat(given===null||given===pitch,'The given parts must stay intact.');
    }
  }
  const f=task.figures;
  requireThat(f===null||Array.isArray(f)&&f.length===n,'Use one figure per column.');
  for(let i=0;i<n;i++){
    requireThat(parts.some(id=>v[id][i]!==null),'Give at least one note at each pulse.');
    if(f)requireThat(figures.includes(f[i])&&v.B[i]!==null,'A figure needs a given bass.');
  }
  return n;
}
const rows=voices=>voices.S.map((_,i)=>parts.map(k=>voices[k][i]));
const lines=chords=>Object.fromEntries(parts.map((k,i)=>[k,chords.map(row=>row[i])]));
function mask(notes){let m=0;for(const n of notes)if(n!==null)m|=1<<pc(n);return m}
const catalog=[],shapes=new Map();
for(const [kind,intervals,suffix] of [
  ['major',[0,4,7],''],['minor',[0,3,7],'m'],['dim',[0,3,6],'°'],
  ['7',[0,4,7,10],'7'],['m7',[0,3,7,10],'m7'],['M7',[0,4,7,11],'maj7'],
  ['half',[0,3,6,10],'ø7'],['dim7',[0,3,6,9],'°7'],
  ['7',[0,4,10],'7'],['major',[0,4],''],['minor',[0,3],'m']
]){
  for(let root=0;root<12;root++){
    const tones=intervals.map(d=>pc(root+d)),bits=mask(tones);
    const seventh=intervals.length===4||kind==='7'?tones.at(-1):null;
    const c={root,kind,tones,bits,seventh,label:spell[root]+suffix,short:!intervals.includes(7)&&['7','major','minor'].includes(kind)};
    catalog.push(c);
    if(!shapes.has(bits))shapes.set(bits,c);
  }
}
function identify(row){return row.includes(null)?null:shapes.get(mask(row))||null}
function figure(c,bass){
  return c&&c.seventh===null&&!c.short?figures[c.tones.indexOf(pc(bass))]:null;
}
function matchesFigure(key,label,c,bass){
  if(!c||figure(c,bass)!==(label==='5/♯3'?'5/3':label))return false;
  if(label==='5/♯3')return key.mode==='minor'&&dominant(c,key.tonic);
  // Count written degrees above the bass, not just pitch classes in a key.
  // A 6 over C-sharp in D minor calls for E and A, never a respelled
  // B-flat diminished chord (B-flat, D-flat and F-flat).
  const degrees=key.mode==='major'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];
  const step=pc(bass-key.tonic);
  const index=key.mode==='minor'&&step===11?6:degrees.indexOf(step);
  if(index<0)return false;
  const intervals=label==='6'?[2,5]:label==='6/4'?[3,5]:[2,4];
  return mask([bass,...intervals.map(j=>key.tonic+degrees[(index+j)%7])])===c.bits;
}
function rootName(c,bass,key){
  const name=c?c.label+(pc(bass)===c.root?'':'/'+spell[pc(bass)]):'';
  return key.mode==='minor'&&key.tonic===2?name.replaceAll('A♯','B♭'):name;
}
function scale(key){
  return mask((key.mode==='major'?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10,11]).map(n=>key.tonic+n));
}
function count(row,tone){return row.filter(n=>n!==null&&pc(n)===tone).length}
function dominant(c,tonic){return c&&pc(c.root-tonic)===7&&['major','7'].includes(c.kind)}
function context(task){
  const allowed=scale(task.key),target=scale(task.cadence);
  return {task,allowed,target,n:task.voices.S.length};
}
// The same checks run in the editor and in the search. Keep a teacher's
// constraints visible as observations, without charging them to the pupil.
function texture(ctx,i,x,c,emit){
  const {task,n}=ctx;
  for(let v=0;v<4;v++){
    if(x[v]===null)continue;
    if(!integer(x[v],...limits[v]))emit('spacing','range',5,[v]);
    if(v===3||x[v+1]===null)continue;
    const d=x[v]-x[v+1];
    if(d<0)emit('spacing','crossing',10,[v,v+1]);
    if(v<2&&d>12)emit('spacing','wide',5,[v,v+1]);
  }
  if(x.includes(null))return;
  if(!c)emit('harmony','colour',6,[0,1,2,3]);
  else{
    if(c.short&&count(x,c.root)<(c.seventh===null?3:2))emit('harmony','thin',3,[0,1,2,3]);
    if(c.seventh!==null&&count(x,c.seventh)>1)emit('resolution','double7',6,[0,1,2,3]);
    const leading=pc(c.root+4);
    if((dominant(c,task.key.tonic)||dominant(c,task.cadence.tonic)||c.kind==='7')&&count(x,leading)>1){
      emit('resolution','doubleLead',6,[0,1,2,3].filter(k=>pc(x[k])===leading));
    }
  }
  if(task.figures&&!matchesFigure(task.key,task.figures[i],c,x[3]))emit('harmony','figure',9,[0,1,2,3]);
  if(i===n-1){
    const g=task.cadence;
    if(c?.root!==g.tonic||c?.kind!==g.mode)emit('cadence','arrival',12,[0,1,2,3]);
    else if(pc(x[3])!==g.tonic)emit('cadence','inversion',4,[3]);
  }
}
function movement(ctx,i,x,y,c,d,emit){
  const motion=y.map((a,v)=>a===null||x[v]===null?null:a-x[v]);
  for(const [v,w] of pairs){
    if(!(motion[v]*motion[w]>0))continue;
    const a=Math.abs(x[v]-x[w])%12,b=Math.abs(y[v]-y[w])%12;
    if(a===b&&(a===7||a===0))emit('independence',a===7?'fifths':'octaves',14,[v,w]);
    else if(v===0&&w===3&&(b===7||b===0)&&Math.abs(motion[v])>2)emit('independence','direct',4,[v,w]);
  }
  for(let v=0;v<4;v++){
    if(motion[v]===null)continue;
    const leap=Math.abs(motion[v]);
    if(leap>(v===3?12:7)||leap===6||leap===11)emit('line','leap',3,[v]);
    if(v<3&&motion[v+1]!==null&&x[v]>=x[v+1]&&y[v]>=y[v+1]&&
      (y[v]<x[v+1]||y[v+1]>x[v]))emit('line','overlap',2,[v,v+1]);
  }
  if(i===ctx.n-1&&ctx.task.cadence.approach==='dominant'&&!x.includes(null)&&!y.includes(null)&&!dominant(c,ctx.task.cadence.tonic)){
    emit('cadence','approach',6,[0,1,2,3]);
  }
  if(!c||!d)return;
  if(c.bits!==d.bits){
    for(let v=0;v<4;v++){
      if(dominant(c,d.root)&&pc(x[v])===pc(c.root+4)&&motion[v]!==1){
        // An inner leading note can fall a third to the fifth of the tonic.
        if(!([1,2].includes(v)&&motion[v]===-4))emit('resolution','leading',6,[v]);
      }
      if(pc(x[v])===c.seventh&&![0,-1,-2].includes(motion[v]))emit('resolution','seventh',5,[v]);
    }
  }
}
const guidance={
  range:'Check the register. Try shifting this note by an octave.',
  crossing:'The lower part sits above its neighbor. Try exchanging the two notes.',
  wide:'Upper neighbors are more than an octave apart. Bring one closer.',
  colour:'This stack falls outside the classroom chords. Listen for a passing tone or suspension before revising.',
  thin:'The fifth is absent. Complete the chord or strengthen the root.',
  double7:'Only one part should have to resolve the chordal seventh.',
  doubleLead:'Two voices share the leading tone. Try doubling the root instead.',
  figure:'The bass intervals do not match the written figure. Check the inversion.',
  arrival:'The final chord misses the requested key or quality.',
  inversion:'Place the requested root in the bass for a firmer close.',
  fifths:'Parallel fifths. Hold a common tone or try contrary motion.',
  octaves:'Parallel octaves or unisons. Give one part a different direction.',
  direct:'The outer parts leap together into a perfect interval. Try a step in the top line.',
  leap:'Listen to this leap in isolation. A nearer chord tone may sing more easily.',
  overlap:'One line enters the previous register of its neighbor. Try retaining a common tone.',
  leading:'At this dominant resolution, try moving the leading tone up a semitone.',
  seventh:'Try holding the seventh or resolving it down a step.',
  approach:'Try a major dominant or dominant seventh before this arrival.'
};
const blocking=new Set(['crossing','fifths','octaves','arrival','figure']);
function review(task,answer=task?.voices){
  const n=check(task,answer),ctx=context(task),stack=rows(answer),chords=stack.map(identify);
  const issues=[],loss=Object.fromEntries(Object.keys(weights).map(k=>[k,0]));
  let missing=0;
  for(let i=0;i<n;i++){
    missing+=stack[i].filter(n=>n===null).length;
    function reporter(start){
      return (category,code,points,voices)=>{
        // A resolution warning depends on both sonorities. Writing a new
        // harmony can make a supplied melody become a tendency tone.
        const affected=['leading','seventh','doubleLead'].includes(code)?[0,1,2,3]:voices;
        const fixed=affected.every(v=>task.voices[parts[v]][i]!==null&&task.voices[parts[v]][start]!==null);
        if(!fixed)loss[category]=Math.min(weights[category],loss[category]+points);
        issues.push({column:i,from:start,voices:voices.map(v=>parts[v]),code,category,fixed,
          points:fixed?0:points,blocking:!fixed&&blocking.has(code),message:guidance[code]});
      };
    }
    texture(ctx,i,stack[i],chords[i],reporter(i));
    if(i)movement(ctx,i,stack[i-1],stack[i],chords[i-1],chords[i],reporter(i-1));
  }
  const score=missing?null:100-Object.values(loss).reduce((a,b)=>a+b,0);
  return {missing,score,pass:score===null?null:score>=80&&!issues.some(q=>q.blocking),loss,issues,
    chords:chords.map((c,i)=>rootName(c,stack[i][3],task.key))};
}
// Agreement is a separate observation. A correct alternative keeps its grade.
function compare(task,answer,reference){
  const n=check(task,answer);
  check(task,reference);
  const mine=rows(answer),theirs=rows(reference);
  requireThat(!theirs.flat().includes(null),'A reference must be complete.');
  const counter=()=>({matches:0,total:0});
  const result={pitch:counter(),bass:counter(),chord:counter(),perPart:Object.fromEntries(parts.map(k=>[k,counter()]))};
  const mark=(bucket,yes)=>{bucket.total++;if(yes)bucket.matches++};
  for(let i=0;i<n;i++){
    let open=false;
    for(const id of parts)if(task.voices[id][i]===null){
      open=true;
      const match=answer[id][i]===reference[id][i];
      mark(result.perPart[id],match);mark(result.pitch,match);
      if(id==='B')mark(result.bass,match);
    }
    if(open)mark(result.chord,!mine[i].includes(null)&&mask(mine[i])===mask(theirs[i]));
  }
  return result;
}
const center=[70,63,56,48];
// Generate vertical choices from the supplied notes. Try seventh chords and
// tonicizations as well as diatonic triads. A marked suspension may have no
// exact chord in this vocabulary, so retain the sounding note and flag it.
function choices(ctx,i,given){
  const maskGiven=mask(given),fixed=given.every(x=>x!==null);
  const {task,n}=ctx,nearEnd=i>=n-3;
  const found=new Map();
  function collect(row){
    const id=row.join(',');
    if(found.has(id))return;
    const chord=identify(row);
    let cost=0;
    texture(ctx,i,row,chord,(_,code,p,vs)=>{
      if(vs.some(k=>given[k]===null))cost+=blocking.has(code)?100:p*2;
    });
    if(chord){
      const bass=pc(row[3]),inv=chord.tones.indexOf(bass);
      if(inv===1)cost+=.55;
      if(inv>1)cost+=chord.seventh===null?3.8:1.2;
      if(chord.short)cost+=chord.seventh===null?3:1.6;
      if(chord.seventh!==null)cost+=1.5;
      if(chord.kind==='dim'&&inv!==1)cost+=2.1;
      if((chord.bits&ctx.allowed)!==chord.bits){
        // A supplied accidental licenses that pitch, not any further ones.
        const foreign=chord.tones.filter(t=>!((ctx.allowed|maskGiven)&(1<<t))).length;
        const local=nearEnd&&(chord.bits&ctx.target)===chord.bits;
        cost+=local ? .8 : 1.25+foreign*4.1;
      }
      if(inv===0&&count(row,chord.root)<2&&chord.seventh===null)cost+=1.1;
      if(!i&&n>2&&chord.root!==task.key.tonic)cost+=1.4;
    }else cost+=9;
    row.forEach((p,k)=>{
      if(given[k]===null)cost+=Math.abs(p-center[k])*.056;
      if(k&&row[k-1]===p)cost+=1.8;
    });
    found.set(id,{row,chord,cost});
  }
  if(fixed)collect(given.slice());
  else{
    const row=given.slice();
    function extend(c,v,loose){
      if(v===4){
        if(loose||mask(row)===c.bits)collect(row.slice());
        return;
      }
      if(given[v]!==null){extend(c,v+1,loose);return}
      const [low,high]=limits[v];
      for(let pitch=low;pitch<=high;pitch++){
        if(!(c.bits&(1<<pc(pitch))))continue;
        if(!loose&&(v&&pitch>row[v-1]||v<3&&given[v+1]!==null&&pitch<given[v+1]))continue;
        row[v]=pitch;
        extend(c,v+1,loose);
      }
    }
    for(const c of catalog)if((maskGiven&c.bits)===maskGiven)extend(c,0,false);
    if(!found.size){
      // Keep locked notes even in a chromatic or crossed assignment.
      const overlap=c=>c.tones.filter(t=>maskGiven&(1<<t)).length;
      const best=Math.max(...catalog.map(overlap));
      for(const c of catalog)if(overlap(c)===best)extend(c,0,true);
    }
  }
  return [...found.values()].sort((a,b)=>a.cost-b.cost).slice(0,48);
}
function connection(ctx,i,a,b){
  const x=a.row,y=b.row,c=a.chord,d=b.chord;
  let cost=0;
  movement(ctx,i,x,y,c,d,(_,code,p)=>{cost+=blocking.has(code)?100:p*2});
  for(let k=0;k<4;k++){
    const move=Math.abs(y[k]-x[k]);
    cost+=k===3?move*.12+(move>7?1.8:0):move*.255+Math.max(0,move-4)*.58;
  }
  if((y[0]-x[0])*(y[3]-x[3])<0)cost-=.47;
  if(c&&d){
    const step=pc(d.root-c.root);
    if(step===5)cost-=1.25;
    if(step===1||step===11)cost+=2.2;
    if(c.root===pc(ctx.task.key.tonic+11)&&c.kind==='dim'&&step!==1)cost+=1.4;
    if(i===ctx.n-1&&b.row[3]%12===ctx.task.cadence.tonic&&dominant(c,d.root)&&pc(x[3])===c.root)cost-=2;
    if(step===0){
      cost+=1.65;
      if(x[3]===y[3])cost+=1.4;
      if(i===ctx.n-1)cost+=3;
    }
    // Prefer an arrival from a dominant, unless the exercise leaves
    // the phrase on a half close. Avoid inert inner parts over long pedals.
    if(i===ctx.n-1&&dominant(c,d.root))cost-=2.1;
    if(i>=2&&a.prev){
      const prev=a.prev.row;
      if(a.prev.chord?.root===c.root&&c.root===d.root)cost+=4;
      for(let k=1;k<=3;k++)if(x[k]===y[k]&&prev[k]===x[k])cost+=k===3?1.3:.62;
    }
    if(c.kind==='7'&&step!==5&&step!==0)cost+=3;
    if(c.kind==='dim'&&step!==1&&step!==0)cost+=2;
    if(dominant(c,ctx.task.key.tonic)&&step===10)cost+=2;
  }
  return cost;
}
function harmonize(task){
  check(task);
  const ctx=context(task);
  let layer=[];
  rows(task.voices).forEach((row,i)=>{
    const next=choices(ctx,i,row);
    for(const candidate of next){
      if(!i){candidate.total=candidate.cost;continue}
      candidate.total=Infinity;
      for(const last of layer){
        const cost=last.total+candidate.cost+connection(ctx,i,last,candidate);
        if(cost<candidate.total){candidate.total=cost;candidate.prev=last}
      }
    }
    layer=next;
  });
  const winner=layer.reduce((a,b)=>a.total<=b.total?a:b);
  const path=[];
  for(let item=winner;item;item=item.prev)path.push(item.row);
  const answer=lines(path.reverse());
  check(task,answer);
  return answer;
}
const H={harmonize,review,compare,check,weights,parts,names,limits,note,spell,rows,lines};
if(typeof module!=='undefined'&&module.exports)module.exports=H;
(G.OpenJam??={}).harmony=H;
})(globalThis);
