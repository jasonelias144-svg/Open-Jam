/* Listening copy for the chorale desk. Stereo 24 kHz float samples on
   stdout. All four lanes use Open Jam's organ. No outside recording. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
for(const f of ['ear','sound','band','player','phrases','mix','harmony','chorales','lessons'])require('../dist/'+f+'.js');
const J=globalThis.OpenJam,H=J.harmony,C=J.chorale,rate=J.rate;
const q=C.lesson('269',0,'AT'),answer=H.harmonize(q.task);
function study(){
  // A, B, C all have the same given voices, tempo, synthesis and pan.
  // Join these to an instance of two different answers in Bach, and a
  // demonstration of a false positive that is visible only on reduction.
  const sections=['given','draft','source'].map(read=>C.reading(q,answer,{read}));
  sections.push(C.twins(),C.octaves({bpm:60}));
  const events=[],cues=[];
  let start=0;
  for(const [i,section] of sections.entries()){
    if(i)start+=i<3?1:1.6;
    cues.push(start);
    if(i===3)cues.push(start+section.marks.find(m=>m.phrase===5).time);
    if(i===4)cues.push(start+section.marks.find(m=>m.read==='source').time);
    for(const e of section.events)events.push({...e,time:start+e.time});
    start+=section.length;
  }
  return {events,length:start,patch:sections[0].patch,cues};
}
function mix(song){
  const size=Math.round(song.length*rate),out=new Float32Array(size*2);
  for(const lane of H.names){
    const events=song.events.filter(e=>e.lane===lane),pan=events[0].pan;
    const a=J.mixPhrase({...song,events});
    const l=Math.sqrt((1-pan)/2),r=Math.sqrt((1+pan)/2);
    for(let i=0;i<size;i++){out[2*i]+=l*a[i];out[2*i+1]+=r*a[i]}
  }
  let peak=0;
  for(const v of out)peak=Math.max(peak,Math.abs(v));
  assert(peak>.01&&Number.isFinite(peak));
  for(let i=0;i<out.length;i++)out[i]*=.88/peak;
  return out;
}
function exportFiles(root){
  const save=(name,data)=>fs.writeFileSync(path.join(root,name),data);
  for(const which of ['269','347']){
    save('BWV-'+which+'.mid',C.midi(C.full(which,{colour:'quartet'})));
  }
  const s=C.state(q);
  save('01-Open-parts.json',C.pack(q,s));
  s.answer=answer;
  for(const k of q.open)s.assisted[k].fill(true);
  save('02-One-possible-answer.json',C.pack(q,s));
  save('02-One-possible-answer.mid',C.midi(C.reading(q,s.answer,{colour:'quartet'})));
  save('03-Same-tune.json',C.pack(C.lesson('269',1,'ATB'),C.state(C.lesson('269',1,'ATB'))));
  save('04-Raised-third.json',C.pack(C.lesson('bass',1,'SAT'),C.state(C.lesson('bass',1,'SAT'))));
}
const [command,dir]=process.argv.slice(2);
if(command==='files')exportFiles(dir);
else if(command==='check'){
  const song=study(),audio=mix(song);
  assert.deepEqual(song.cues.map(s=>+s.toFixed(3)),[0,11.5,23,35.1,43.95,53.55,61]);
  for(const t of song.cues){
    const pos=Math.round(t*rate)*2;
    assert(audio.subarray(pos,pos+rate).some(x=>Math.abs(x)>.01));
    if(t)assert(audio.subarray(pos-rate,pos).every(x=>x===0));
  }
  console.log('Between the Voices · seconds',song.cues.map(s=>s.toFixed(2)).join(' / '),'· end',song.length.toFixed(2));
}else{
  assert(['269','347','study'].includes(command),'Choose study, 269, 347, files DIRECTORY or check.');
  const audio=mix(command==='study'?study():C.full(command));
  process.stdout.write(Buffer.from(audio.buffer));
}
