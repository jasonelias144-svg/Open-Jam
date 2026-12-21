/* A bar belongs to the score even when nobody sounds. Save only the band's
   events and the player's explicit edits. No input samples, onset histories,
   original filenames, clock origins, author names or executable instructions. */
(function(G){
'use strict';
const J=G.OpenJam;
const format='open-jam-phrase-1',drumNames=['kick','rim','hat','snare','tom','open'];
const feels=['pocket','swing','waltz','hush'],waves=['sine','triangle','square','saw'];
const poetLanes=['Soprano','Alto','Tenor','Bass'];
const within=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const whole=(x,a,b)=>Number.isInteger(x)&&within(x,a,b);
const chord=c=>c===null||whole(c,0,23);
function check(b){if(!b)throw Error('Check the file type, fields and musical ranges.')}
function fields(ob,keys){
  check(ob&&typeof ob==='object'&&!Array.isArray(ob)&&Object.keys(ob).length===keys.length&&keys.every(k=>Object.hasOwn(ob,k)));
}
function patch(q){
  fields(q,['shape','cut','attack','decay','sustain','release']);
  check(waves.includes(q.shape)&&whole(q.cut,300,8000)&&whole(q.attack,0,500)&&
    whole(q.decay,0,900)&&whole(q.sustain,0,100)&&whole(q.release,0,900));
}
function unpack(text,limit){
  check(typeof text==='string'&&text.length<=limit);
  try{return JSON.parse(text)}catch{throw Error('Choose a valid JSON file.')}
}
function readSetup(text){
  const q=unpack(text,2200);
  fields(q,['format','feel','drums','keys','amount','figure','fixed','tempo','mix']);
  check(q.format==='open-jam-setup-1'&&feels.includes(q.feel)&&typeof q.drums==='boolean'&&
    ['off',...J.voices].includes(q.keys)&&(q.drums||q.keys!=='off')&&within(q.amount,0,1)&&
    whole(q.figure,0,2)&&chord(q.fixed)&&whole(q.tempo,54,180));
  const a=q.mix;
  fields(a,['bass','answer','steady','chart','patch']);
  check(['off','root','walk'].includes(a.bass)&&['off',...J.voices].includes(a.answer)&&
    typeof a.steady==='boolean'&&Array.isArray(a.chart)&&a.chart.length<=16&&a.chart.every(chord));
  patch(a.patch);
  return q;
}
function readPhrase(text){
  const q=unpack(text,180000);
  fields(q,['format','permission','bars','patch']);
  check(q.format===format&&['listen','answer'].includes(q.permission)&&Array.isArray(q.bars)&&whole(q.bars.length,1,16));
  patch(q.patch);
  for(const b of q.bars){
    fields(b,['feel','periods','chords','notes','open','line','voice']);
    const m=J.beats(b);
    check(feels.includes(b.feel)&&typeof b.open==='boolean'&&J.voices.includes(b.voice));
    for(const a of [b.periods,b.chords,b.line])check(Array.isArray(a)&&a.length===m);
    check(b.periods.every(p=>whole(p,240000,1450000))&&b.chords.every(chord)&&
      b.line.every((n,i)=>n===0||n===-1&&i>0&&b.line[i-1]!==0||whole(n,48,84)));
    check(Array.isArray(b.notes)&&b.notes.length<=48);
    for(const e of b.notes){
      fields(e,['at','len','voice','n','vol','pan','lane']);
      const poet=poetLanes.includes(e.lane);
      check(within(e.at,0,m-.0001)&&within(e.len,.0001,poet?4:m-e.at+.00001)&&
        (poet||['','Answer','Partner'].includes(e.lane))&&within(e.vol,0,1)&&within(e.pan,-1,1));
      const drum=drumNames.includes(e.voice);
      check(drum||e.voice==='bass'||J.voices.includes(e.voice));
      check(drum?e.n===[36,37,42,38,45,46][drumNames.indexOf(e.voice)]:whole(e.n,24,96));
      check(!e.lane||e.lane==='Answer'&&e.voice==='tom'||J.voices.includes(e.voice));
    }
    // Bound simultaneous work even in a hand-written file.
    for(const e of b.notes)check(b.notes.filter(z=>z.at<=e.at&&z.at+z.len>e.at).length<=16);
  }
  return q;
}
function blankBar(feel='pocket',tempo=88){
  const n=J.beats({feel});
  return {feel,periods:Array(n).fill(Math.round(6e7/tempo)),chords:Array(n).fill(null),
    notes:[],open:false,line:Array(n).fill(0),voice:'piano'};
}
function makePhrase(bars,patch=J.setup().patch){
  return {format,permission:'answer',patch:{...patch},bars};
}
// Transfer only the notes. A poet's turn can sustain across the bar line.
function fromDuet(song){
  const bars=Array.from({length:8},()=>blankBar('pocket',60/song.p));
  for(const e of song.events){
    const pos=Math.round(e.time/song.p*1e6)/1e6,i=Math.floor(pos/4);
    const {voice,n,vol,pan,lane}=e;
    bars[i].notes.push({at:pos-i*4,len:e.dur/song.p,voice,n,vol,pan,lane});
  }
  return readPhrase(JSON.stringify(makePhrase(bars)));
}
function study(early){
  // Room to Enter, Conservatory study 4. The first four bars stay put.
  const bars=Array.from({length:8},()=>blankBar());
  [60,62,65,64].forEach((n,i)=>{
    bars[i].notes.push({at:0,len:4,voice:'organ',n,vol:.32,pan:-.17,lane:'Partner'});
    bars[i+(early?3:4)].line=[n+12,-1,-1,-1];
  });
  return makePhrase(bars);
}
function packLine(b){
  const notes=[];
  for(let i=0;i<b.line.length;i++)if(b.line[i]>0){
    let len=1;
    while(b.line[i+len]===-1)len++;
    notes.push({voice:b.voice,at:i,len,n:b.line[i],vol:.38,pan:.19,lane:'Pencil'});
  }
  return notes;
}
// A collaborator can add a fresh line without overwriting the sender's line.
// A rest carried in a shared copy contains no muted notes to recover.
function invitation(q,permission){
  const copy=readPhrase(JSON.stringify(q));copy.permission=permission;
  for(const b of copy.bars)if(b.open){b.notes=[];b.open=false;b.chords.fill(null)}
  return copy;
}
function answerCopy(q){
  const copy=invitation(q,'answer');
  for(const b of copy.bars){
    for(const e of packLine(b))b.notes.push({...e,lane:'Partner'});
    b.line.fill(0);
  }
  return readPhrase(JSON.stringify(copy));
}
// Only completed bars from one unbroken run. Keep a revision boundary, meter
// change or interruption from masquerading as a long note or an extra beat.
function complete(take){
  if(!take||take.clock||!Number.isFinite(take.end))return [];
  const result=[],a=take.marks;
  for(let i=0;i<a.length;i++){
    const first=a[i];
    if(first.beat!==0)continue;
    const group=a.slice(i,i+first.meter),next=a[i+first.meter];
    if(group.length!==first.meter||!group.every((v,j)=>v.beat===j&&v.batch===first.batch&&v.bar===first.bar))continue;
    const last=group.at(-1),end=next&&next.batch===first.batch&&next.bar===first.bar+1?next.time:last.time+last.p;
    if(end>take.end+.001)continue;
    const edges=[...group.map(v=>v.time),end];
    const times=group.map((v,j)=>edges[j+1]-v.time);
    if(!times.every(t=>within(t,.24,1.45)))continue;
    result.push({first,group,end,times});
  }
  return result;
}
function keep(take,count,skip=0){
  const all=complete(take),end=all.length-skip;
  if(!whole(count,1,16)||!whole(skip,0,all.length)||end<count)throw Error('Play a few more complete bars first.');
  const rows=all.slice(end-count,end);
  const bars=rows.map(({group,first,end,times},i)=>{
    if(i&&Math.abs(rows[i-1].end-first.time)>.001)throw Error('That span crosses a break in the clock. Choose fewer bars or a different ending.');
    const b=blankBar(first.feel);
    b.periods=times.map(t=>Math.round(t*1e6));b.chords=group.map(v=>v.chord??null);
    function beat(t){
      for(let k=times.length-1;k>=0;k--)if(t>=group[k].time)return k+(t-group[k].time)/times[k];
      return 0;
    }
    for(const e of take.notes){
      if(e.time<first.time||e.time>=end)continue;
      const at=beat(e.time),len=beat(Math.min(e.time+e.dur,end))-at;
      if(len<.0001)continue;
      b.notes.push({at,len,voice:e.voice,n:e.n,vol:e.vol,pan:e.pan,lane:e.lane||''});
    }
    return b;
  });
  return readPhrase(JSON.stringify(makePhrase(bars,take.patch)));
}
function compile(q,from=0,to=q.bars.length,speed=1,transpose=0,part='both'){
  check(whole(from,0,q.bars.length-1)&&whole(to,from+1,q.bars.length)&&within(speed,.5,1.4)&&whole(transpose,-12,12));
  const events=[],marks=[],starts=[];
  let t=0;
  for(let i=from;i<to;i++){
    const b=q.bars[i],begin=t,meter=b.periods.length;
    starts.push(begin);
    const seconds=[t];
    for(let j=0;j<meter;j++){
      const p=b.periods[j]/1e6/speed;
      marks.push({time:t,p,meter,bar:i,beat:j});t+=p;seconds.push(t);
    }
    function when(x){
      if(x>=meter){
        let remain=x-meter,tail=t;
        for(let j=i+1;j<to&&remain>0&&!q.bars[j].open;j++){
          for(const p of q.bars[j].periods){
            if(remain<=0)break;
            tail+=Math.min(1,remain)*p/1e6/speed;remain--;
          }
        }
        return tail;
      }
      const k=Math.floor(x);
      return seconds[k]+(seconds[k+1]-seconds[k])*(x-k);
    }
    const notes=part==='line'||b.open?[]:b.notes.slice();
    if(part!=='back')notes.push(...packLine(b));
    for(const e of notes){
      const at=when(e.at),end=when(e.at+e.len),dur=end-at;
      const n=e.n+(drumNames.includes(e.voice)?0:transpose);
      events.push({...J.event(e.voice,n,at,dur,e.vol,e.pan),lane:e.lane});
    }
  }
  events.sort((a,b)=>a.time-b.time);
  return {marks,events,starts,length:t,patch:q.patch};
}
function phraseMidi(song){
  return J.midi(song.events,song.marks,'Open Jam / Score',{start:0,end:song.length});
}
Object.assign(J,{readSetup,readPhrase,study,fromDuet,blankBar,makePhrase,answerCopy,invitation,complete,keep,compile,phraseMidi,packLine});
})(globalThis);
