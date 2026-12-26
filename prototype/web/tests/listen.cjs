/* Exercise this desk in both distributions via the shared studio, fake
   audio clock and permission trap in ui.cjs. */
const assert=require('node:assert/strict');
module.exports=async({W,D,$,click,change,advance,flush,contexts,files,events,frames,portable})=>{
  const f=k=>$('lf'+k),label=k=>f(k).textContent;
  const tap=k=>click('lf'+k);
  const vote=i=>f('Votes').children[i].click();
  const choice=i=>f('Votes').children[i].getAttribute('aria-pressed')==='true';
  const play=async(k,n=.21)=>{tap(k);await flush();await advance(n)};
  const closed=()=>assert(contexts.at(-1).state==='closed'&&!frames.size);
  const input=note=>{f('Scene').value=note;f('Scene').dispatchEvent(new W.Event('input'))};
  async function upload(t,size=t.length){
    Object.defineProperty(f('File'),'files',{configurable:true,value:[{size,text:async()=>t}]});
    f('File').dispatchEvent(new W.Event('change'));await flush();
  }
  click('listenDesk');
  assert(!$('asIf').hidden&&$('classroom').hidden&&$('navPage').getAttribute('aria-pressed')==='true');
  assert(f('Mark').disabled&&f('Key').hidden&&f('Teach').disabled&&f('Recall').hidden);
  assert.equal(f('Staff').querySelectorAll('text').length,10);
  assert.match(label('Time'),/7.62/);
  await play('Solo',3.6);tap('Mark');
  assert.match(label('When'),/Melody · 3.54/);
  tap('Solo');closed();
  tap('Class');await advance(.2);
  assert(!$('classroom').hidden&&$('asIf').hidden);
  assert.equal($('clTake').textContent,'Bach');assert.match($('clTime').textContent,/4\/8/);
  click('listenDesk');assert(!f('Pin').hidden);
  await play('Replay',4);closed();
  const count=events.length;
  await play('Around',9);closed();
  assert.equal(events.length-count,2);
  assert(f('Votes').children[0].disabled);
  input('<b>sea</b>');assert(!f('Scene').querySelector('b'));
  const row=f('Qualities').children[2],level=row.children[4];
  level.click();assert.equal(level.getAttribute('aria-pressed'),'true');
  level.click();assert.equal(level.getAttribute('aria-pressed'),'false');
  await play('A');click('navLive');closed();click('listenDesk');
  assert(f('Votes').children[0].disabled);
  // Stopping Both during B leaves B unheard: no vote yet.
  await play('Both',12);tap('Both');closed();tap('Sing');tap('Hear');
  assert(f('Votes').children[0].disabled&&f('Teach').disabled);
  await play('Both',17);closed();
  assert(f('Key').hidden&&!f('Votes').children[0].disabled);
  vote(3);assert(choice(3)&&f('Teach').disabled);
  vote(0);assert(!f('Teach').disabled&&f('Recall').hidden);
  tap('Teach');assert(!f('Recall').hidden);
  tap('Reveal');assert.match(label('Explain'),/232 ms.*181 ms/);
  assert.equal(f('Graph').querySelectorAll('i').length,16);
  assert(!f('Bass').hidden);assert.match(label('Bass'),/D♯3/);
  tap('Wav');assert.equal(files.at(-1),'Open-Jam-347-hear-AB.wav');
  tap('MidiA');assert.equal(files.at(-1),'Open-Jam-347-hear-A.mid');
  tap('Sing');assert(f('Recall').hidden&&f('Votes').children[1].disabled);
  await play('Both',.7);assert(f('Mark').disabled);assert.match(label('Now'),/cue/);
  await advance(3.5);tap('Mark');assert.match(label('When'),/Sing with A · 2.4/);
  await advance(17);closed();vote(1);tap('Teach');assert(choice(1));
  tap('MidiB');assert.equal(files.at(-1),'Open-Jam-347-sing-B.mid');
  change('lfPhrase','1');
  assert(!f('Recall').hidden&&f('Key').hidden&&f('Moment').hidden&&!f('Scene').value);
  tap('Use');await flush();await advance(.5);assert.match(label('Now'),/^Your choice · cue/);
  await advance(1.5);
  assert.match(label('Now'),/^Your choice/);assert(!/Partner|Sing with/.test(label('Now'))&&f('Mark').disabled);
  await advance(8.2);closed();
  tap('Forget');assert(f('Recall').hidden);
  tap('Hear');assert(!f('Recall').hidden);tap('Forget');assert(f('Recall').hidden);
  change('lfPhrase','0');assert.equal(f('Scene').value,'<b>sea</b>');assert(choice(0));
  tap('Unmark');assert(f('Pin').hidden);
  f('Pianist').open=true;
  tap('Tap');await advance(.15);tap('Tap');assert.match(label('TapCount'),/Too close/);
  await advance(2.3);closed();
  tap('Tap');await advance(.4);tap('Cancel');closed();
  for(let i=0;i<8;i++){tap('Tap');await advance(i===3?1:.52)}
  closed();assert.equal(f('Phrase').value,'2');assert(!f('Tap').disabled);
  assert(f('Key').hidden&&f('Votes').children[0].disabled);
  tap('Reveal');assert.match(label('Result'),/pulse/);
  input('Keep this take');
  f('Pianist').open=true;
  for(let i=0;i<8;i++){tap('Tap');if(i<7)await advance(.5)}
  click('classDesk');await advance(.4);click('listenDesk');assert.equal(f('Scene').value,'Keep this take');
  tap('Save');assert.equal(files.at(-1),'Open-Jam-listening.json');
  for(const [t,n] of [['{}',2],['{',1],['{}',33000]]){
    await upload(t,n);assert.match(label('FileMsg'),/unchanged/);assert.equal(f('Scene').value,'Keep this take');
  }
  const b=W.OpenJam.listening.fresh();
  b.pages[0].note='Return';b.memory.hear='steady';b.pages[0].mark={key:'solo',ms:1800};
  b.pages[0].answer.hear='A';b.pages[0].a='steady';b.pages[1].a='follow';
  // Declining the confirm, or editing while the file loads, leaves the book.
  const confirm=W.confirm;
  W.confirm=()=>false;await upload(JSON.stringify(b));W.confirm=confirm;
  assert.equal(f('Scene').value,'Keep this take');
  Object.defineProperty(f('File'),'files',{configurable:true,value:[{size:400,
    text:async()=>{input('Edited while loading');return JSON.stringify(b)}}]});
  f('File').dispatchEvent(new W.Event('change'));await flush();
  assert.match(label('FileMsg'),/changed while loading/);assert.equal(f('Scene').value,'Edited while loading');
  let asked=0;W.confirm=m=>{asked++;return confirm(m)};
  await upload(JSON.stringify(b));W.confirm=confirm;
  assert.equal(asked,1);
  // Takes heard before the book was opened don't count for it.
  assert(f('Votes').children[0].disabled&&f('Teach').disabled);
  assert.equal(f('Scene').value,'Return');assert(!f('Recall').hidden&&!f('Pin').hidden);
  assert.equal(f('Phrase').options.length,2);
  // Use my choice in Listen too: unnamed, and it doesn't count as hearing
  // a take, or the votes would reveal its letter.
  change('lfPhrase','1');
  tap('Use');await flush();await advance(2);assert.match(label('Now'),/^Your choice/);
  const used=events.at(-1).n.buffer.getChannelData(0);
  await advance(6);closed();await play('A',8);closed();
  assert(f('Votes').children[0].disabled);
  // It plays the taught timing, which this book puts on B. Compared sample
  // by sample: assert.deepEqual on these arrays can run out of memory.
  const other=events.at(-1).n.buffer.getChannelData(0);
  await play('B',8);closed();
  const same=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
  assert(same(used,events.at(-1).n.buffer.getChannelData(0))&&!same(used,other));
  change('lfPhrase','0');
  // On phrase I the taught timing is on A, so a fixed letter fails one case.
  tap('Use');await flush();await advance(8);closed();
  const used0=events.at(-1).n.buffer.getChannelData(0);
  await play('A',8);closed();const a0=events.at(-1).n.buffer.getChannelData(0);
  await play('B',8);closed();
  assert(same(used0,a0)&&!same(used0,events.at(-1).n.buffer.getChannelData(0)));
  await play('Both');tap('Reset');closed();assert.equal(f('Scene').value,'');
  assert(f('Key').hidden&&f('Moment').hidden&&f('Recall').hidden&&f('Mark').disabled);
  // An audio permission/resume race must not bring back a departed desk.
  tap('A');click('freeDesk');await flush();closed();
  assert($('asIf').hidden);
  console.log('As if '+(portable?'portable':'site')+' passed. Playback, votes, taps, book and MIDI.');
};
