/* Executable musical contracts for the player controls and the written score.
   Seconds below are simulated on a deterministic audio clock. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const f of ['ear','sound','band','player','offbeat','phrases','mix','voices','readings','duet'])require('../dist/'+f+'.js');
const J=globalThis.OpenJam;
const close=(x,y,tol=.00001)=>assert(Math.abs(x-y)<tol,x+' differs from '+y);
const write=(name,value)=>{
  if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],name),value);
};
// A held clock keeps its grid through arbitrary input and a long silence.
// A follow request waits for a fresh pickup AND a downbeat.
for(const bpm of [65,88,105,128]){
  const c=new J.PlayerClock(),p=60/bpm;
  assert.equal(c.hold(),false);assert.equal(c.makeRoom(),false);
  for(let i=0;i<8;i++)c.hit(p*i);
  const a=c.anchor(5),revision=c.revision;
  assert(c.hold());
  for(let i=0;i<30;i++)c.hit(10+i*.33);
  assert(c.tick(120));close(c.p,p);close(c.anchor(5),a);assert.equal(c.revision,revision);
  c.follow();
  const band=new J.Band(c,J.defaults());band.next=121.88;
  for(let i=0;i<3;i++)c.hit(120+i*.6);
  assert(!c.transfer(band,121.79,121.89));close(c.p,p);
  c.hit(121.8);band.step=2;
  assert(!c.transfer(band,121.8,121.89));assert(c.manual);
  band.next=122.4;band.step=0;
  assert(!c.transfer(band,121.85,121.96));
  assert(c.transfer(band,122.32,122.42));
  assert(!c.manual&&!c.holding&&!c.returning);close(c.p,.6);close(band.next,122.4);
  assert.equal(band.ver,c.revision);
  c.hold();c.follow();c.hold();assert(!c.returning);
}
// A remembered preference to hold against displaced strikes is reversible.
for(const steady of [true,false]){
  const c=new J.PlayerClock();c.steady=steady;
  for(let i=0;i<21;i++)c.hit((i+(i>=8?.5:0))*.6);
  assert(c.p);close(Math.abs(c.anchor(12.3)-12.3),steady?.3:0,.001);
}
assert.deepEqual(J.readChart('C D E F G A B Cm Dm F#m E♭ B♭m | -'),[0,2,4,5,7,9,11,12,14,18,3,22,null]);
for(const steady of [false,true]){
  const clock=new J.PlayerClock(),wave=J.offbeatStudy(),band=new J.Band(clock,J.defaults()),sounded=[];
  const ear=new J.Ear(J.rate,{onHit:(t,w)=>clock.hit(t,w)});
  clock.steady=steady;
  for(let i=0;i<wave.length;i+=408){
    const now=(i+408)/J.rate;
    ear.push(wave.subarray(i,i+408),i/J.rate);clock.tick(now);
    band.advance(now,now+.092,()=>null,m=>{if(!m.off)sounded.push(m.time)});
  }
  assert.equal(clock.total,25);
  const distances=Array.from({length:9},(_,k)=>{
    const n=k+16,attack=.2125+.625*(n+.5)+.002*Math.sin(n*1.77);
    return Math.min(...sounded.map(t=>Math.abs(t-attack)));
  });
  assert(distances.every(x=>steady?x>.285&&x<.32:x<.01));
  console.log('Between Two Beats',steady?'steady':'follow','last nine grid distances (ms)',distances.map(x=>Math.round(1000*x)).join(' '));
}
for(const bad of ['','G7','cat','C '.repeat(17),'A <b>'])assert.throws(()=>J.readChart(bad));
function run(feel,tempo){
  const clock=new J.PlayerClock(),opt={...J.defaults(),feel,keys:'piano'};
  const p=60/tempo,m=J.beats(opt),band=new J.Band(clock,opt),ensemble=new J.Ensemble();
  const mix={...J.setup(),bass:'walk',answer:'synth'};
  const take={marks:[],notes:[],patch:mix.patch},bars=[[],[],[],[]];
  clock.set(.19,p,true);
  let requested=false;
  for(let t=0;t<.19+p*4*m-.092;t+=.016){
    if(!requested&&t>.19+p*.64){
      assert(clock.makeRoom());assert.equal(clock.room,'armed');
      assert(clock.makeRoom());assert.equal(clock.room,'off');assert(clock.makeRoom());
      requested=true;
    }
    clock.tick(t);
    band.advance(t,t+.09,(_,i)=>[14,10,5,0][i],event=>{
      ensemble.play(event,clock,opt,mix,true);
      assert(event.bar<4);
      if(event.silent)assert(!clock.makeRoom());
      if(!event.off)take.marks.push({...event,batch:1,feel});
      bars[event.bar].push(event);
      take.notes.push(...event.notes);
    });
  }
  take.end=.19+p*4*m+.000001;
  assert(clock.holding&&clock.manual);assert.equal(clock.room,'off');
  assert.equal(bars[1].length,2*m);assert(bars[1].every(e=>e.silent&&!e.notes.length));
  assert.equal(bars[2][0].boundary,'return');
  close(bars[2][0].time-bars[1][0].time,p*m);
  for(const k of [0,2,3])assert(bars[k].some(s=>s.notes.some(e=>e.voice==='bass')));
  assert(bars[3].some(s=>s.notes.some(e=>e.lane==='Answer')));
  assert.equal(J.complete(take).length,4);
  const q=J.keep(take,4);assert.equal(q.bars[1].notes.length,0);
  const song=J.compile(q);close(song.length,p*m*4,.00002);
  assert.equal(song.events.length,take.notes.length);
  assert(J.compile(q,1,2).events.length===0);
  assert.equal(J.keep(take,1,2).bars[0].notes.length,0);
  assert.throws(()=>J.keep(take,5));assert.throws(()=>J.keep(take,2,4));
  assert(!J.complete({...take,clock}).length);
  assert.equal(J.complete({...take,end:take.end-.1}).length,3);
  assert.equal(J.complete({...take,marks:take.marks.slice(1)}).length,3);
  assert(!J.complete({...take,marks:take.marks.filter(x=>x.beat===0)}).length);
  const changed=structuredClone(take);changed.marks[2*m].time+=.05;changed.marks[2*m].batch=2;
  assert.throws(()=>J.keep(changed,3));
  return q;
}
for(const feel of ['swing','pocket','waltz','hush'])for(const tempo of [54,88,120,180])run(feel,tempo);
const hits=[{t:0,w:.6},{t:.625,w:.8},{t:1.875,w:.55}];
assert.deepEqual(J.pattern(hits,0,2.5,4,false),[.6,0,.8,0,0,0,.55,0]);
assert.deepEqual(J.pattern([{t:.4,w:.8}],0,2.5,4,true),[0,.8,0,0,0,0,0,0]);
{
 const band=new J.Ensemble(),c=new J.PlayerClock(),mix={...J.setup(),answer:'organ',bass:'root'};
 const mark=(bar,step,chord=2,busy=.2)=>({time:2.5*bar+step*.3125,p:.625,step,bar,off:step%2,
   beat:step>>1,meter:4,scale:.9,chord,notes:[],busy});
 c.set(0,.625,true);
 const play=m=>{band.play(m,c,J.defaults(),mix,false);return m.notes};
 const a=play(mark(0,0,null));assert.deepEqual(a,[]);
 hits.forEach(e=>band.hear(e.t,e.w));
 const b=play(mark(1,0));assert(b.some(e=>e.voice==='bass'&&e.n%12===2));assert(b.some(e=>e.voice==='organ'&&e.lane==='Answer'));
 assert.equal(play(mark(1,1)).length,0);
 assert(play(mark(1,2,null)).some(e=>e.voice==='tom'));
 assert(!play(mark(1,6,14,.95)).length);
 assert(!play(mark(2,0,null)).length);
}
for(const shape of ['sine','triangle','saw','square','bass']){
  const a=J.tone(61,shape,1200);
  assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1.5));assert(a.some(x=>Math.abs(x)>.1));
}
for(const d of [.02,.25,1,4]){
  const env=J.envelope(d,J.setup().patch);
  assert.equal(env[0][1],0);assert.equal(env.at(-1)[1],0);close(env.at(-1)[0],d);
  for(let i=1;i<env.length;i++)assert(env[i][0]>=env[i-1][0]-1e-10);
}
for(const early of [false,true]){
  const q=J.study(early),copy=J.answerCopy(q),song=J.compile(q);
  assert.deepEqual(J.readPhrase(JSON.stringify(q)),q);
  assert.equal(song.events.length,8);close(song.length,32*60/88,.00002);
  assert.equal(copy.bars.flatMap(b=>b.notes).length,8);
  assert(copy.bars.every(b=>b.line.every(v=>v===0)));
  assert(!q.bars.every(b=>b.line.every(v=>v===0)));
  const practice=J.compile(q,0,4,.5,-2,'back');
  close(practice.length,song.length);assert.equal(practice.events[0].n,58);
  const future=J.compile(q,0,8,1,0,'line');
  write(early?'early.mid':'after.mid',J.phraseMidi(song));
  write(early?'early-line.mid':'after-line.mid',J.phraseMidi(future));
}
{
 const q=run('waltz',120);
 q.bars[0].periods=[500000,600000,700000];
 q.bars[3].open=true;
 const open=J.invitation(q,'listen');
 assert(q.bars[3].notes.length);assert.equal(open.bars[3].notes.length,0);
 assert(open.bars[3].chords.every(c=>c===null));
 write('waltz.mid',J.phraseMidi(J.compile(q)));
 write('rest.mid',J.phraseMidi(J.compile(q,1,2)));
}
const original=J.study(true);
let transferred=0;
for(const s of J.scenes)for(const high of s.upper)for(const low of s.lower){
  const song=J.setPoem(high,low),q=J.fromDuet(song),copy=J.compile(q);
  assert(!JSON.stringify(q).includes('"word"'));assert.equal(copy.events.length,song.events.length);
  for(let i=0;i<song.events.length;i++){
    const e=song.events[i],a=copy.events[i];
    close(a.time,e.time);close(a.dur,e.dur);
    for(const k of ['n','pan','vol','lane','voice'])assert.equal(a[k],e[k]);
  }
  transferred++;
}
assert.equal(transferred,55);
{
  const q=run('swing',120),song=J.compile(q),raw=J.mixPhrase(song);
  const silent=raw.subarray(2*J.rate,4*J.rate);
  assert(silent.every(v=>v===0));assert(raw.some(v=>Math.abs(v)>.25));
  const wave=J.phraseWav(song);
  assert.equal(wave.length,44+raw.length*2);
  assert.equal(Buffer.from(wave.slice(0,4)).toString(),'RIFF');
  assert.throws(()=>J.phraseWav({...song,length:91}));
  write('break.wav',wave);
}
console.log('55 duet transfers preserved pitches, instruments, voices and timing within 0.01 ms.');
for(const edit of [
 q=>q.holder='visitor',q=>q.permission='broadcast',q=>q.bars=[],q=>q.bars.push(...q.bars,...q.bars),
 q=>q.patch.cut=8001,q=>q.bars[0].feel='odd',q=>q.bars[0].voice='execute',q=>q.bars[0].chords[0]=24,
 q=>q.bars[0].line[0]=-1,q=>q.bars[0].periods[0]=0,q=>q.bars[0].notes[0].lane='console',
 q=>q.bars[0].notes[0].n=132,q=>q.bars[0].notes[0].len=9,q=>q.bars[0].notes[0].vol=1.1,
 q=>q.bars[0].notes=Array(17).fill(q.bars[0].notes[0]),q=>q.bars[0].notes[0].source='mic'
]){
 const x=structuredClone(original);edit(x);assert.throws(()=>J.readPhrase(JSON.stringify(x)));
}
assert.throws(()=>J.readPhrase(' '.repeat(180001)));
const setup={format:'open-jam-setup-1',feel:'swing',drums:true,amount:.48,keys:'off',figure:1,fixed:null,tempo:94,mix:J.setup()};
assert.deepEqual(J.readSetup(JSON.stringify(setup)),setup);
for(const extra of [{microphone:true},{volume:99},{mix:{...setup.mix,chart:['C'] }},{tempo:254}])
  assert.throws(()=>J.readSetup(JSON.stringify({...setup,...extra})));
console.log('Player and phrase checks passed. 16 full-bar breaks, two entries, 16 rejected scores and bounded memory.');
