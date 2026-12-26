/* The seminar owns the two scores. Learners receive plain masked tasks.
   Only training lines explicitly chosen in the practice tune replace Bach. */
(function(G){
'use strict';
const {harmony:H,chorale:C,apprentice:L}=G.OpenJam;
const parts=['A','T'];
function fresh(){return {step:6,lines:Array(12).fill(null)}}
function index(q){
  if(q.work!=='269'||!parts.includes(q.open))throw Error('Teach an inner voice from the practice tune.');
  return q.phrase*2+parts.indexOf(q.open);
}
function readLine(k,line,size){
  const [lo,hi]=H.limits[k==='A'?1:2];
  if(!Array.isArray(line)||line.length!==size||Array.from(line).some(n=>!Number.isInteger(n)||n<lo||n>hi))
    throw Error('Finish the '+(k==='A'?'alto':'tenor')+' line within '+H.note(lo)+'–'+H.note(hi)+' first.');
  return line.slice();
}
function replace(plan,q,line){
  const id=index(q),lines=plan.lines.slice();
  lines[id]=line===null?null:readLine(q.open,line,q.size);
  return {step:Math.max(plan.step,q.phrase+1),lines};
}
function practice(plan){
  const items=[];
  for(let phrase=0;phrase<plan.step;phrase++)for(const part of parts){
    const q=C.lesson('269',phrase,part);
    items.push({task:q.task,part,line:plan.lines[index(q)]?.slice()||q.reference[part].slice()});
  }
  return items;
}
function train(plan){return L.teach(practice(plan))}
function write(model,seat,q){
  if(q.open==='AT')return L.duet(model,q.task,seat);
  return L.write(model,seat,q.task,q.open).answer;
}
function mark(q,answer){
  const r=H.review(q.task,answer),c=H.compare(q.task,answer,q.reference);
  return {points:r.score,pass:r.pass,flags:r.issues.filter(x=>!x.fixed).length,
    same:c.pitch.matches,total:c.pitch.total};
}
function song(q,answer,options={}){
  return C.reading(q,answer,{...options,read:'draft'});
}
// All hearings use the same given parts, register, tuning, tempo and
// instrument. The edition retains its passing notes only on explicit reveal.
function sequence(q,takes,options={}){
  const marks=[],events=[],starts=[];
  let length=0,patch;
  for(const [n,answer] of takes.entries()){
    const clip=answer==='source'?C.reading(q,q.reference,{...options,read:'source'}):song(q,answer,options);
    if(n)length+=.85;
    starts.push(length);
    for(const e of clip.events)events.push({...e,time:length+e.time});
    for(const m of clip.marks)marks.push({...m,time:length+m.time,take:n});
    patch=clip.patch;length+=clip.length;
  }
  return {length,patch,events,marks,starts};
}
// Join the six settings on the edition's timeline. Keep the two outer
// parts with their original durations, including ties across boundaries.
function recital(model,options={}){
  const {bpm=72,colour='organ',first='net'}=options;
  if(!['net','glion'].includes(first))throw Error('Choose the first alto.');
  const source=C.full('347',{bpm,colour}),takes=[];
  const events=source.events.filter(e=>e.lane==='Soprano'||e.lane==='Bass');
  for(let i=0;i<6;i++){
    const q=C.lesson('347',i,'AT');
    const alto=i%2?(first==='net'?'glion':'net'):first;
    const answer=write(model,alto,q);
    const inner=C.reading(q,answer,{bpm,colour,listen:'open'});
    const start=source.marks.find(m=>m.phrase===i).time;
    for(const e of inner.events)events.push({...e,time:e.time+start});
    takes.push({q,answer,alto});
  }
  return {...source,events:events.sort((a,b)=>a.time-b.time),takes};
}
// The three prep beats complete the pickup measure. WAV practice copies
// include the pitch cue. MIDI uses three beats of rest instead.
function rehearse(concert,part,mode,lead=true){
  if(!parts.includes(part)||!['all','solo','minus'].includes(mode))throw Error('Choose a rehearsal part.');
  const lane=H.names[H.parts.indexOf(part)],p=concert.marks[0].p,delay=lead?3*p:0;
  const events=concert.events.filter(e=>mode==='all'||(e.lane===lane)===(mode==='solo'))
    .map(e=>({...e,time:e.time+delay}));
  const marks=concert.marks.map(m=>({...m,time:m.time+delay,n:concert.takes[m.phrase].answer[part][m.column]}));
  if(lead){
    const J=G.OpenJam,first=marks[0].n;
    events.unshift({...J.event('piano',first,0,p*.86,.36),lane:'Guide'},
      ...[1,2].map(i=>({...J.event('rim',37,i*p,.1,.24),lane:'Guide'})));
    marks.unshift(...[0,1,2].map(beat=>({time:beat*p,p,meter:4,beat,phrase:-1,n:first})));
  }
  return {length:concert.length+delay,patch:concert.patch,events,marks};
}
// A single intervention. Keep the same seed, order, examples and number
// of passes. This is an alternative alto, never a change to the edition.
function experiment(){
  const q=C.lesson('269',0,'A');
  const answer=JSON.parse(JSON.stringify(q.reference));
  answer.A[6]=60;
  return {q,answer,plan:replace(fresh(),q,answer.A)};
}
// Answer each question independently. The comparison never sends either
// model its counterpart's output or the transfer reference.
function trace(initial,changed){
  const notes=[],counts={glion:0,net:0};
  for(const seat of ['glion','net'])for(const k of parts)for(let i=0;i<6;i++){
    const q=C.lesson('347',i,k);
    const a=write(initial,seat,q),b=write(changed,seat,q);
    for(let j=0;j<q.size;j++)if(a[k][j]!==b[k][j]){
      counts[seat]++;
      notes.push({seat,part:k,phrase:i,column:j,earlier:a[k][j],later:b[k][j]});
    }
  }
  return {notes,counts};
}
// Ear training. Each foil is one note proposed by one of the two
// students at the default setting. Freeze that bank for fair retries.
const prompts=[
  [2,66,'The alto dips a whole step from F♯ and returns. Listen for the small valley.'],
  [2,57,'The tenor repeats C♯ as the bass reaches it an octave lower. Then the tenor drops to A.'],
  [3,66,'The alto drops a third from G♯ to E. That E stays put while the soprano falls a semitone.'],
  [4,62,'C♯ stays in the tenor as the bass reaches B. Listen for the repeated pitch before the descent.'],
  [4,68,'The alto rises by a semitone from G♯ and meets the soprano on A.'],
  [0,62,'The tenor begins a fifth above C♯ in the bass and rises a semitone to A.'],
  [1,69,'The alto approaches B from A♯ below. Listen for the semitone into the first downbeat.'],
  [5,63,'The tenor rises a semitone from C♯ to D. That last third above the B bass gives the close its minor color.'],
  [4,68,'The alto takes a whole step up from E to F♯, then leaps a third to A.'],
  [0,57,'Listen for G♯, A, G♯ in the tenor. A small arch crosses the bar line.'],
  [1,70,'The alto falls a whole step from B. Hear the minor third above F♯ in the bass.'],
  [1,64,'The tenor holds F♯ across the bar line as the bass reaches F♯ an octave below it.']
];
function ear(id,first=true){
  if(!Number.isInteger(id)||!prompts[id])throw Error('Choose an ear exercise.');
  const k=parts[id%2],q=C.lesson('347',Math.floor(id/2),k);
  const [i,n,why]=prompts[id],right=q.reference,wrong={...right,[k]:right[k].slice()};
  wrong[k][i]=n;
  const from=Math.max(0,Math.min(q.size-3,i-1)),to=from+3;
  const choices=first?[right,wrong]:[wrong,right];
  return {q,i,k,right,wrong,first,why,from,to,choices};
}
function earMusic(prompt,which,options={}){
  const {q,from,to,choices,right}=prompt;
  const solo=which!=='all',answer=which==='A'?choices[0]:which==='B'?choices[1]:right;
  return C.reading(q,answer,{...options,read:'outline',breath:false,listen:solo?q.open:'all',from,to});
}
function pack(plan,model){
  return JSON.stringify({format:'open-jam-class-1',practice:'269',step:plan.step,lines:plan.lines,
    memory:model.memory,weights:Array.from(model.w)})+'\n';
}
function unpack(data){
  const valid=ok=>{if(!ok)throw Error('Choose a complete classroom file saved from this edition.')};
  valid(typeof data==='string'&&data.length>0&&data.length<=98304);
  const x=JSON.parse(data);
  valid(x&&Object.keys(x).length===6&&x.format==='open-jam-class-1'&&x.practice==='269'&&
    Number.isInteger(x.step)&&x.step>=0&&x.step<=6&&Array.isArray(x.lines)&&x.lines.length===12&&
    Array.isArray(x.weights)&&x.weights.length===L.parameters&&x.memory);
  const lines=x.lines.map((line,i)=>line===null?null:readLine(parts[i%2],line,C.lesson('269',Math.floor(i/2)).size));
  const plan={step:x.step,lines};
  // Reconstruct before accepting supplied data. Compare every pitch, cue
  // and parameter. Allow last-bit math library differences across devices.
  const model=train(plan);
  valid(x.weights.every((w,i)=>Number.isFinite(w)&&Math.abs(w-model.w[i])<1e-8));
  valid(JSON.stringify(x.memory)===JSON.stringify(model.memory));
  return {plan,model};
}
G.OpenJam.seminar={fresh,index,replace,practice,train,write,mark,sequence,recital,rehearse,experiment,trace,ear,earMusic,pack,unpack};
})(globalThis);
