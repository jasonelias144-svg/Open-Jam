/* As if · the score, a player's timing and a listener's answers are
   independent. Both partners have the complete take before they play. */
(function(G){
'use strict';
const J=G.OpenJam;
const studies=[
  {work:'347',phrase:0,step:860,end:7620,offset:[0,-23,-52,22,232,92,-4,181]},
  {work:'269',phrase:2,step:800,end:7550,offset:[0,36,120,44,-26,130,69,196]}
];
const qualities=['Force','Clarity','Persistence','Fittingness'];
const roles=['hear','sing'];
const choices=['A','B','Both','Neither','Unsure'];
const clocks=['steady','follow'];
function check(ok){if(!ok)throw Error('Choose an unedited Open Jam listening book.')}
function validTaps(t){
  return Array.isArray(t)&&t.length===8&&t[0]===0&&t.every((x,i)=>
    Number.isInteger(x)&&(!i||(x-t[i-1]>=250&&x-t[i-1]<=2000)));
}
// All times are integer milliseconds in the notebook. For a new take the
// steady partner spans the same first and last attacks, at a constant rate.
function performance(index,taps=null){
  const spec=studies[index];
  check(spec&&(taps===null||validTaps(taps)));
  const q=J.chorale.lesson(spec.work,spec.phrase,'A'),top=q.original[0];
  const step=(taps?taps[7]/top[7].at:spec.step)/1000;
  const steady=top.map(e=>e.at*step);
  const follow=steady.map((x,i)=>taps?taps[i]/1000:x+spec.offset[i]/1000);
  const end=taps?follow[7]+Math.min(2.65,step*(q.task.hold===1?1.65:2)):spec.end/1000;
  const at=top.map(e=>e.at).concat(top[7].at+top[7].len);
  function time(clock,beat){
    const i=at.findIndex(x=>x>beat)-1;
    if(i<0)return end;
    const arr=clock==='steady'?steady:follow;
    return arr[i]+(beat-at[i])/(at[i+1]-at[i])*((arr[i+1]??end)-arr[i]);
  }
  return {q,step,steady,follow,end,time};
}
// The first study uses the touch and breath of the original Eva study
// on Open Jam's own instrument. The second has an independent reading.
const levels=[[-2.8,0,-1.3,1.35,-.55,-.1,-1.65,-3.5],
  [-7.1,-6,-6.7,-5.9,-6.4,-5.8,-4.8,-8.7],[-8.7,-8.5,-7.1,-6.5,-7.1,-8.3,-9.2,-6.8,-6.5,-8.8],
  [-4.3,-5.4,-6.1,-6.5,-4.9,-3.9,-4.6,-4.5,-6]];
const gaps=[[106,85,142,76,19,24,32,15],[49,32,35,61,24,30,26,14],
  [82,65,5,6,3,3,29,-3,5,22],[3,31,66,73,63,36,35,35,0]];
function take(p,part,clock){
  check(part==='solo'||(roles.includes(part)&&clocks.includes(clock)));
  const {q,step,end,time}=p,events=[];
  const lead=part==='sing'?2*step:0;
  if(lead)for(const t of [0,step])events.push({...J.event('piano',q.original[0][0].n,t,
    Math.min(.26,.55*step),.13),lane:'Cue'});
  q.original.forEach((line,voice)=>{
    if((!voice&&part==='sing')||(voice&&part==='solo'))return;
    const rule=voice?clock:'follow';
    line.forEach(({n,at,len},i)=>{
      const start=time(rule,at),span=time(rule,at+len)-start;
      const db=q.work==='347'?levels[voice][i]:[0,-6,-8,-5][voice]+(at===3?1:at===7?-2:-.8);
      const gap=q.work==='347'?gaps[voice][i]:[52,31,19,14][voice];
      const touch=Math.min(gap/1000,span*.32);
      // At the slowest tap rate the dotted tenor note fills the entire piano buffer.
      const e=J.event('piano',n,start+lead,Math.min(3,span-touch),.285*10**(db/20),[.18,.065,-.15,-.22][voice]);
      events.push({...e,lane:J.harmony.names[voice],chorale:true});
    });
  });
  events.sort((a,b)=>a.time-b.time);
  return {events,lead,length:lead+end,marks:[{time:0,p:step,meter:q.task.meter,beat:q.task.meter-q.task.pickup}]};
}
// An excerpt starts before the marked time and retains the original attacks.
// In particular, do not re-strike sustained notes at the left edge.
function excerpt(clip,point){
  const start=point===null?0:Math.max(clip.lead,point-1.7);
  const end=point===null?clip.length:Math.min(clip.length,point+1.9);
  return {start,length:end-start};
}
function midi(p,role,clock){
  const song=take(p,role,clock);
  song.events=song.events.filter(e=>e.lane!=='Cue').map(e=>({...e,time:e.time-song.lead}));
  song.length-=song.lead;
  return J.chorale.midi(song);
}
// Project a wall-time mark onto the written score. The reference is the
// soprano when present, or the chosen trio's beat when the player sings.
function locate(p,sheet){
  const {ms,key}=sheet.mark;
  const clock=key.startsWith('sing')?partner(sheet,key.at(-1)):'follow';
  const before=(rule,at)=>Math.round(1000*p.time(rule,at))<=ms;
  let beat=0;
  while(beat+1<p.q.size&&before(clock,beat+1))beat++;
  const bass=k=>{
    const rule=partner(sheet,k),e=p.q.original[3].findLast(note=>before(rule,note.at));
    return {name:J.harmony.note(e.n),ms:Math.round(1000*p.time(rule,e.at))};
  };
  return {beat,A:bass('A'),B:bass('B')};
}
function pairWav(p,role,sheet){
  const [a,b]=['A','B'].map(k=>take(p,role,partner(sheet,k)));
  const second=a.length+.7;
  const events=a.events.concat(b.events.map(e=>({...e,time:e.time+second})));
  // Render both halves in one pass so they always have the same gain.
  return J.phraseWav({events,length:second+b.length,patch:{}});
}
function page(taps=null){
  return {taps,a:Math.random()<.5?'follow':'steady',revealed:false,
    answer:{hear:null,sing:null},note:'',ratings:[null,null,null,null],mark:null};
}
function fresh(){
  return {format:'open-jam-listening-1',pages:[page(),page(),null],memory:{hear:null,sing:null}};
}
function partner(sheet,key){
  check(key==='A'||key==='B');
  return key==='A'?sheet.a:clocks.find(x=>x!==sheet.a);
}
function teach(book,index,role){
  check(roles.includes(role));
  const sheet=book.pages[index],key=sheet.answer[role];
  if(key!=='A'&&key!=='B')return false;
  book.memory[role]=partner(sheet,key);
  return true;
}
function fields(x,names){
  check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===names.length&&
    names.every(k=>Object.hasOwn(x,k)));
}
function read(raw){
  check(typeof raw==='string'&&raw.length<=32768);
  const b=JSON.parse(raw);
  fields(b,['format','pages','memory']);
  check(b.format==='open-jam-listening-1'&&Array.isArray(b.pages)&&b.pages.length===3);
  fields(b.memory,roles);
  for(const k of roles)check(b.memory[k]===null||clocks.includes(b.memory[k]));
  b.pages.forEach((s,i)=>{
    if(i===2&&s===null)return;
    fields(s,['taps','a','revealed','answer','note','ratings','mark']);
    check(i===2?validTaps(s.taps):s.taps===null);
    check(typeof s.revealed==='boolean'&&clocks.includes(s.a));
    fields(s.answer,roles);
    for(const k of roles)check(s.answer[k]===null||choices.includes(s.answer[k]));
    check(typeof s.note==='string'&&s.note.length<=800);
    check(Array.isArray(s.ratings)&&s.ratings.length===4&&s.ratings.every(v=>
      v===null||(Number.isInteger(v)&&v>=1&&v<=5)));
    if(s.mark!==null){
      fields(s.mark,['key','ms']);
      check(['solo','hearA','hearB','singA','singB'].includes(s.mark.key));
      check(Number.isInteger(s.mark.ms)&&s.mark.ms>=0&&s.mark.ms<=Math.round(performance(i%2,s.taps).end*1000));
    }
  });
  return b;
}
J.listening={performance,take,excerpt,midi,locate,pairWav,fresh,page,partner,teach,read,validTaps,roles,choices,qualities};
})(globalThis);
