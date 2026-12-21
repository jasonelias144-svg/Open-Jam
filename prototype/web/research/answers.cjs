/* Listening studies made from the app's public-domain editions and the
   two actual learners. Stereo float32 at 24 kHz on stdout. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
for(const f of 'ear sound band player phrases mix harmony chorales lessons recall apprentice seminar'.split(' '))require('../dist/'+f+'.js');
const J=globalThis.OpenJam,{chorale:C,seminar:U,harmony:H,rate}=J;
const plan=U.fresh(),model=U.train(plan),demo=U.experiment(),changed=U.train(demo.plan);
const first=C.lesson('347',0,'A'),g=U.write(model,'glion',first),n=U.write(model,'net',first);
const joined=structuredClone(g);
joined.A[2]=n.A[2]; // An editorial choice made after comparing with Bach.
assert.deepEqual(joined,first.reference);
function set(clips,slot){
  const events=[],cues=[];
  for(const [i,s] of clips.entries()){
    assert(s.length<=slot-.5);
    cues.push(i*slot);
    events.push(...s.events.map(e=>({...e,time:cues[i]+e.time})));
  }
  return {events,cues,length:clips.length*slot,patch:clips[0].patch};
}
function seven(){
  const play=(a,listen='all')=>C.reading(first,a,{listen});
  return set([C.reading(first,g,{read:'given'}),play(g,'A'),play(n,'A'),play(g),play(n),play(joined)],8);
}
function one(){
  const alto=C.lesson('347',4,'A'),tenor=C.lesson('347',0,'T');
  const pair=(q,seat)=>[model,changed].map(m=>U.write(m,seat,q));
  const parts=[];
  for(const [q,lines,from] of [[demo.q,[demo.q.reference,demo.answer],5],
                              [alto,pair(alto,'glion'),0],[tenor,pair(tenor,'net'),1]]){
    for(const listen of [q.open,'all'])for(const answer of lines){
      const clip=C.reading(q,answer,{bpm:60,listen,from,to:from+4,breath:false});
      // Keep the line in front of the texture when the ensemble returns.
      for(const e of clip.events)if(e.lane===H.names[H.parts.indexOf(q.open)])e.vol*=1.4;
      parts.push(clip);
    }
  }
  return set(parts,5);
}
function recital(){return U.recital(model)}
function minus(){return U.rehearse(recital(),'A','minus')}
function stereo(song){
  const out=new Float32Array(Math.round(rate*song.length)*2);
  // The same panning law as the chorale listening studies, with optional
  // centre count-in. One constant gain for the entire comparison.
  for(const lane of new Set(song.events.map(e=>e.lane))){
    const events=song.events.filter(e=>e.lane===lane),pan=events[0].pan;
    const a=J.mixPhrase({...song,events});
    const left=Math.sqrt((1-pan)/2),right=Math.sqrt((1+pan)/2);
    for(let i=0;i<a.length;i++){out[2*i]+=left*a[i];out[2*i+1]+=right*a[i]}
  }
  let peak=0;
  for(const v of out)peak=Math.max(peak,Math.abs(v));
  assert(peak>.01&&Number.isFinite(peak));
  for(let i=0;i<out.length;i++)out[i]*=.88/peak;
  return out;
}
function files(dir){
  fs.mkdirSync(dir,{recursive:true});
  const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data);
  const before={...plan,step:0};
  for(const [name,p,m] of [['00-Before',before,U.train(before)],['01-Six-phrases',plan,model],['02-Teach-C4',demo.plan,changed]]){
    const data=U.pack(p,m);
    assert.deepEqual(U.unpack(data).model,m);
    save(name+'.class.json',data);
  }
  for(const [name,a] of [['Glion',g],['Network',n],['Joined',joined]]){
    const draft=C.state(first);
    draft.answer=a;draft.assisted.A.fill(true);
    save(name+'.draft.json',C.pack(first,draft));
    save(name+'.mid',C.midi(C.reading(first,a)));
  }
  for(const first of ['net','glion']){
    const r=U.recital(model,{first});
    save('Ensemble-'+first+'-first.mid',C.midi(r));
    for(const k of ['A','T'])save('Without-'+k+'-'+first+'-first.mid',C.midi(U.rehearse(r,k,'minus',false)));
  }
  save('Changed-notes.json',JSON.stringify(U.trace(model,changed),null,2)+'\n');
}
const choices={seven,one,recital,minus};
const [mode,dir]=process.argv.slice(2);
if(mode==='files')files(dir);
else if(mode==='check'){
  for(const [name,make] of Object.entries(choices)){
    const song=make(),pcm=stereo(song),cues=song.cues||song.marks.filter((m,j,a)=>!j||a[j-1].phrase!==m.phrase).map(m=>m.time);
    assert.equal(cues.length,{seven:6,one:12,recital:6,minus:7}[name]);
    for(const t of cues){
      const pos=Math.round(t*rate)*2;
      assert(pcm.subarray(pos,pos+rate).some(x=>Math.abs(x)>.01));
      if(song.cues&&t)assert(pcm.subarray(pos-rate,pos).every(x=>x===0));
    }
    console.log(name,'· seconds',cues.map(t=>t.toFixed(2)).join(' / '),'· end',song.length.toFixed(2));
  }
}else{
  assert(Object.hasOwn(choices,mode),'Choose seven, one, recital, minus, files DIRECTORY or check.');
  process.stdout.write(Buffer.from(stereo(choices[mode]()).buffer));
}
