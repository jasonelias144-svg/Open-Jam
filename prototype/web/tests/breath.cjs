/* This module runs inside the two copies of the studio in ui.cjs. All time,
   devices, callbacks, permission outcomes and downloads here are simulated. */
const assert=require('node:assert/strict');
module.exports=async({W,D,$,click,change,advance,flush,contexts,files,events,intervals,portable,
  mic,streams,workers,pending,getStream})=>{
  const f=k=>$('br'+k),label=k=>f(k).textContent,tap=k=>click('br'+k);
  const closed=()=>assert(contexts.at(-1).state==='closed'&&!intervals.size);
  const J=W.OpenJam,B=J.phrasing;
  click('navLive');click('brLive');
  assert(!$('breath').hidden&&$('asIf').hidden);
  assert.equal(f('Rows').children.length,8);
  assert.match(label('Result'),/bass/);
  tap('Fourth');await advance(2.6);assert.match(label('State'),/pause/);
  await advance(7.9);assert.match(label('State'),/hold/);
  await advance(6.8);closed();assert.equal(f('Choice').value,'breath');
  tap('Both');await advance(.4);
  assert.equal(label('State'),'Pulse');
  assert(f('Pad').disabled&&f('Mic').hidden);
  await advance(8.5);assert.equal(label('State'),'Follow');
  await advance(9.5);closed();
  tap('Steady');await advance(.6);tap('Follow');await advance(.3);
  assert.equal(label('State'),'Follow');tap('Stop');closed();
  change('brChoice','hold');assert.match(label('Rows'),/After a hold/);
  tap('Key');
  const key=k=>D.body.dispatchEvent(new W.KeyboardEvent(k,{bubbles:true,code:'Space'}));
  for(let i=0;i<8;i++){
    key('keydown');await advance(i===3?1.55:.2);
    if(i===3)assert.equal(label('State'),'Holding');
    key('keyup');await advance(i===3?.065:.51);
  }
  await advance(2.0);closed();assert.match(label('Rows'),/After a hold/);
  assert.match(label('Explanation'),/1550/);
  key('keydown');await advance(3.2);assert(!f('Pad').classList.contains('brDown'));
  tap('Stop');tap('Key');
  change('brChoice','widen');assert.match(label('Rows'),/Broadening/);
  change('brChoice','forward');assert.match(label('Rows'),/Moving faster/);
  tap('Return');await advance(2.28);
  assert.equal(label('Count'),'4 / 8');assert(!f('Pad').disabled);
  await advance(1.22);
  const held=events.length;
  await advance(.34);assert.equal(events.length,held);
  assert.match(label('State'),/Leaving space/);
  tap('Pad');assert.equal(events.length,held+2);
  await advance(4.3);closed();
  assert.equal(f('Choice').value,'mine');assert.match(label('Rows'),/After a pause/);
  assert(!f('Share').hidden);tap('Share');
  assert(!$('asIf').hidden&&$('lfPhrase').value==='2');
  click('brLaunch');tap('Pad');await advance(.13);tap('Pad');
  assert.match(label('Status'),/again/);assert.equal(label('Count'),'1 / 8');
  await advance(10.8);closed();assert.equal(f('Choice').value,'mine');
  for(let i=0;i<8;i++){
    tap('Pad');await advance(i===3?2.4:.65);
  }
  await advance(2.2);closed();assert(f('Share').hidden);
  tap('Save');tap('Midi');tap('Wav');
  assert.deepEqual(files.slice(-3),['Open-Jam-347-mine.json','Open-Jam-347-mine-follow.mid','Open-Jam-347-mine-both.wav']);
  tap('Clear');assert(f('Choice').querySelector('[value=mine]').disabled);
  change('brWork','269');tap('Pad');await advance(.4);tap('Pad');
  click('navLive');closed();click('brLive');assert(f('Choice').querySelector('[value=mine]').disabled);
  function upload(data,size=data.length){
    Object.defineProperty(f('File'),'files',{configurable:true,value:[{size,text:async()=>data}]});
    f('File').dispatchEvent(new W.Event('change'));
  }
  const book=JSON.stringify(B.record(B.example('347','breath'),'taps'));
  upload(book);tap('Pad');await flush();assert.equal(f('Work').value,'269');tap('Stop');
  upload(book);await flush();assert.equal(f('Work').value,'347');
  assert.equal(f('Choice').value,'mine');
  upload('bad');await flush();assert.match(label('FileMsg'),/unchanged/);
  upload(book,8193);await flush();assert.match(label('FileMsg'),/unchanged/);
  change('brWork','drums');
  assert(f('Staff').hidden&&!f('Beats').hidden);
  tap('Pad');await advance(.65);tap('Pad');await advance(.68);tap('Pad');tap('Stop');closed();
  assert.equal(f('Rows').children.length,3);
  // Presses as a browser makes them. Enter on a focused button; a mouse or
  // touch press, which focuses the button; Space, which the page handles
  // first and which otherwise clicks the focused button on release.
  const enter=k=>{f(k).focus();for(const kind of ['keydown','keyup'])f(k).dispatchEvent(new W.KeyboardEvent(kind,{key:'Enter',code:'Enter',bubbles:true}));tap(k)};
  const point=k=>{f(k).dispatchEvent(new W.Event('pointerdown',{bubbles:true}));f(k).focus();tap(k)};
  const space=()=>{
    const t=D.activeElement||D.body,down=new W.KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true,cancelable:true});
    t.dispatchEvent(down);t.dispatchEvent(new W.KeyboardEvent('keyup',{code:'Space',key:' ',bubbles:true}));
    if(!down.defaultPrevented&&t.tagName==='BUTTON'&&!t.disabled)t.click();
  };
  // By keyboard: focus to Stop, to the pad at the entrance, Space as the
  // fifth cue, and back to Lead the return at the end.
  enter('Return');await advance(.2);assert.equal(D.activeElement,f('Stop'));
  await advance(3.4);assert.equal(D.activeElement,f('Pad'));
  for(const kind of ['keydown','keyup'])f('Pad').dispatchEvent(new W.KeyboardEvent(kind,{code:'Space',key:' ',bubbles:true}));
  assert.equal(label('Count'),'5 / 8');await advance(4);
  closed();assert.equal(f('Rows').children.length,8);assert.equal(D.activeElement,f('Return'));
  // A touch scroll mid-take (a pointer press with no click) changes nothing:
  // focus still moves to the pad at the entrance and comes back at the end.
  enter('Return');await advance(.2);
  for(const kind of ['pointerdown','pointercancel'])D.body.dispatchEvent(new W.Event(kind,{bubbles:true}));
  await advance(3.4);assert.equal(D.activeElement,f('Pad'));space();
  assert.equal(label('Count'),'5 / 8');await advance(4);closed();assert.equal(D.activeElement,f('Return'));
  // By pointer: focus is left alone, and after a mouse Stop it goes to the
  // pad, so Space starts a pad take rather than another return.
  point('Return');await advance(.2);assert.notEqual(D.activeElement,f('Stop'));
  point('Stop');closed();assert.equal(D.activeElement,f('Pad'));
  space();assert.equal(label('Count'),'1 / 32');tap('Stop');closed();
  // The same after a keyboard start: a pointer press forgets the starter.
  enter('Return');await advance(.2);assert.equal(D.activeElement,f('Stop'));
  point('Stop');closed();assert.equal(D.activeElement,f('Pad'));
  space();assert.equal(label('Count'),'1 / 32');tap('Stop');closed();
  change('brWork','347');assert.equal(f('Rows').children.length,8);
  // Two ways to wait and the pad by keyboard also bring focus back. The
  // pad is disabled for the closing notes, so focus falls to the page
  // before the take ends.
  enter('Fourth');await advance(.2);assert.equal(D.activeElement,f('Stop'));
  await advance(17.2);closed();assert.equal(D.activeElement,f('Fourth'));
  enter('Fourth');await advance(.2);point('Stop');closed();assert.equal(D.activeElement,f('Pad'));
  change('brChoice','mine');f('Pad').focus();
  for(let i=0;i<8;i++){space();await advance(i===3?2.4:.65)}
  assert.equal(D.activeElement,D.body);await advance(2.2);closed();assert.equal(D.activeElement,f('Pad'));
  assert.equal(f('Choice').value,'mine');
  // Playback dispatches only past frames. Occasional silences, unsupported
  // files and stale async decoders must never manufacture an eighth cue.
  async function open(wave,size=1024){
    Object.defineProperty(f('Audio'),'files',{configurable:true,value:[{size,arrayBuffer:async()=>wave}]});
    f('Audio').dispatchEvent(new W.Event('change'));await flush();
  }
  await open(null,12000001);assert.match(label('Status'),/12 MB/);
  await open(null);closed();assert.match(label('Status'),/short WAV/);
  await open(new Float32Array(2000));closed();assert.match(label('Status'),/70 seconds/);
  await open(new Float32Array(3*J.rate));await advance(3.5);closed();
  assert.match(label('Status'),/0 cues/);assert.equal(f('Choice').value,'mine');
  const solo=B.example('347','breath').events.filter(e=>e.source==='guest');
  const start=events.length;
  await open(J.render(solo,8.1));await advance(3.7);
  assert.equal(label('Count'),'4 / 8');assert.match(label('State'),/Leaving space/);
  await advance(5);closed();assert.match(label('Timing'),/Recording timing/);
  assert.match(label('Result'),/bass/);assert.equal(events.length-start,1+25);
  // Play a recording by keyboard: Stop, then back to the button.
  enter('Recording');await open(J.render(solo,8.1));await advance(.4);
  assert.equal(D.activeElement,f('Stop'));tap('Stop');closed();assert.equal(D.activeElement,f('Recording'));
  enter('Recording');await open(J.render(solo,8.1));await advance(.4);
  point('Stop');closed();assert.equal(D.activeElement,f('Pad'));
  // No microphone, stream or track has been requested before this point.
  assert.equal(streams.length,0);
  mic('denied');tap('Mic');await flush();closed();
  assert.match(label('Status'),/unavailable/);
  // Use mic and Stop hide themselves; focus moves to the visible control.
  f('Mic').focus();mic('pending');for(const kind of ['keydown','keyup'])f('Mic').dispatchEvent(new W.KeyboardEvent(kind,{key:'Enter',code:'Enter',bubbles:true}));tap('Mic');await flush();assert.equal(D.activeElement,f('Stop'));
  tap('Stop');closed();assert.equal(D.activeElement,f('Mic'));
  pending.pop()(getStream());await flush();assert.equal(streams.at(-1).calls,1);
  // A keyboard start and a mouse Stop: focus goes to the pad, so Space
  // starts a pad take and asks for no microphone.
  mic('pending');enter('Mic');await flush();assert.equal(D.activeElement,f('Stop'));
  point('Stop');closed();assert.equal(D.activeElement,f('Pad'));
  const asked=pending.length;space();await flush();assert.equal(pending.length,asked);
  assert.equal(label('Count'),'1 / 8');tap('Stop');closed();
  pending.pop()(getStream());await flush();assert.equal(streams.at(-1).calls,1);
  // A mouse start ended by Escape leaves focus off Use mic, so Space
  // cannot ask for the microphone again.
  mic('pending');point('Mic');await flush();assert.notEqual(D.activeElement,f('Stop'));
  D.body.dispatchEvent(new W.KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));closed();
  assert.notEqual(D.activeElement,f('Mic'));
  pending.pop()(getStream());await flush();assert.equal(streams.at(-1).calls,1);
  mic('stream');tap('Mic');await flush();
  assert.equal(label('State'),'Room check');
  const worker=workers.at(-1);
  const melody=B.example('347','breath');
  const driver=J.render(melody.events.filter(e=>e.source==='guest').map(e=>({...e,time:e.time+.6})),8.6);
  const before=events.length;
  let index=0;
  await advance(9,t=>{
    while(worker.port.onmessage&&index+512<=t*48000){
      const v=new Float32Array(512);
      for(let k=0;k<512;k++)v[k]=driver[(index+k)>>1]||0;
      worker.port.onmessage({data:{v,t:index/48000}});index+=512;
    }
  });
  closed();assert.equal(streams.at(-1).calls,1);assert.equal(worker.port.onmessage,null);
  assert.equal(events.length-before,melody.events.filter(e=>e.source==='partner').length);
  assert.match(label('Timing'),/Mic timing/);
  assert.match(label('Result'),/bass/);
  // Device failure, a lost input callback, a hidden page and tab changes
  // must close the microphone too. Never turn a stopped take into a new one.
  mic('fallback');tap('Mic');await flush();
  const processor=contexts.at(-1).script;
  assert(processor.onaudioprocess);
  await advance(2.6);closed();assert.equal(processor.onaudioprocess,null);
  mic('stream');tap('Mic');await flush();streams.at(-1).onended();closed();
  tap('Mic');await flush();W.dispatchEvent(new W.Event('pagehide'));closed();
  tap('Mic');await flush();click('navLive');closed();
  assert(streams.every(t=>t.calls===1));
  assert(!D.querySelector('#live').hidden);
  console.log('Breathing room '+(portable?'portable':'site')+' passed. Return, replay, transfer, free drums, simulated mic input and teardown.');
};
