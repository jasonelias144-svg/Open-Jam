/* "A Bar of Your Own", a reproducible invitation played by Open Jam.
   Only the detector sees the lead samples during the demonstration. Keys
   and bass may read the demo's written harmony, as on the Jam page. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
for(const f of ['ear','sound','band','player','phrases','mix'])require('../dist/'+f+'.js');
const J=globalThis.OpenJam,rate=J.rate;
function study(){
  const lead=J.guitarTake(4),clock=new J.PlayerClock(),opt={...J.defaults(),keys:'piano'};
  const mix={...J.setup(),bass:'walk',answer:'synth'},band=new J.Band(clock,opt),players=new J.Ensemble();
  const take={marks:[],notes:[],patch:mix.patch};
  const ear=new J.Ear(rate,{onHit:(t,w)=>{if(clock.hit(t,w))players.hear(t,w)}});
  let armed=false,cut=0;
  for(let cursor=0;cursor<24*rate;cursor+=408){
    const t=(cursor+408)/rate;
    ear.push(lead.wave.subarray(cursor,cursor+408),cursor/rate);
    if(!armed&&t>6.68){armed=clock.makeRoom();assert(armed)}
    clock.tick(t);
    band.advance(t,t+.092,at=>lead.bars.filter(a=>a.time<at+.058).at(-1)?.c??null,m=>{
      const epoch=clock.revision;
      players.play(m,clock,opt,mix,false);
      if(m.boundary==='open'){
        cut=m.time;for(const e of take.notes)e.dur=Math.min(e.dur,m.time-e.time);
      }
      if(!m.off)take.marks.push({...m,batch:epoch,feel:opt.feel});
      take.notes.push(...m.notes);
    });
    take.end=t;
  }
  const all=J.complete(take);
  const invite=J.keep(take,7,all.length-7);
  assert.equal(invite.bars[2].notes.length,0);
  const reply=J.answerCopy(invite);
  // The same two four-note departures that open Two voices. Sustain the
  // last D into the end. The first player's planned gap stays in the backing.
  const line=[[74,76,77,81],[82,-1,77,74],[74,76,79,81],[76,-1,67,72],[70,69,67,-1],[69,73,76,73],[74,-1,-1,-1]];
  reply.bars.forEach((b,i)=>{b.line=line[i];b.voice='harpsichord'});
  const a=J.compile(invite),b=J.compile(reply),origin=all[0].first.time;
  assert.equal(a.length,b.length);
  const gap=J.mixPhrase(a).subarray(Math.round(a.starts[2]*rate),Math.round(a.starts[3]*rate));
  assert(gap.every(x=>!x));
  return {lead,invite,reply,a,b,origin,cut,back:origin+a.starts[3]};
}
function audio({lead,a,b,origin}){
  // First pass with the demo guitar. Then play the exact same band score
  // under a new answer. A single gain is shared by the two original mixes.
  const first=J.mixPhrase(a),second=J.mixPhrase(b),index=Math.round(rate*origin);
  const offset=index+first.length+Math.round(rate*.55),pcm=new Float32Array(offset+second.length);
  for(let i=0;i<index+first.length;i++){
    const band=i<index?0:first[i-index];
    const tail=J.clip((index+first.length-i)/(rate*.11),0,1);
    pcm[i]=(.76*lead.wave[i]+band)*tail;
  }
  pcm.set(second,offset);
  for(let i=0;i<pcm.length;i++)pcm[i]=.89*Math.tanh(pcm[i]*1.45);
  return pcm;
}
if(require.main===module){
  const q=study(),[mode,dir]=process.argv.slice(2);
  if(mode==='sound')process.stdout.write(Buffer.from(audio(q).buffer));
  else if(mode==='fixture'){
    const rows=JSON.stringify(q.invite,null,0).replaceAll('},{"feel"', '},\n{"feel"');
    const lines=JSON.stringify(q.reply.bars.map(b=>b.line));
    process.stdout.write('// A Bar of Your Own. Regenerate with node research/ensemble.cjs fixture.\n'+
      'globalThis.OpenJam.invitationStudy={band:'+rows+',answer:'+lines+'};\n');
  }
  else{
    if(dir){
      for(const [part,paper,song] of [['Invitation',q.invite,q.a],['Reply',q.reply,q.b]]){
        fs.writeFileSync(path.join(dir,part+'.json'),JSON.stringify(J.invitation(paper,'answer'))+'\n');
        fs.writeFileSync(path.join(dir,part+'.mid'),J.phraseMidi(song));
      }
    }
    console.log(JSON.stringify({entry:q.origin,solo:q.cut,return:q.back,reply:q.origin+q.a.length+.55,
     bars:q.invite.bars.map(b=>J.chordName(b.chords[0])),events:q.invite.bars.map(b=>b.notes.length),
     length:q.origin+q.a.length*2+.55}));
  }
}
module.exports={study,audio};
