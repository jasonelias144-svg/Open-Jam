/* Isolate the independent variables. Both versions of each duet must
   subtract to the same soprano after removing their respective trios. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const name of ['ear','sound','band','mix','phrases','harmony','chorales','lessons','listening'])
  require('../dist/'+name+'.js');
const J=globalThis.OpenJam,L=J.listening;
const taps=[0,520,983,1491,2380,2827,3300,3885];
const eq=(a,b)=>assert(Math.abs(a-b)<1e-10,a+' vs '+b);
const first=L.performance(0),alt=L.performance(1),mine=L.performance(0,taps);
assert.deepEqual(first.q.original[0].map(e=>e.n),[69,69,69,69,71,67,66,64]);
assert.deepEqual(first.follow.map((v,i)=>Math.round((v-first.steady[i])*1000)),[0,-23,-52,22,232,92,-4,181]);
eq(first.time('follow',3.5),(first.follow[3]+first.follow[4])/2);
eq(alt.time('follow',5.5),alt.follow[5]);
eq(alt.time('follow',4.5),alt.follow[4]+(alt.follow[5]-alt.follow[4])/3);
assert.deepEqual(mine.follow.map(v=>Math.round(v*1000)),taps);
eq(mine.steady[7],mine.follow[7]);
assert.notEqual(mine.steady[4],mine.follow[4]);
const marked=L.page();marked.a='steady';marked.mark={key:'hearA',ms:3500};
assert.deepEqual(L.locate(first,marked),{beat:3,A:{name:'D♯3',ms:3440},B:{name:'D3',ms:2602}});
marked.mark.key='singA';assert.equal(L.locate(first,marked).beat,4);
marked.mark={key:'solo',ms:7620};assert.equal(L.locate(first,marked).beat,7);
const checkDir=process.argv[2],manifest={};
let residual=0;
for(const [label,p] of Object.entries({first,alt,mine})){
  const solo=L.take(p,'solo'),top=J.render(solo.events,solo.length,true);
  assert.equal(solo.events.length,8);
  const n=p.q.work==='347'?35:36;
  for(const role of L.roles){
    const pair=L.pairWav(p,role,marked);
    assert.equal(Buffer.from(pair).toString('ascii',0,4),'RIFF');
    if(checkDir)fs.writeFileSync(path.join(checkDir,label+'-'+role+'.wav'),pair);
  }
  const expected=p.q.original.map(line=>line.map(e=>e.n));
  for(const clock of ['steady','follow']){
    const mix=L.take(p,'hear',clock),back=L.take(p,'sing',clock);
    assert.equal(mix.events.length,n);assert.equal(back.events.length,n-8+2);
    assert.deepEqual(mix.events.filter(e=>e.lane==='Soprano'),solo.events);
    assert.deepEqual(J.harmony.names.map(k=>mix.events.filter(e=>e.lane===k).map(e=>e.n)),expected);
    assert.deepEqual(back.events.slice(0,2).map(e=>e.time),[0,p.step]);
    const trio=mix.events.filter(e=>e.lane!=='Soprano');
    assert.deepEqual(back.events.slice(2),trio.map(e=>({...e,time:e.time+back.lead})));
    const full=J.render(mix.events,mix.length,true),parts=J.render(trio,mix.length,true);
    let peak=0;
    for(let i=0;i<full.length;i++){
      residual=Math.max(residual,Math.abs(full[i]-parts[i]-top[i]));
      peak=Math.max(peak,Math.abs(full[i]));
    }
    assert(peak>.1&&peak<1&&residual<1e-6);
    for(const role of L.roles){
      const file=label+'-'+clock+'-'+role+'.mid';
      const bytes=L.midi(p,role,clock);
      assert.equal(Buffer.from(bytes).toString('ascii',0,4),'MThd');
      const song=role==='sing'?trio:mix.events;
      const offset=(p.q.task.meter-p.q.task.pickup)*p.step;
      manifest[file]=song.map(e=>[e.lane,e.n,e.time+offset,e.time+e.dur+offset]);
      if(checkDir)fs.writeFileSync(path.join(checkDir,file),bytes);
    }
    for(const point of [0,p.end/2,p.end]){
      const cut=L.excerpt(back,point+back.lead);
      assert(cut.start>=back.lead&&cut.length>0&&cut.length<=3.601);
      eq(cut.start-back.lead,L.excerpt(mix,point).start);
    }
  }
}
if(checkDir)fs.writeFileSync(path.join(checkDir,'listening-midi.json'),JSON.stringify(manifest));
for(let mask=0;mask<128;mask++){
  const times=[0];
  for(let i=0;i<7;i++)times.push(times.at(-1)+(mask&(1<<i)?250:2000));
  const p=L.performance(0,times);
  for(const c of ['steady','follow'])for(const e of L.take(p,'hear',c).events)
    assert(e.time>=0&&e.dur>0&&e.dur<=3&&e.time+e.dur<=p.end+1e-8);
}
const b=L.fresh(),s=b.pages[0];s.a='steady';b.pages[1].a='follow';
s.answer.hear='A';s.answer.sing='B';
assert.deepEqual(b.memory,{hear:null,sing:null});
assert(L.teach(b,0,'hear'));assert.equal(b.memory.sing,null);
assert(L.teach(b,0,'sing'));assert.deepEqual(b.memory,{hear:'steady',sing:'follow'});
assert.equal(L.partner(b.pages[1],'B'),b.memory.hear);
for(const vote of [null,'Neither','Both','Unsure']){
  s.answer.hear=vote;
  assert.equal(L.teach(b,0,'hear'),false);assert.equal(b.memory.hear,'steady');
}
b.pages[2]=L.page(taps);
s.ratings=[1,5,null,3];s.note='A small turn in the lane.';s.mark={key:'hearA',ms:3610};
assert.deepEqual(L.read(JSON.stringify(b)),b);
for(const edit of [
  x=>x.misc=true,x=>x.format='other',x=>x.pages[0].ratings[1]=0,
  x=>x.pages[1].ratings[2]=2.5,x=>x.pages[2].mark={key:'solo',ms:99999},
  x=>x.pages[2].taps[1]=240,x=>x.pages[2].taps[7]=5400,x=>x.pages[1].taps=taps,
  x=>x.pages[0].a='other',x=>x.pages[0].answer.hear='bad',x=>x.pages[0].note='A'.repeat(801),
  x=>x.memory.hear='none',x=>x.pages.pop(),x=>x.pages[1].answer=null
]){
  const tmp=structuredClone(b);edit(tmp);assert.throws(()=>L.read(JSON.stringify(tmp)));
}
assert.throws(()=>L.read(' '.repeat(32769)));
console.log('As if · 3 performances, both clocks, 128 timing extremes. Peak stereo subtraction error',residual);
