/* Require jsdom to test dispatch. The clock, microphone, downloads and permission
   response are simulated. No browser/device latency or visual verification here. */
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {JSDOM,VirtualConsole}=require(process.env.JSDOM_PATH||'jsdom');
const dist=path.resolve(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(dist,f),'utf8');
const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
async function run(portable,ensemble=false){
 const files=[],contexts=[],streams=[],urls=[],failures=[],events=[],pending=[],workers=[];
 const html=portable?fs.readFileSync(process.argv[2],'utf8'):read('index.html');
 const consolePipe=new VirtualConsole();consolePipe.on('jsdomError',e=>failures.push(e.message));
 const dom=new JSDOM(html,{url:portable?'file:///Jam.html':'https://private.test/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:consolePipe});
 const W=dom.window,D=W.document,$=id=>D.getElementById(id),click=id=>$(id).click(),change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new W.Event('change'))};
 let time=0,request=0,type='stream',serial=0,ctx;
 const intervals=new Map(),frames=new Map(),timers=new Map();
 W.setInterval=f=>{intervals.set(++serial,f);return serial};
 W.clearInterval=q=>intervals.delete(q);
 W.requestAnimationFrame=f=>{frames.set(++serial,f);return serial};
 W.cancelAnimationFrame=q=>frames.delete(q);
 W.setTimeout=(f,d)=>{timers.set(++serial,{f,t:time+d/1000});return serial};
 W.clearTimeout=q=>timers.delete(q);
 W.performance.now=()=>time*1000;
 W.confirm=()=>true;
 W.URL.createObjectURL=v=>{urls.push(v);return 'blob:local'};
 W.URL.revokeObjectURL=()=>{};
 W.HTMLAnchorElement.prototype.click=function(){files.push(this.download)};
 W.HTMLElement.prototype.scrollIntoView=function(){};
 // As in a browser, focus falls to the page when the focused control is
 // disabled or hidden; jsdom would keep it there. jsdom's blur() ignores a
 // disabled control, so the attribute is lifted for the call.
 new W.MutationObserver(()=>{
  const a=D.activeElement;if(!a||a===D.body||!(a.disabled||a.closest('[hidden]')))return;
  if(a.disabled){a.disabled=false;a.blur();a.disabled=true}else a.blur();
 }).observe(D.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
 // A browser also refuses to focus a hidden or disabled control.
 const focusOf=W.HTMLElement.prototype.focus;
 W.HTMLElement.prototype.focus=function(o){if(this.disabled||this.closest('[hidden]'))return;return focusOf.call(this,o)};
 function param(){return {value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},linearRampToValueAtTime(){}}}
 class NodeMock{
   constructor(){this.gain=param();this.pan=param()}
   connect(to){this.to=to;return to}disconnect(){this.to=null}
 }
 class AudioMock{
  constructor(){
   this.currentTime=0;this.sampleRate=48000;this.state='suspended';this.destination=new NodeMock();
   this.audioWorklet={addModule:async q=>{assert.equal(q,portable?'blob:local':'capture.js');if(type==='fallback')throw Error('module unavailable')}};
   contexts.push(this);ctx=this
  }
  resume(){this.state='running';return Promise.resolve()}
  close(){this.state='closed';return Promise.resolve()}
  async decodeAudioData(input){if(!input)throw Error('unsupported');
   return {duration:input.length/24000,numberOfChannels:1,sampleRate:24000,getChannelData:()=>input}
  }
  createGain(){return new NodeMock()}
  createStereoPanner(){return new NodeMock()}
  createDynamicsCompressor(){return Object.assign(new NodeMock(),{threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()})}
  createBufferSource(){const n=new NodeMock();n.start=t=>{assert(Number.isFinite(t));events.push({t,n})};n.stop=t=>assert(t>0);return n}
  createBuffer(k,size,r){const q=new Float32Array(size);return {duration:size/r,numberOfChannels:k,sampleRate:r,getChannelData:()=>q}}
  createMediaStreamSource(){return this.input=new NodeMock()}
  createScriptProcessor(){return this.script=new NodeMock()}
 }
 W.AudioContext=AudioMock;
 W.AudioWorkletNode=class extends NodeMock{constructor(c,n){super();assert.equal(n,'openjam-tap');this.port={close(){}};workers.push(this)}};
 const getStream=()=>{
   const track={calls:0,stop(){this.calls++}};streams.push(track);return{getTracks:()=>[track]}
 };
 Object.defineProperty(W.navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async o=>{
  request++;assert.equal(o.video,false);assert.equal(o.audio.channelCount,1);
  if(type==='denied')throw new W.DOMException('blocked','NotAllowedError');
  if(type==='pending')return new Promise(res=>pending.push(res));
  return getStream()
 }}});
 async function advance(seconds,before){
  let t=0;
  while(t+1e-9<seconds){
   const delta=Math.min(.017,seconds-t);t+=delta;time+=delta;
   if(ctx&&ctx.state==='running')ctx.currentTime+=delta;
   before?.(ctx.currentTime,t);
   for(let [id,v]of timers)if(v.t<=time){timers.delete(id);v.f()}
   for(let f of intervals.values())f();
   const q=[...frames.values()];frames.clear();for(let f of q)f();
  }
  await flush()
 }
 for(let e of D.scripts)if(!e.type)W.eval(e.src?read(e.getAttribute('src')):e.textContent);
 assert.equal(new Set([...D.querySelectorAll('[id]')].map(x=>x.id)).size,D.querySelectorAll('[id]').length);
 assert.equal(request,0);assert.equal(contexts.length,0);
 if(ensemble){
   await require('./desk.cjs')({W,D,$,click,change,advance,flush,contexts,files,events,intervals,frames,portable});
   await require('./choir.cjs')({W,D,$,click,change,advance,flush,contexts,files,events,intervals,portable});
   await require('./classroom.cjs')({W,D,$,click,change,advance,flush,contexts,files,events,intervals,portable});
   await require('./listen.cjs')({W,D,$,click,change,advance,flush,contexts,files,events,intervals,frames,portable});
   assert.equal(request,0);
   await require('./breath.cjs')({W,D,$,click,change,advance,flush,contexts,files,events,intervals,portable,
     mic:k=>{type=k},streams,workers,pending,getStream});
   assert.deepEqual(failures,[]);
   assert.equal(intervals.size+frames.size,0);
   assert(contexts.every(c=>c.state==='closed'));
   console.log('Ensemble '+(portable?'portable':'site')+' passed, including callbacks, memory, rests and invitations.');
   dom.window.close();
   return;
 }
 assert.equal(D.querySelectorAll('.cell').length,24);
 const J=W.OpenJam;
 click('demo');await flush();await advance(4);
 if(events.length<4)console.log('debug', events.length,ctx?.state,$('bpm').textContent,$('message').textContent,failures);assert.equal(request,0);assert(events.length>=4);assert(Math.abs(Number($('bpm').textContent)-88)<2);
 click('enableKeys');await advance(3);assert.equal($('keyStatus').textContent,'Chart');
 D.querySelector('[data-feel="swing"]').click();await advance(.4);
 D.querySelector('[data-feel="waltz"]').click();await flush();await advance(4);
 assert.equal(D.querySelectorAll('.cell').length,18);await advance(30);
 assert.equal(ctx.state,'closed');assert.equal($('saveMidi').disabled,false);click('saveMidi');click('saveLesson');
 assert.deepEqual(files,['Open-Jam-partner.mid','Open-Jam-Maestro.json']);click('erase');assert($('saveMidi').disabled);
 D.querySelector('[data-feel="pocket"]').click();
 for(const k of ['piano','organ','synth','harpsichord']){
  change('keys',k);change('chord',14);
  for(const e of D.querySelectorAll('[data-fig]')){e.click();await flush()}
  click('sample');await flush();await advance(2);assert.equal(ctx.state,'closed')
 }
 change('keys','off');click('drums');assert.equal($('keys').value,'piano');click('drums');
 for(let k=0;k<4;k++){click('tap');await advance(.625)}
 await advance(1);assert.equal($('bpm').textContent,'96');assert.equal(request,0);click('stopLive');
 click('runFixed');await advance(2);assert.equal($('bpm').textContent,'90');click('stopLive');
 const sendFile=async (size,v)=>{
  Object.defineProperty($('audioFile'),'files',{configurable:true,value:[{size,arrayBuffer:async()=>v}]});
  $('audioFile').dispatchEvent(new W.Event('change'));await flush();
 };
 await sendFile(12500000,null);assert.match($('message').textContent,/12 MB/);
 await sendFile(5,null);assert.match($('message').textContent,/WAV/);assert.equal(ctx.state,'closed');
 await sendFile(451000,J.guitarTake(4).wave.subarray(0,24000*9));await advance(4);
 assert.equal($('inputLabel').textContent,'Local file');assert(Math.abs(+$('bpm').textContent-88)<=2);assert.equal(request,0);
 await advance(6);assert.equal(ctx.state,'closed');assert.match($('message').textContent,/finished/);
 type='denied';click('listen');await flush();assert.match($('message').textContent,/blocked/);assert.equal(ctx.state,'closed');
 type='pending';click('listen');await flush();click('stopLive');pending[0](getStream());await flush();
 assert.equal(streams.at(-1).calls,1);
 type='stream';change('chord','auto');click('listen');await flush();const worker=workers.at(-1);
 assert.equal(ctx.input.to,worker);assert.equal(worker.to.gain.value,0);
 const wav=J.guitarTake(4).wave;
 let cur=0,before=events.length;
 const input=now=>{
   const to=Math.floor(now*24000);
   if(to<=cur)return;
   const v=new Float32Array(2*(to-cur));
   for(let i=cur;i<to;i++)v[2*(i-cur)]=v[2*(i-cur)+1]=wav[i];
   worker.port.onmessage({data:{t:cur/24000,v}});cur=to
 };
 await advance(5.2,input);
 assert.equal($('inputLabel').textContent,'Mic on');assert(Math.abs(+$('bpm').textContent-88)<=2);
 assert(events.length>before+5);
 for(let k=0;k<4;k++){click('tap');await advance(.5,input)}
 assert.equal($('bpm').textContent,'120');click('follow');await advance(.17,input);
 assert.equal($('bpm').textContent,'– –');await advance(3.16,input);
 const old=ctx;Object.defineProperty(D,'hidden',{value:true,configurable:true});
 D.dispatchEvent(new W.Event('visibilitychange'));assert.equal(old.state,'closed');assert.equal(streams.at(-1).calls,1);
 Object.defineProperty(D,'hidden',{value:false,configurable:true});
 type='fallback';click('listen');await flush();assert(ctx.script.onaudioprocess);
 const out=new Float32Array(1024).fill(1);ctx.script.onaudioprocess({inputBuffer:{duration:.021,getChannelData:()=>out.slice()},outputBuffer:{getChannelData:()=>out}});
 assert(out.every(x=>x===0));click('stopLive');assert.equal(streams.at(-1).calls,1);
 type='stream';click('listen');await flush();streams.at(-1).onended();assert.equal(ctx.state,'closed');
 click('navDuet');assert($('live').hidden);click('who');assert(!$('authors').hidden);
 for(const q of D.querySelectorAll('#scenes button')){
  q.click();assert($('upper').textContent.length);assert($('lower').textContent.length);
  click('matched');const fixed=$('upper').textContent;
  assert.match($('authors').textContent,/LFM2/);click('audition');
  assert.equal(fixed,$('upper').textContent);assert.match($('authors').textContent,/TwIL/);
  assert.equal($('audition').getAttribute('aria-pressed'),'true');
  click('houseScore');click('changeUpper');click('changeLower');click('hearDuet');await flush();await advance(13);
  assert.match($('duetMsg').textContent,/Cues crossed/);click('duetMidi');await advance(12);assert.equal(ctx.state,'closed')
 }
 $('first').value='<script>one';$('second').value='Two on the shore.';click('place');
 assert.equal($('upper').querySelector('script'),null);assert.match($('upper').textContent,/<script>/);
 click('offer');assert.match(files.at(-1),/^Open-Jam-pick-both\.json$/);
 const incoming=J.shareScore('glass','lower',()=>({lines:['And I wait.','And another comes.'],gesture:'turn'}));
 const loadScore=async(value)=>{
   const f=$('scoreFile');
   Object.defineProperty(f,'files',{value:[{size:value.length,text:async()=>value}],configurable:true});
   f.dispatchEvent(new W.Event('change'));await flush();
 };
 const current=$('upper').textContent;
 await loadScore('invalid');assert.match($('exchangeMsg').textContent,/could not/);
 assert.equal(current,$('upper').textContent);
 await loadScore(incoming);assert.equal(current,$('upper').textContent);assert(!$('received').hidden);
 click('decline');assert.equal(current,$('upper').textContent);
 await loadScore(incoming);click('accept');assert.match($('lower').textContent,/another comes/);
 assert.match($('upper').textContent,/Glass between/);assert.equal($('ownRole').value,'upper');
 assert($('received').hidden);assert.match($('authors').textContent,/Guest score/);
 const other=J.shareScore('glass','upper',()=>({lines:['<b> mist','over water'],gesture:'hold'}));
 await loadScore(other);assert.equal($('previewText').querySelector('b'),null);
 click('accept');assert.match($('upper').textContent,/<b>/);
 assert.match($('lower').textContent,/another comes/);
 click('resetPoem');click('hearDuet');await flush();click('navLive');assert.equal(ctx.state,'closed');
 assert.equal(intervals.size+frames.size,0);assert(streams.every(t=>t.calls===1));
 assert(contexts.every(c=>c.state==='closed'));assert.deepEqual(failures,[]);
 // Cold classroom entry trains the students. It must preserve the
 // requested reference and beat when the work finishes.
 click('listenDesk');
 const book=J.listening.fresh();book.pages[0].mark={key:'solo',ms:3500};
 Object.defineProperty($('lfFile'),'files',{configurable:true,value:[{
   size:1024,text:async()=>JSON.stringify(book)
 }]});
 $('lfFile').dispatchEvent(new W.Event('change'));await flush();click('lfClass');
 await advance(.4);
 assert(!$('clBoth').disabled);assert.equal($('clTake').textContent,'Bach');
 assert.match($('clTime').textContent,/4\/8/);assert.deepEqual(failures,[]);
 console.log(JSON.stringify({edition:portable?'portable':'site',contexts:contexts.length,streamsStopped:streams.length,
     scheduled:events.length,downloads:files.length,errors:failures.length}));dom.window.close()
}
(async()=>{for(const ensemble of [false,true]){
 await run(false,ensemble);if(process.argv[2])await run(true,ensemble)
}})().catch(e=>{console.error(e.stack);process.exitCode=1})
