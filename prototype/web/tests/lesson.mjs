// Use the Conservatory's existing lesson reader and baton protocol unchanged.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import studio from '../research/studio.cjs';
import {readLesson,musicalCopy} from './maestro/transfer.mjs';
import {advance,office,recognize} from './maestro/baton.mjs';
const J=globalThis.OpenJam;
let n=0;
for(const feel of ['pocket','swing','hush','waltz'])
 for(const tempo of [55,64,88.2,128,136])
 for(const [drums,keys] of [[true,'off'],[false,'piano'],[true,'harpsichord']])
 for(const amount of [0,.5,1]){
   const q=J.lesson({...J.defaults(),feel,keys,drums,amount},tempo,amount);
   const got=readLesson(JSON.stringify(q));
   assert.deepEqual(got,q);
   assert.throws(()=>readLesson(JSON.stringify({...q,holder:'desk'})));
   assert.throws(()=>readLesson(JSON.stringify({...q,context:{...q.context,location:'home'}})));
   let s=office();
   for(const action of [{action:'take'},{action:'cue',...got.cue},{action:'save',context:got.context},{action:'return'}]){
     s=advance(s,{rev:s.rev,...action},'desk',300+s.rev)
   }
   assert.equal(s.arm,0);assert.equal(s.holder,null);
   const learned=recognize(s,q.context);
   assert.deepEqual(musicalCopy(learned),q);n++;
 }
const {song}=studio.jam(4);
const ex=J.lesson({...J.defaults(),keys:'piano'},song.bpm.at(-1),song.steps.at(-1).busy);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(readLesson(JSON.stringify(ex)),null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({maestroRoundTrips:n,exampleTempo:ex.cue.tempo,scope:ex.cue.scope}));
