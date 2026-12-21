/* Clock test. The first eight explicit strikes set the clock. Slip is
   a deliberate change of the downbeat at the same tempo. We cannot infer
   whether a player intended syncopation from identical onsets. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function load(){
 const ctx={};
 for(const name of ['ear','player'])vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),ctx);
 return ctx.OpenJam;
}
function track(J,bpm,mode,slip,jitter=0){
 const p=60/bpm,clock=new J.PlayerClock(),t0=.23,beat=i=>t0+i*p,log=[];
 for(let i=0;i<8;i++)clock.hit(beat(i),.78);
 if(mode==='manual')clock.set(beat(7),p,true);
 assert(Math.abs(clock.p-p)<1e-5);
 const initial=clock.revision;
 for(let i=8;i<20;i++){
  let d=slip;
  if(mode==='splice'&&i>10)d=0;
  if(mode==='both'||mode==='same')d=0;
  let t=beat(i)+p*d+jitter*Math.sin(i*1.716);
  const expected=beat(i)+p*(mode==='move'?slip:0);
  clock.hit(t,.68);
  if(mode==='both')clock.hit(t+p*.5,.46);
  log.push({n:i-7,valid:!!clock.p,revision:clock.revision-initial,
   error:clock.p?Math.round(1000*Math.abs(clock.anchor(expected)-expected)):null,
   tempoError:clock.p?+(Math.abs(clock.bpm/bpm-1)*100).toFixed(3):null});
 }
 return {bpm,mode,jitter,slip,log}
}
function measure(J){
 const list=[];
 for(const mode of ['move','splice','manual','both','same'])
 for(const bpm of [60,72,88,96,110,120,136])
 for(const slip of [.5,.38,-.5,-.38])
 for(const jitter of [0,.007])
   list.push(track(J,bpm,mode,slip,jitter));
 const A=list.filter(q=>q.mode==='move'),B=list.filter(q=>q.mode!=='move');
 const ok=x=>x.valid&&x.error<=28&&x.tempoError<=4;
 return {trial_count:list.length,
  moves:A.length,alignedByFourth:A.filter(q=>q.log.slice(3).every(ok)).length,
  tempoFinePhaseWrongOnFourth:A.filter(q=>q.log[3].valid&&q.log[3].tempoError<=4&&q.log[3].error>28).length,
  lostLock:A.filter(q=>q.log.some(x=>!x.valid)).length,controls:B.length,
  falseAdoptions:B.filter(q=>q.log.some(x=>x.revision!==0)).length,
  controlErrors:B.filter(q=>!q.log.every(ok)).length,
  trace:A.find(q=>q.bpm===96&&q.slip===.5&&!q.jitter).log};
}
const out=measure(load());
console.log('Study V pulse shifts', out.alignedByFourth,'/',out.moves,'controls',out.controls,'false adoptions',out.falseAdoptions);
{
 assert.equal(out.alignedByFourth,out.moves,'Re-anchor on the fourth displaced strike');
 assert.equal(out.falseAdoptions,0);assert.equal(out.controlErrors,0);
}
