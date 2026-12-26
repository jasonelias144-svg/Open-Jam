/* Keep the editions and the player's draft out of the solver. The caller
   passes only lesson.task to the seat and may retain reference for later. */
(function(G){
'use strict';
const J=G.OpenJam,H=J.harmony,parts=H.parts;
const books={
  269:{title:'Aus meines Herzens Grunde',key:{tonic:7,mode:'major'},meter:3,
    goals:['D','G!','D','C!','D','G!'],edition:'BWV 269'},
  347:{title:'Ich dank dir, lieber Herre',key:{tonic:9,mode:'major'},meter:4,
    goals:['E!','E!','E','Bm!','E','A!'],edition:'BWV 347'}
};
// Two original bass exercises. The supplied solution is one possibility.
const basses=[
  {title:'The fifth below',edition:'Bass I',meter:4,key:{tonic:0,mode:'major'},
   figures:['5/3','6','5/3','5/3','6','6/4','5/3','5/3'],
   example:{S:[67,67,69,69,69,72,71,72],A:[60,62,60,60,62,64,62,64],
     T:[52,50,52,53,53,52,55,55],B:[48,47,45,41,41,43,43,48]}},
  {title:'A raised third',edition:'Bass II',meter:4,key:{tonic:2,mode:'minor'},
   figures:['5/3','6','5/3','6','5/3','6/4','5/♯3','5/3'],
   example:{S:[74,69,70,72,70,69,69,69],A:[65,64,62,65,62,62,61,62],
     T:[57,57,53,53,55,53,52,53],B:[50,49,46,45,43,45,45,50]}}
];
const exercises=['A','T','AT','B','ATB'];
const copy=o=>JSON.parse(JSON.stringify(o));
function sounds(data,first,last){
  return data.parts.map(line=>{
    const out=[];
    let pos=0;
    for(const [n,length] of line){
      const end=pos+length;
      if(end>first&&pos<last){
        const start=Math.max(pos,first);
        out.push({n,at:(start-first)/4,len:(Math.min(last,end)-start)/4});
      }
      pos=end;
    }
    return out;
  });
}
function lesson(work='269',phrase=0,open='AT'){
  const bass=work==='bass';
  if(!['269','347','bass'].includes(work)||!Number.isInteger(phrase)||phrase<0||phrase>=(bass?2:6)||
    !(bass?open==='SAT':exercises.includes(open)))throw Error('Choose an exercise and the parts to write.');
  const source=bass?basses[phrase]:books[work];
  const {title,edition,meter,key}=source;
  const figures=bass?source.figures.slice():null;
  let original,hold,reference,cadence;
  if(bass){
    hold=1;reference=copy(source.example);
    original=parts.map(v=>reference[v].map((n,at)=>({n,at,len:1})));
    cadence={...key,approach:'dominant'};
  }else{
    const data=J.chorales[work];
    const first=phrase?data.fermatas[phrase-1][1]:0;
    const [start,end]=data.fermatas[phrase];
    const columns=(start-first)/4+1;
    hold=(end-start)/4;
    original=sounds(data,first,end);
    reference=H.lines(Array.from({length:columns},(_,i)=>original.map(line=>line.find(e=>e.at<=i&&e.at+e.len>i).n)));
    const goal=source.goals[phrase];
    cadence={tonic:H.spell.indexOf(goal[0]),mode:goal.includes('m')?'minor':'major',
      approach:goal.endsWith('!')?'dominant':'open'};
  }
  const voices=copy(reference);
  for(const k of open)voices[k].fill(null);
  const task={key:{...key},meter,pickup:bass?0:1,hold,cadence,figures,voices};
  const size=H.check(task);
  return {work,phrase,open,title,edition,reference,original,task,size};
}
function labels(q){
  const t=q.task;
  return {key:H.spell[t.key.tonic]+' '+t.key.mode,
    close:H.spell[t.cadence.tonic]+' '+t.cadence.mode,
    reference:q.work==='bass'?'Example':'Bach'};
}
function atBeat(q,i){
  const {meter,pickup}=q.task;
  if(i<pickup)return 'Pickup';
  return 'Bar '+(1+Math.floor((i-pickup)/meter))+' · '+(1+(i-pickup)%meter);
}
function state(q){
  return {answer:copy(q.task.voices),assisted:Object.fromEntries([...q.open].map(k=>[k,Array(q.size).fill(false)]))};
}
// Draft format is an exercise locator and the editable cells only. Given
// voices, instructions, sounds and comparison material always come from here.
function pack(q,s){
  H.check(q.task,s.answer);
  const draft={};
  for(const k of q.open)draft[k]=s.answer[k].map((n,i)=>n===null?null:[n,s.assisted[k][i]]);
  return JSON.stringify({format:'open-jam-chorale-1',work:q.work,phrase:q.phrase,open:q.open,draft})+'\n';
}
function unpack(text){
  const ok=x=>{if(!x)throw Error('Choose a valid Open Jam chorale draft.')};
  const keys=(o,set)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===set.length&&set.every(k=>Object.hasOwn(o,k));
  ok(typeof text==='string'&&text.length<=8192);
  const f=JSON.parse(text);
  ok(keys(f,['format','work','phrase','open','draft'])&&f.format==='open-jam-chorale-1');
  const q=lesson(f.work,f.phrase,f.open),s=state(q);
  ok(keys(f.draft,[...q.open]));
  for(const k of q.open){
    const part=f.draft[k];
    ok(Array.isArray(part)&&part.length===q.size);
    part.forEach((v,i)=>{
      if(v===null)return;
      ok(Array.isArray(v)&&v.length===2&&typeof v[1]==='boolean'&&Number.isInteger(v[0])&&v[0]>=24&&v[0]<=96);
      s.answer[k][i]=v[0];s.assisted[k][i]=v[1];
    });
  }
  H.check(q.task,s.answer);
  return {q,s};
}
// The source edition has more notes than the writing grid. Preserve its
// subdivisions, durations and ties for every given part and every comparison.
function lines(q,answer,read='draft'){
  H.check(q.task,answer);
  if(!['draft','given','source','outline'].includes(read))throw Error('Unknown reading.');
  return parts.map((k,v)=>{
    if(read==='source'||read!=='outline'&&!q.open.includes(k))return q.original[v].map(e=>({...e}));
    if(read==='given')return [];
    return answer[k].flatMap((n,at)=>n===null?[]:[{n,at,len:at===q.size-1?q.task.hold:1}]);
  });
}
const quartet=['organ','harpsichord','piano','organ'];
function reading(q,answer,options={}){
  const {read='draft',listen='all',bpm=72,breath=true,from=0,to=q.size,colour='organ'}=options;
  if(!Number.isInteger(bpm)||bpm<54||bpm>112||!Number.isInteger(from)||!Number.isInteger(to)||
    from<0||to>q.size||to<=from||!['organ','quartet','piano'].includes(colour)||
    !['all','open',...parts].includes(listen))throw Error('Check the passage and tempo.');
  const {meter,pickup,hold}=q.task;
  const p=60/bpm,events=[],marks=[];
  const end=to===q.size?to-1+hold:to;
  let t=0;
  for(let b=from;b<end;b++){
    const r=b-pickup,beat=(r+meter)%meter;
    const duration=p*(b===end-1&&to===q.size&&breath?1.6:1);
    marks.push({time:t,p:duration,meter,beat,bar:Math.floor(r/meter),column:Math.min(b,q.size-1),phrase:q.phrase});
    t+=duration;
  }
  function seconds(x){
    if(x>=end)return t;
    const at=Math.max(x,from),m=marks[Math.floor(at)-from];
    return m.time+(at%1)*m.p;
  }
  lines(q,answer,read).forEach((part,v)=>{
    if(listen!=='all'&&(listen==='open'?!q.open.includes(parts[v]):listen!==parts[v]))return;
    for(const e of part){
      if(e.at+e.len<=from||e.at>=end)continue;
      const time=seconds(e.at),dur=seconds(e.at+e.len)-time;
      const voice=colour==='quartet'?quartet[v]:colour;
      const event=J.event(voice,e.n,time,dur,[.32,.29,.28,.34][v],[-.32,.3,-.14,.12][v]);
      events.push({...event,lane:H.names[v]});
    }
  });
  events.sort((a,b)=>a.time-b.time);
  return {length:t,events,marks,patch:J.setup().patch};
}
// Concert playback joins all the written phrases in order, without unfolding
// the repeat. No re-attack at a tie across a phrase boundary.
function full(work,options={}){
  const data=J.chorales[work];
  if(!data||!['269','347'].includes(work))throw Error('Choose a chorale.');
  const bars=Array.from({length:6},(_,i)=>lesson(work,i));
  const marks=[],events=[];
  let t=0;
  for(const q of bars){
    const song=reading(q,q.reference,{...options,from:0,to:q.size,read:'source',listen:'all'});
    marks.push(...song.marks.map(m=>({...m,time:t+m.time})));
    t+=song.length;
  }
  const seconds=b=>b>=marks.length?t:marks[Math.floor(b)].time+(b%1)*marks[Math.floor(b)].p;
  const length=data.fermatas.at(-1)[1];
  sounds(data,0,length).forEach((line,v)=>{
    for(const {at,n,len} of line){
      const voice=options.colour==='quartet'?quartet[v]:options.colour||'organ';
      events.push({...J.event(voice,n,seconds(at),seconds(at+len)-seconds(at),[.32,.29,.28,.34][v],[-.32,.3,-.14,.12][v]),lane:H.names[v]});
    }
  });
  return {length:t,events:events.sort((a,b)=>a.time-b.time),marks,patch:J.setup().patch};
}
// A short pause between hearings makes room for the release of the organ.
// Keep the two scores at the same tempo. The marks identify each view.
function together(songs,breakTime=.85){
  const events=[],marks=[];
  let t=0;
  for(const {read,song} of songs){
    if(t)t+=breakTime;
    events.push(...song.events.map(e=>({...e,time:t+e.time})));
    marks.push(...song.marks.map(m=>({...m,time:t+m.time,read})));
    t+=song.length;
  }
  return {events,marks,length:t,patch:songs[0].song.patch};
}
function twins(options={}){
  return together([1,5].map(i=>{
    const l=lesson('269',i,'ATB'), read='source';
    return {read,song:reading(l,l.reference,{...options,from:0,to:l.size,read})};
  }));
}
function pair(q,answer,column,options={}){
  if(!Number.isInteger(column)||column<0||column>=q.size)throw Error('Choose a beat.');
  const from=Math.max(0,column-1),to=Math.min(q.size,column+2);
  return together(['draft','source'].map(read=>({read,song:reading(q,answer,{...options,from,to,read})})));
}
// BWV 347, last phrase. A beat-only sample conceals the tenor's F-sharp
// between two octaves. Isolate just the two relevant lines in both hearings.
function octaves(options={}){
  const q=lesson('347',5);
  return together(['outline','source'].map(read=>{
    const song=reading(q,q.reference,{...options,from:6,to:q.size,listen:'all',read});
    song.events=song.events.filter(e=>e.lane==='Soprano'||e.lane==='Tenor');
    return {read,song};
  }));
}
// Mutopia 378 has A3, DCML 001 has B3 at 32 quarters from the start.
// In both hearings retain the other voices and all of their subdivisions.
function variants(options={}){
  const a=lesson('269',3,'T'),b=copy(a);
  const n=b.original[2].find(e=>e.at===2);
  if(n?.n!==57||n.len!==1)throw Error('Recheck the edition before playing this comparison.');
  n.n=b.reference.T[2]=59;
  const pair=together([a,b].map((q,i)=>({
    read:i?'variant':'source',song:reading(q,q.reference,{...options,read:'source',listen:'all',from:0,to:5})
  })));
  return {...pair,variant:b.reference};
}
// A DAW treats tick zero as the downbeat. Prepend the silent portion of
// the pickup bar to the MIDI, preserving changes of pulse at the fermatas.
function midi(song){
  if(!song?.marks.length)throw Error('Choose a passage.');
  const {p,beat,meter}=song.marks[0],offset=p*beat;
  // Equal timbres still need independent note-offs at a unison.
  const events=song.events.map(e=>({...e,time:e.time+offset,chorale:true}));
  if(!offset)return J.phraseMidi({...song,events});
  const marks=[{p,time:0,beat:0,meter},...song.marks.map(e=>({...e,time:e.time+offset}))];
  return J.phraseMidi({events,marks,length:song.length+offset});
}
// Preserve the pickup in Score by padding with rests. Use distinct keyboard
// channels so simultaneous unisons survive standard MIDI playback.
function phrase(q,answer,bpm){
  if(!Number.isInteger(bpm)||bpm<54||bpm>112)throw Error('Check the tempo.');
  const {meter,pickup,hold}=q.task,pad=pickup?meter-pickup:0;
  const bars=Array.from({length:Math.ceil((pad+q.size-1+hold)/meter)},()=>J.blankBar(meter===3?'waltz':'pocket',bpm));
  lines(q,answer).forEach((part,v)=>{
    for(const {at,n,len} of part){
      const x=at+pad;
      bars[Math.floor(x/meter)].notes.push({voice:quartet[v],at:x%meter,n,len,vol:[.32,.29,.28,.34][v],
        pan:[-.32,.3,-.14,.12][v],lane:H.names[v]});
    }
  });
  return J.readPhrase(JSON.stringify(J.makePhrase(bars)));
}
J.chorale={books,basses,exercises,lesson,labels,atBeat,state,pack,unpack,lines,reading,full,twins,pair,octaves,variants,midi,phrase};
})(globalThis);
