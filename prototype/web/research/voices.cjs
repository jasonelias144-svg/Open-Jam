/* Two small duet demonstrations. No synthesized speech.
   Take A is the house score. Take B is the published Qwen / LFM2 pair.
   The same parser, notes and voices are used by both browser editions. */
const fs=require('node:fs'),{mix}=require('./studio.cjs');
for(const s of ['voices','readings','duet'])require('../dist/'+s+'.js');
const {scenes,setPoem,midi,rate}=global.OpenJam;
const [mode,dir]=process.argv.slice(2);
let notes=[],length=.19;
for(const [name,i,take]of [['The-loose-screw',0,0],['Across-the-glass',2,1]]){
 const x=scenes[i],u=x.upper[take],l=x.lower[take];
 const s=setPoem(u,l);
 if(mode==='score')fs.writeFileSync(dir+'/'+name+'.mid',midi(s.events,s.marks,name));
 if(mode==='marks')console.log(name,Math.round(length*100)/100,u.by,l.by,u.gesture,l.gesture,s.events.length);
 notes.push(...s.events.map(e=>({...e,time:e.time+length})));
 length+=s.length+1.28
}
if(mode==='sound')process.stdout.write(Buffer.from(mix(notes,length,.22).buffer));
